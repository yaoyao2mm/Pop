import type { AspectMode, ProjectStoryboard, Shot, WordTiming } from '../../shared/types';
import { getShotDurationSec } from '../../shared/voices';

export interface ScheduledShot {
  shot: Shot;
  index: number;
  startFrame: number;
  durationInFrames: number;
  endFrame: number;
  durationSec: number;
}

export interface TimelinePlan {
  fps: number;
  shots: ScheduledShot[];
  totalFrames: number;
  totalDurationSec: number;
}

export function buildTimeline(
  storyboard: ProjectStoryboard,
  aspect: AspectMode
): TimelinePlan {
  const fps = storyboard.settings.fps || 30;
  const pause = storyboard.settings.pauseBetweenShotsSec ?? 0.18;
  const activeShots = storyboard.shots.filter((s) => s.includeIn.includes(aspect));

  let cursorFrame = 0;
  const scheduled: ScheduledShot[] = activeShots.map((shot, index) => {
    const durationSec = getShotDurationSec(shot, pause);
    const durationInFrames = Math.max(Math.round(durationSec * fps), fps);
    const item: ScheduledShot = {
      shot,
      index,
      startFrame: cursorFrame,
      durationInFrames,
      endFrame: cursorFrame + durationInFrames,
      durationSec,
    };
    cursorFrame += durationInFrames;
    return item;
  });

  const totalFrames = Math.max(cursorFrame, fps * 3);
  return {
    fps,
    shots: scheduled,
    totalFrames,
    totalDurationSec: Number((totalFrames / fps).toFixed(2)),
  };
}

export interface SubtitleLine {
  words: WordTiming[];
  text: string;
  startSec: number;
  endSec: number;
}

function buildSynthesizedTimings(narration: string, durationSec: number): WordTiming[] {
  const clean = narration.trim();
  if (!clean) return [];
  const pieces = clean
    .split(/(?<=[，。！？；：、,.!?;:\s])/)
    .map((p) => p.trim())
    .filter(Boolean);
  const segments = pieces.length > 0 ? pieces : [clean];
  const totalChars = segments.reduce((sum, s) => sum + Math.max(1, s.length), 0);

  let cursor = 0;
  return segments.map((seg) => {
    const dur = (Math.max(1, seg.length) / totalChars) * Math.max(1, durationSec - 0.15);
    const res: WordTiming = {
      text: seg,
      startSec: cursor,
      endSec: cursor + dur,
    };
    cursor += dur;
    return res;
  });
}

export function groupSubtitleLines(
  shot: Shot,
  shotDurationSec: number,
  maxCharsPerLine: number
): SubtitleLine[] {
  const rawTimings =
    shot.audio?.timings && shot.audio.timings.length > 0
      ? shot.audio.timings
      : buildSynthesizedTimings(shot.narration, shotDurationSec);

  if (rawTimings.length === 0) return [];

  const lines: SubtitleLine[] = [];
  let bucket: WordTiming[] = [];
  let charCount = 0;

  const flush = () => {
    if (bucket.length === 0) return;
    lines.push({
      words: bucket,
      text: bucket.map((w) => w.text).join(''),
      startSec: bucket[0].startSec,
      endSec: bucket[bucket.length - 1].endSec,
    });
    bucket = [];
    charCount = 0;
  };

  for (const word of rawTimings) {
    const nextCount = charCount + word.text.length;
    const endsSentence = /[。！？!?，,；;]$/.test(word.text);

    if (bucket.length > 0 && nextCount > maxCharsPerLine) {
      flush();
    }
    bucket.push(word);
    charCount += word.text.length;

    if (endsSentence && charCount >= Math.floor(maxCharsPerLine * 0.55)) {
      flush();
    }
  }
  flush();

  return lines;
}

export function isImageFilename(filename: string): boolean {
  return /\.(png|jpe?g|webp|gif)$/i.test(filename);
}
