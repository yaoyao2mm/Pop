import fs from 'node:fs/promises';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import type { ShotAudioAsset, WordTiming } from '../shared/types.js';
import { formatEdgeRate } from '../shared/voices.js';
import { probeMedia } from './media.js';
import { ensureProjectDirs } from './store.js';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface RawBoundaryEntry {
  Type?: string;
  Data?: {
    Offset?: number;
    Duration?: number;
    text?: { Text?: string };
  };
}

function buildFallbackTimings(text: string, durationSec: number): WordTiming[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || durationSec <= 0) return [];
  const clauses = cleaned
    .split(/(?<=[，。！？；：、,.!?;:])/)
    .map((s) => s.trim())
    .filter(Boolean);
  const segments = clauses.length > 0 ? clauses : [cleaned];
  const totalWeight = segments.reduce((sum, s) => sum + Math.max(1, s.length), 0);

  let cursor = 0;
  return segments.map((seg) => {
    const segDur = (Math.max(1, seg.length) / totalWeight) * durationSec;
    const item: WordTiming = {
      text: seg,
      startSec: Number(cursor.toFixed(3)),
      endSec: Number((cursor + segDur).toFixed(3)),
    };
    cursor += segDur;
    return item;
  });
}

export async function synthesizeShotAudio(params: {
  projectId: string;
  shotId: string;
  text: string;
  voice: string;
  speechRate: number;
}): Promise<ShotAudioAsset> {
  const projectDir = await ensureProjectDirs(params.projectId);
  const audioDir = path.join(projectDir, 'assets', 'audio');
  const filename = `${params.shotId}.mp3`;
  const timingsFilename = `${params.shotId}.timings.json`;
  const audioPath = path.join(audioDir, filename);
  const timingsPath = path.join(audioDir, timingsFilename);

  const cleanText = params.text.trim();
  if (!cleanText) {
    throw new Error(`Shot ${params.shotId} narration is empty`);
  }

  const rateStr = formatEdgeRate(params.speechRate);
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 15000,
    synthesisTimeoutMs: 45000,
  });

  try {
    await tts.setMetadata(
      params.voice || 'zh-CN-YunxiNeural',
      OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
      {
        wordBoundaryEnabled: true,
        sentenceBoundaryEnabled: false,
      }
    );

    const { audioStream, metadataStream } = tts.toStream(escapeXml(cleanText), {
      rate: rateStr,
    });

    const audioBuffers: Buffer[] = [];
    const timings: WordTiming[] = [];

    if (metadataStream) {
      metadataStream.on('data', (chunk: Buffer | string) => {
        const str = Buffer.isBuffer(chunk) ? chunk.toString('utf-8') : String(chunk);
        try {
          const parsed = JSON.parse(str) as { Metadata?: RawBoundaryEntry[] };
          for (const item of parsed.Metadata ?? []) {
            if (item.Type !== 'WordBoundary' || !item.Data) continue;
            const offset = Number(item.Data.Offset ?? 0);
            const dur = Number(item.Data.Duration ?? 0);
            const wordText = item.Data.text?.Text ?? '';
            if (!wordText) continue;
            timings.push({
              text: wordText,
              startSec: Number((offset / 10_000_000).toFixed(3)),
              endSec: Number(((offset + dur) / 10_000_000).toFixed(3)),
            });
          }
        } catch {
          // Ignore malformed boundary frame
        }
      });
      metadataStream.on('error', () => {});
    }

    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer) => {
        audioBuffers.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', () => resolve());
      audioStream.on('error', (err) => reject(err));
    });

    const finalAudio = Buffer.concat(audioBuffers);
    if (finalAudio.length === 0) {
      throw new Error('Edge TTS returned empty audio stream');
    }

    await fs.writeFile(audioPath, finalAudio);

    const probe = await probeMedia(audioPath);
    const maxBoundaryEnd =
      timings.length > 0 ? timings[timings.length - 1].endSec : 0;
    const durationSec = Number(
      (
        probe.durationSec ??
        (maxBoundaryEnd > 0.3 ? maxBoundaryEnd + 0.15 : Math.max(2, cleanText.length * 0.22))
      ).toFixed(2)
    );

    const finalTimings =
      timings.length > 0 ? timings : buildFallbackTimings(cleanText, durationSec);

    await fs.writeFile(timingsPath, JSON.stringify(finalTimings, null, 2), 'utf-8');

    const timestamp = Date.now();
    return {
      filename,
      url: `/media/${params.projectId}/assets/audio/${encodeURIComponent(filename)}?t=${timestamp}`,
      voice: params.voice,
      rate: rateStr,
      durationSec,
      timings: finalTimings,
      generatedAt: new Date().toISOString(),
    };
  } finally {
    tts.close();
  }
}
