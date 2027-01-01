export type AspectMode = 'portrait' | 'landscape';

export type PlatformId = 'xiaohongshu' | 'douyin' | 'bilibili';

export type ShotAct = 'hook' | 'contrast' | 'showcase' | 'proof' | 'cta';

export type ShotVisualType =
  | 'screen_clip'
  | 'motion_card'
  | 'split_compare'
  | 'feature_grid'
  | 'cta_card';

export type ShotTransition = 'cut' | 'fade' | 'slide' | 'zoom';

export interface WordTiming {
  text: string;
  startSec: number;
  endSec: number;
}

export interface ShotCaptureGuide {
  required: boolean;
  action: string;
  tip: string;
  targetDurationSec: number;
  toolHint?: string;
}

export interface ShotClipAsset {
  filename: string;
  url: string;
  durationSec?: number;
  width?: number;
  height?: number;
  uploadedAt: string;
}

export interface ShotAudioAsset {
  filename: string;
  url: string;
  voice: string;
  rate: string;
  durationSec: number;
  timings: WordTiming[];
  generatedAt: string;
}

export interface ShotMotionConfig {
  zoomFrom: number;
  zoomTo: number;
  focusX: number; // 0..100 (%)
  focusY: number; // 0..100 (%)
  transition: ShotTransition;
  beforeTitle?: string;
  beforeBullets?: string[];
  afterTitle?: string;
  afterBullets?: string[];
  featureCards?: { label: string; value: string; detail: string }[];
  ctaSubtext?: string;
  ctaBadges?: string[];
}

export interface Shot {
  id: string;
  act: ShotAct;
  title: string;
  visualType: ShotVisualType;
  includeIn: AspectMode[];
  narration: string;
  headline: string;
  subline?: string;
  highlightKeywords: string[];
  estimatedDurationSec: number;
  captureGuide: ShotCaptureGuide;
  clip: ShotClipAsset | null;
  audio: ShotAudioAsset | null;
  motion: ShotMotionConfig;
}

export interface PlatformTitleOption {
  title: string;
  formula: string;
  score: number;
}

export interface PlatformCopy {
  platform: PlatformId;
  label: string;
  aspect: AspectMode;
  coverAspect: '3:4' | '9:16' | '16:9';
  titleOptions: PlatformTitleOption[];
  selectedTitleIndex: number;
  description: string;
  tags: string[];
  coverBadge: string;
  coverHeadline: string;
  coverSubline: string;
  pinnedComment: string;
}

export interface StudioSettings {
  voice: string;
  speechRate: number; // e.g. 1.08 => +8%
  accentColor: string;
  subtitleSize: number; // px on 1080 base
  showSafeZone: boolean;
  bgmVolume: number; // 0..1
  bgmFilename: string | null;
  fps: number;
  pauseBetweenShotsSec: number;
}

export interface ProjectBrief {
  targetAudience: string;
  corePain: string;
  unfairAdvantage: string;
  hookStrategy: string;
  callToAction: string;
}

export interface ProjectStoryboard {
  schemaVersion: '1.0';
  id: string;
  name: string;
  tagline: string;
  sourceRepoPath?: string;
  category: string;
  status: 'scripting' | 'capturing' | 'reviewing' | 'ready';
  updatedAt: string;
  brief: ProjectBrief;
  settings: StudioSettings;
  shots: Shot[];
  publish: Record<PlatformId, PlatformCopy>;
}

export interface ProjectSummary {
  id: string;
  name: string;
  tagline: string;
  category: string;
  status: ProjectStoryboard['status'];
  updatedAt: string;
  totalShots: number;
  clipsRequired: number;
  clipsReady: number;
  audioReady: number;
  portraitDurationSec: number;
  landscapeDurationSec: number;
}

export interface EnvironmentStatus {
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  ttsProvider: 'msedge-tts';
  nodeVersion: string;
  platform: string;
  projectsDir: string;
}

export interface RenderJobState {
  jobId: string;
  projectId: string;
  kind: 'video' | 'cover';
  target: AspectMode | PlatformId;
  status: 'queued' | 'bundling' | 'rendering' | 'completed' | 'failed';
  progress: number; // 0..1
  message: string;
  outputPath?: string;
  outputUrl?: string;
  startedAt: string;
  finishedAt?: string;
  error?: string;
}

export interface OutputArtifact {
  filename: string;
  url: string;
  sizeBytes: number;
  kind: 'video' | 'cover';
  updatedAt: string;
}
