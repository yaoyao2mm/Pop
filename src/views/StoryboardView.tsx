import React, { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Film,
  Layers,
  Mic,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Volume2,
} from 'lucide-react';
import type { AspectMode, ProjectStoryboard, Shot } from '../../shared/types';
import { FREE_CHINESE_VOICES, getShotDurationSec } from '../../shared/voices';
import { cn, formatTimecode } from '../lib/format';
import { isImageFilename } from '../remotion/timeline';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../components/ui/FormControls';
import { SegmentedControl } from '../components/ui/SegmentedControl';

export interface StoryboardViewProps {
  storyboard: ProjectStoryboard;
  ttsBusyShotId: string | null;
  ttsBusyAll: boolean;
  uploadingShotId: string | null;
  onUpdateStoryboard: (updater: (prev: ProjectStoryboard) => ProjectStoryboard) => void;
  onSynthesizeShot: (shotId: string) => void;
  onSynthesizeAll: () => void;
  onUploadClip: (shotId: string, file: File) => void;
  onDeleteClip: (shotId: string) => void;
  onJumpToPreviewShot: (shotId: string, preferredAspect: AspectMode) => void;
}

type FilterMode = 'all' | 'portrait' | 'landscape' | 'needs_clip';

const ACT_META: Record<Shot['act'], { label: string; tone: BadgeTone }> = {
  hook: { label: 'HOOK', tone: 'accent' },
  contrast: { label: 'CONTRAST', tone: 'rose' },
  showcase: { label: 'SHOWCASE', tone: 'sky' },
  proof: { label: 'DEEP DIVE', tone: 'amber' },
  cta: { label: 'OUTRO', tone: 'emerald' },
};

