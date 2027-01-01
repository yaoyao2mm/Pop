import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface MediaProbeResult {
  durationSec?: number;
  width?: number;
  height?: number;
}

export async function checkBinary(name: string): Promise<boolean> {
  try {
    await execFileAsync(name, ['-version'], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export async function probeMedia(filePath: string): Promise<MediaProbeResult> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        filePath,
      ],
      { timeout: 15000 }
    );
    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string };
      streams?: { codec_type?: string; width?: number; height?: number; duration?: string }[];
    };
    const videoStream = parsed.streams?.find((s) => s.codec_type === 'video');
    const rawDur = parsed.format?.duration ?? videoStream?.duration;
    const durationSec = rawDur ? Number(parseFloat(rawDur).toFixed(2)) : undefined;
    return {
      durationSec: Number.isFinite(durationSec) ? durationSec : undefined,
      width: videoStream?.width,
      height: videoStream?.height,
    };
  } catch {
    return {};
  }
}