const ShotCard: React.FC<{
  shot: Shot;
  startSec: number;
  durationSec: number;
  isPlayingAudio: boolean;
  ttsLoading: boolean;
  uploading: boolean;
  onToggleAudio: () => void;
  onSynthesize: () => void;
  onUploadClip: (file: File) => void;
  onDeleteClip: () => void;
  onPatchShot: (patch: Partial<Shot>) => void;
  onToggleAspect: (aspect: AspectMode) => void;
  onJumpToPreview: () => void;
}> = ({
  shot,
  startSec,
  durationSec,
  isPlayingAudio,
  ttsLoading,
  uploading,
  onToggleAudio,
  onSynthesize,
  onUploadClip,
  onDeleteClip,
  onPatchShot,
  onToggleAspect,
  onJumpToPreview,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const actMeta = ACT_META[shot.act];

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadClip(file);
    }
  };

  return (
    <article className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] rounded-[var(--radius-lg)] transition-colors overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[264px_1fr_236px] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        {/* Column 1: Visual Media / Dropzone */}
        <div className="p-3.5 flex flex-col gap-2.5 bg-[rgba(255,255,255,0.012)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-tabular text-[12px] font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-[5px] px-1.5 py-0.5 leading-none">
                {shot.id}
              </span>
              <Badge tone={actMeta.tone} mono>
                {actMeta.label}
              </Badge>
            </div>
            {shot.captureGuide.required ? (
              <Badge tone={shot.clip ? 'emerald' : 'amber'} dot>
                {shot.clip ? '素材就绪' : '待录屏'}
              </Badge>
            ) : (
              <Badge tone="emerald" dot>
                代码动效
              </Badge>
            )}
          </div>

          {shot.captureGuide.required ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                'relative aspect-video rounded-[var(--radius-md)] overflow-hidden border transition-all flex flex-col items-center justify-center',
                shot.clip
                  ? 'border-[var(--border-default)] bg-black'
                  : dragOver
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] border-dashed'
                    : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--text-secondary)] cursor-pointer'
              )}
              onClick={() => {
                if (!shot.clip) fileInputRef.current?.click();
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadClip(file);
                  e.target.value = '';
                }}
              />

              {shot.clip ? (
                <>
                  {isImageFilename(shot.clip.filename) ? (
                    <img
                      src={shot.clip.url}
                      alt={shot.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <video
                      src={shot.clip.url}
                      muted
                      loop
                      playsInline
                      onMouseEnter={(e) => void e.currentTarget.play()}
                      onMouseLeave={(e) => {
                        e.currentTarget.pause();
                        e.currentTarget.currentTime = 0;
                      }}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-1.5">
                    <span className="font-tabular text-[10.5px] text-white/90 truncate">
                      {shot.clip.width && shot.clip.height
                        ? `${shot.clip.width}×${shot.clip.height}`
                        : shot.clip.filename}
                      {shot.clip.durationSec ? ` · ${shot.clip.durationSec}s` : ''}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="h-6 px-2 rounded-[5px] bg-white/15 hover:bg-white/25 text-white text-[11px] cursor-pointer transition-colors"
                      >
                        替换
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteClip();
                        }}
                        className="h-6 w-6 rounded-[5px] bg-black/50 hover:bg-[var(--status-rose-bg)] text-white/80 hover:text-[var(--status-rose-text)] flex items-center justify-center cursor-pointer transition-colors"
                        title="移除素材"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-3 text-center space-y-1.5 select-none">
                  <div className="w-8 h-8 mx-auto rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center">
                    <Upload className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  </div>
                  <div className="text-[12px] font-medium text-[var(--text-primary)]">
                    {uploading ? '正在上传解析…' : '拖入 OpenScreen 录屏'}
                  </div>
                  <div className="font-tabular text-[10.5px] text-[var(--text-muted)]">
                    点击选择 MP4/MOV · 建议 {shot.captureGuide.targetDurationSec}s
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="aspect-video rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-gradient-to-br from-[#141720] to-[#0D0F14] p-3.5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <Layers className="w-4 h-4 text-[var(--accent)]" />
                <span className="font-tabular text-[10px] text-[var(--text-muted)] uppercase tracking-[0.08em]">
                  {shot.visualType}
                </span>
              </div>
              <div>
                <div className="text-[12px] font-semibold text-[var(--text-primary)]">
                  程序化动效自动渲染
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                  无需录屏，由 Remotion 引擎实时渲染。
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1 truncate">
              <Video className="w-3 h-3 shrink-0" />
              {shot.captureGuide.toolHint ?? 'Remotion 内置动效'}
            </span>
          </div>
        </div>

        {/* Column 2: Director Script & Capture Checklist */}
        <div className="p-4 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)] tracking-[-0.01em]">
              {shot.title}
            </h3>

            {/* Aspect inclusion toggles */}
            <div className="flex items-center gap-1.5">
              {(['portrait', 'landscape'] as AspectMode[]).map((mode) => {
                const enabled = shot.includeIn.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onToggleAspect(mode)}
                    className={cn(
                      'h-6 px-2 rounded-[5px] font-tabular text-[11px] border transition-colors cursor-pointer',
                      enabled
                        ? 'bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)] font-medium'
                        : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    )}
                    title={mode === 'portrait' ? '包含在小红书/抖音竖屏版' : '包含在 B 站横屏版'}
                  >
                    {mode === 'portrait' ? '9:16 竖屏' : '16:9 横屏'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <FieldLabel label="画面大标题" />
              <Input
                value={shot.headline}
                onChange={(e) => onPatchShot({ headline: e.target.value })}
                placeholder="屏幕上展示的吸睛标题"
              />
            </div>
            <div className="md:col-span-7">
              <FieldLabel
                label="口播旁白（自动生成字幕与 AI 配音）"
                hint={`${shot.narration.length} 字`}
              />
              <Textarea
                rows={3}
                className="min-h-[76px]"
                value={shot.narration}
                onChange={(e) => onPatchShot({ narration: e.target.value })}
                placeholder="输入这段镜头的配音旁白…"
              />
            </div>
          </div>

          {/* Director Capture Guide Box */}
          <div className="rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2.5 flex items-start gap-2.5">
            <Camera className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
            <div className="min-w-0 text-[12px] leading-[1.55]">
              <span className="font-medium text-[var(--text-primary)]">拍摄指引：</span>
              <span className="text-[var(--text-secondary)]">{shot.captureGuide.action}</span>
              {shot.captureGuide.tip && (
                <div className="text-[11px] text-[var(--text-muted)] mt-1">
                  导演提示：{shot.captureGuide.tip}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Column 3: Audio & Timing Control Rail */}
        <div className="p-3.5 flex flex-col justify-between gap-3 bg-[rgba(255,255,255,0.012)]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-tabular text-[11px] text-[var(--text-muted)]">
                {formatTimecode(startSec)} → {formatTimecode(startSec + durationSec)}
              </span>
              <span className="font-tabular text-[11.5px] font-semibold text-[var(--text-primary)]">
                {durationSec.toFixed(1)}s
              </span>
            </div>

            {/* Audio status & playback pill */}
            <div className="rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  免费神经配音
                </span>
                {shot.audio ? (
                  <span className="inline-flex items-center gap-1 font-tabular text-[10.5px] text-[var(--status-emerald-text)]">
                    <CheckCircle2 className="w-3 h-3" />
                    {shot.audio.durationSec.toFixed(1)}s
                  </span>
                ) : (
                  <span className="text-[10.5px] text-[var(--text-muted)]">未生成</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {shot.audio && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onToggleAudio}
                    icon={
                      isPlayingAudio ? (
                        <Pause className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )
                    }
                    className="flex-1"
                  >
                    {isPlayingAudio ? '暂停' : '试听'}
                  </Button>
                )}
                <Button
                  variant={shot.audio ? 'ghost' : 'primary'}
                  size="sm"
                  loading={ttsLoading}
                  onClick={onSynthesize}
                  icon={<Mic className="w-3 h-3" />}
                  className={shot.audio ? '' : 'w-full'}
                >
                  {shot.audio ? '重配' : '生成配音'}
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between font-tabular text-[11px] text-[var(--text-muted)]">
              <span>运镜缩放</span>
              <span className="text-[var(--text-secondary)]">
                {shot.motion.zoomFrom.toFixed(2)}× → {shot.motion.zoomTo.toFixed(2)}×
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              icon={<Film className="w-3.5 h-3.5" />}
              onClick={onJumpToPreview}
            >
              在预览台精修此镜
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
};

export const StoryboardView: React.FC<StoryboardViewProps> = ({
  storyboard,
  ttsBusyShotId,
  ttsBusyAll,
  uploadingShotId,
  onUpdateStoryboard,
  onSynthesizeShot,
  onSynthesizeAll,
  onUploadClip,
  onDeleteClip,
  onJumpToPreviewShot,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [playingShotId, setPlayingShotId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const pause = storyboard.settings.pauseBetweenShotsSec ?? 0.18;

  const filteredShots = storyboard.shots.filter((shot) => {
    if (filter === 'portrait') return shot.includeIn.includes('portrait');
    if (filter === 'landscape') return shot.includeIn.includes('landscape');
    if (filter === 'needs_clip') return shot.captureGuide.required && !shot.clip;
    return true;
  });

  const needsClipCount = storyboard.shots.filter(
    (s) => s.captureGuide.required && !s.clip
  ).length;

  const handleToggleAudio = (shot: Shot) => {
    if (!shot.audio?.url) return;
    if (playingShotId === shot.id && audioRef.current) {
      audioRef.current.pause();
      setPlayingShotId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(shot.audio.url);
    audioRef.current = audio;
    setPlayingShotId(shot.id);
    audio.onended = () => setPlayingShotId(null);
    audio.onerror = () => setPlayingShotId(null);
    void audio.play();
  };

  let runningSec = 0;
  const startTimes = new Map<string, number>();
  for (const s of filteredShots) {
    startTimes.set(s.id, runningSec);
    runningSec += getShotDurationSec(s, pause);
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Precision Sub-Toolbar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<FilterMode>
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: '全部镜头', badge: storyboard.shots.length },
            {
              value: 'portrait',
              label: '小红书 / 抖音 9:16',
              badge: storyboard.shots.filter((s) => s.includeIn.includes('portrait')).length,
            },
            {
              value: 'landscape',
              label: 'B站 16:9',
              badge: storyboard.shots.filter((s) => s.includeIn.includes('landscape')).length,
            },
            { value: 'needs_clip', label: '待录屏', badge: needsClipCount },
          ]}
        />

        <div className="flex items-center gap-2.5">
          <div className="w-[210px]">
            <Select
              value={storyboard.settings.voice}
              onChange={(e) =>
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, voice: e.target.value },
                }))
              }
            >
              {FREE_CHINESE_VOICES.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#101217]">
                  {v.name}
                </option>
              ))}
            </Select>
          </div>

          <Button
            variant="primary"
            size="md"
            loading={ttsBusyAll}
            icon={<Sparkles className="w-3.5 h-3.5" />}
            onClick={onSynthesizeAll}
          >
            按当前音色生成全部配音
          </Button>
        </div>
      </div>

      {/* Scrollable Shot Deck */}
      <div className="flex-1 overflow-y-auto studio-scroll">
        <div className="max-w-[1220px] mx-auto px-6 py-5 space-y-3.5">
          {filteredShots.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] p-12 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[var(--status-emerald-text)] mx-auto" />
              <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                当前筛选下没有待处理镜头
              </div>
              <p className="text-[12px] text-[var(--text-muted)]">
                所有需要实机录屏的镜头均已就绪，前往「预览与渲染」导出成片吧！
              </p>
            </div>
          ) : (
            filteredShots.map((shot) => {
              const durationSec = getShotDurationSec(shot, pause);
              const startSec = startTimes.get(shot.id) ?? 0;
              return (
                <ShotCard
                  key={shot.id}
                  shot={shot}
                  startSec={startSec}
                  durationSec={durationSec}
                  isPlayingAudio={playingShotId === shot.id}
                  ttsLoading={ttsBusyAll || ttsBusyShotId === shot.id}
                  uploading={uploadingShotId === shot.id}
                  onToggleAudio={() => handleToggleAudio(shot)}
                  onSynthesize={() => onSynthesizeShot(shot.id)}
                  onUploadClip={(file) => onUploadClip(shot.id, file)}
                  onDeleteClip={() => onDeleteClip(shot.id)}
                  onPatchShot={(patch) =>
                    onUpdateStoryboard((prev) => ({
                      ...prev,
                      shots: prev.shots.map((s) =>
                        s.id === shot.id ? { ...s, ...patch } : s
                      ),
                    }))
                  }
                  onToggleAspect={(mode) =>
                    onUpdateStoryboard((prev) => ({
                      ...prev,
                      shots: prev.shots.map((s) => {
                        if (s.id !== shot.id) return s;
                        const exists = s.includeIn.includes(mode);
                        if (exists && s.includeIn.length === 1) return s;
                        return {
                          ...s,
                          includeIn: exists
                            ? s.includeIn.filter((m) => m !== mode)
                            : [...s.includeIn, mode],
                        };
                      }),
                    }))
                  }
                  onJumpToPreview={() =>
                    onJumpToPreviewShot(
                      shot.id,
                      shot.includeIn.includes('portrait') ? 'portrait' : 'landscape'
                    )
                  }
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
