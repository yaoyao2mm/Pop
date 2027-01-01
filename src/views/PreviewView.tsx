import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Mic,
  Monitor,
  Music,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AspectMode,
  OutputArtifact,
  ProjectStoryboard,
  RenderJobState,
  ShotTransition,
} from '../../shared/types';
import { FREE_CHINESE_VOICES } from '../../shared/voices';
import { cn, formatDurationShort, formatFileSize, formatTimecode } from '../lib/format';
import { PopVideo } from '../remotion/PopVideo';
import { buildTimeline } from '../remotion/timeline';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { FieldLabel, Select, SliderField } from '../components/ui/FormControls';
import { SegmentedControl } from '../components/ui/SegmentedControl';

export interface PreviewViewProps {
  storyboard: ProjectStoryboard;
  aspect: AspectMode;
  focusShotId: string | null;
  activeJob: RenderJobState | null;
  outputs: OutputArtifact[];
  ttsBusy: boolean;
  onChangeAspect: (aspect: AspectMode) => void;
  onUpdateStoryboard: (updater: (prev: ProjectStoryboard) => ProjectStoryboard) => void;
  onSynthesizeAll: () => void;
  onUploadBgm: (file: File) => void;
  onDeleteBgm: () => void;
  onRenderVideo: (aspect: AspectMode) => void;
  onOpenFolder: (sub: 'out' | 'clips' | 'root') => void;
}

const ACCENT_SWATCHES = [
  { name: 'Signal Coral', hex: '#FF5A36' },
  { name: 'Electric Sky', hex: '#38BDF8' },
  { name: 'Studio Emerald', hex: '#10B981' },
  { name: 'Royal Violet', hex: '#8B5CF6' },
  { name: 'Cinema Amber', hex: '#F59E0B' },
];

export const PreviewView: React.FC<PreviewViewProps> = ({
  storyboard,
  aspect,
  focusShotId,
  activeJob,
  outputs,
  ttsBusy,
  onChangeAspect,
  onUpdateStoryboard,
  onSynthesizeAll,
  onUploadBgm,
  onDeleteBgm,
  onRenderVideo,
  onOpenFolder,
}) => {
  const playerRef = useRef<PlayerRef>(null);
  const bgmInputRef = useRef<HTMLInputElement>(null);
  const [selectedShotId, setSelectedShotId] = useState<string | null>(focusShotId);

  const plan = useMemo(() => buildTimeline(storyboard, aspect), [storyboard, aspect]);

  const effectiveShotId = useMemo(() => {
    if (selectedShotId && plan.shots.some((s) => s.shot.id === selectedShotId)) {
      return selectedShotId;
    }
    return plan.shots[0]?.shot.id ?? null;
  }, [selectedShotId, plan]);

  const selectedScheduled = plan.shots.find((s) => s.shot.id === effectiveShotId) ?? null;

  useEffect(() => {
    if (!focusShotId) return;
    setSelectedShotId(focusShotId);
    const target = plan.shots.find((s) => s.shot.id === focusShotId);
    if (target && playerRef.current) {
      playerRef.current.seekTo(target.startFrame);
    }
  }, [focusShotId, plan]);

  const handleSeekToShot = (shotId: string) => {
    setSelectedShotId(shotId);
    const target = plan.shots.find((s) => s.shot.id === shotId);
    if (target && playerRef.current) {
      playerRef.current.seekTo(target.startFrame);
    }
  };

  const isPortrait = aspect === 'portrait';
  const compW = isPortrait ? 1080 : 1920;
  const compH = isPortrait ? 1920 : 1080;

  const isRenderingCurrent =
    activeJob &&
    activeJob.kind === 'video' &&
    (activeJob.status === 'queued' ||
      activeJob.status === 'bundling' ||
      activeJob.status === 'rendering');

  const latestVideos = outputs.filter((o) => o.kind === 'video');

  return (
    <div className="h-full grid grid-cols-1 xl:grid-cols-[1fr_348px] overflow-hidden">
      {/* Left: Calibrated Cinema Preview Bay */}
      <div className="flex flex-col min-w-0 min-h-0 studio-stage-grid overflow-hidden">
        {/* Top Stage Control Bar */}
        <div className="shrink-0 h-12 px-5 bg-[var(--bg-surface)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <SegmentedControl<AspectMode>
            size="sm"
            value={aspect}
            onChange={onChangeAspect}
            options={[
              {
                value: 'portrait',
                label: '9:16 小红书 / 抖音',
                icon: <Smartphone className="w-3.5 h-3.5" />,
              },
              {
                value: 'landscape',
                label: '16:9 B站横屏',
                icon: <Monitor className="w-3.5 h-3.5" />,
              },
            ]}
          />

          <div className="flex items-center gap-2.5">
            {isPortrait && (
              <Button
                variant={storyboard.settings.showSafeZone ? 'secondary' : 'ghost'}
                size="sm"
                icon={
                  storyboard.settings.showSafeZone ? (
                    <Eye className="w-3.5 h-3.5 text-[var(--status-amber-text)]" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )
                }
                onClick={() =>
                  onUpdateStoryboard((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      showSafeZone: !prev.settings.showSafeZone,
                    },
                  }))
                }
              >
                平台安全区
              </Button>
            )}

            <Badge tone="neutral" mono>
              {compW}×{compH} · {plan.fps}FPS · {formatDurationShort(plan.totalDurationSec)}
            </Badge>
          </div>
        </div>

        {/* Center Remotion Player Stage */}
        <div className="flex-1 min-h-0 flex items-center justify-center p-5 overflow-hidden">
          <div
            className="relative rounded-[16px] overflow-hidden border border-[var(--border-default)] shadow-[0_28px_80px_rgba(0,0,0,0.75)] bg-black"
            style={
              isPortrait
                ? {
                    height: '100%',
                    maxHeight: '100%',
                    aspectRatio: '9 / 16',
                  }
                : {
                    width: '100%',
                    maxWidth: 920,
                    maxHeight: '100%',
                    aspectRatio: '16 / 9',
                  }
            }
          >
            <Player
              ref={playerRef}
              component={PopVideo}
              inputProps={{
                storyboard,
                aspect,
                forExport: false,
              }}
              durationInFrames={plan.totalFrames}
              fps={plan.fps}
              compositionWidth={compW}
              compositionHeight={compH}
              controls
              acknowledgeRemotionLicense
              style={{
                width: '100%',
                height: '100%',
              }}
            />
          </div>
        </div>

        {/* Bottom Mini Timeline Shot Strip */}
        <div className="shrink-0 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-5 py-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-secondary)]">
              镜头节拍导航（点击定位画面，右侧实时精修运镜）
            </span>
            <span className="font-tabular">
              共 {plan.shots.length} 镜 · 总长 {formatTimecode(plan.totalDurationSec)}
            </span>
          </div>

          <div className="flex items-stretch gap-1.5 overflow-x-auto studio-scroll pb-0.5">
            {plan.shots.map((item) => {
              const active = item.shot.id === effectiveShotId;
              const widthPct = Math.max(
                8,
                (item.durationInFrames / Math.max(1, plan.totalFrames)) * 100
              );
              const ready = !item.shot.captureGuide.required || Boolean(item.shot.clip);
              return (
                <button
                  key={item.shot.id}
                  type="button"
                  onClick={() => handleSeekToShot(item.shot.id)}
                  style={{ flexBasis: `${widthPct}%`, minWidth: 92 }}
                  className={cn(
                    'flex-1 text-left px-2.5 py-2 rounded-[var(--radius-sm)] border transition-all cursor-pointer',
                    active
                      ? 'bg-[var(--bg-active)] border-[var(--accent-border)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-tabular text-[11px] font-semibold text-[var(--text-primary)]">
                      {item.shot.id}
                    </span>
                    <span
                      className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        ready
                          ? 'bg-[var(--status-emerald-text)]'
                          : 'bg-[var(--status-amber-text)]'
                      )}
                      title={ready ? '画面就绪' : '待拖入录屏'}
                    />
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                    {item.shot.title}
                  </div>
                  <div className="font-tabular text-[10px] text-[var(--text-muted)] mt-0.5">
                    {item.durationSec.toFixed(1)}s
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Studio Inspector & Export Dock */}
      <aside className="bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] flex flex-col min-h-0 overflow-hidden">
        <div className="shrink-0 h-12 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
              画面精修与导出台
            </span>
          </div>
          <Badge tone="neutral" mono>
            {isPortrait ? '9:16' : '16:9'}
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
          {/* Group 1: Global Look & Subtitles */}
          <section className="space-y-3.5">
            <div className="text-[11px] font-tabular uppercase tracking-[0.08em] text-[var(--text-muted)]">
              视觉定调 · GLOBAL STYLE
            </div>

            <div>
              <FieldLabel
                label="主题强调色"
                hint={storyboard.settings.accentColor.toUpperCase()}
              />
              <div className="flex items-center gap-2">
                {ACCENT_SWATCHES.map((sw) => {
                  const selected =
                    storyboard.settings.accentColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() =>
                        onUpdateStoryboard((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, accentColor: sw.hex },
                        }))
                      }
                      className={cn(
                        'w-7 h-7 rounded-full border-2 transition-transform cursor-pointer',
                        selected ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100'
                      )}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <SliderField
              label="动态字幕字号"
              valueDisplay={`${storyboard.settings.subtitleSize}px`}
              min={38}
              max={64}
              step={2}
              value={storyboard.settings.subtitleSize}
              onChange={(val) =>
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, subtitleSize: val },
                }))
              }
            />

            <SliderField
              label="镜间气口停顿"
              valueDisplay={`${storyboard.settings.pauseBetweenShotsSec.toFixed(2)}s`}
              min={0.05}
              max={0.45}
              step={0.03}
              value={storyboard.settings.pauseBetweenShotsSec}
              onChange={(val) =>
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, pauseBetweenShotsSec: val },
                }))
              }
            />
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Group 2: Voiceover & BGM Mix */}
          <section className="space-y-3.5">
            <div className="text-[11px] font-tabular uppercase tracking-[0.08em] text-[var(--text-muted)]">
              配音与混音 · AUDIO MIX
            </div>

            <div>
              <FieldLabel label="免费神经配音音色" />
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

            <SliderField
              label="播报语速倍率"
              valueDisplay={`${storyboard.settings.speechRate.toFixed(2)}×`}
              min={0.85}
              max={1.3}
              step={0.05}
              value={storyboard.settings.speechRate}
              onChange={(val) =>
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, speechRate: val },
                }))
              }
            />

            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              loading={ttsBusy}
              icon={<Mic className="w-3.5 h-3.5" />}
              onClick={onSynthesizeAll}
            >
              应用新音色/语速重配全部语音
            </Button>

            {/* Optional BGM Upload */}
            <div className="rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  背景音乐 BGM
                </span>
                <input
                  ref={bgmInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadBgm(f);
                    e.target.value = '';
                  }}
                />
                {storyboard.settings.bgmFilename ? (
                  <button
                    type="button"
                    onClick={onDeleteBgm}
                    className="text-[11px] text-[var(--status-rose-text)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    移除
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => bgmInputRef.current?.click()}
                    className="text-[11px] text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    上传 MP3
                  </button>
                )}
              </div>

              {storyboard.settings.bgmFilename ? (
                <>
                  <div className="font-tabular text-[11px] text-[var(--text-primary)] truncate">
                    {storyboard.settings.bgmFilename}
                  </div>
                  <SliderField
                    label="BGM 压低音量"
                    valueDisplay={`${Math.round(storyboard.settings.bgmVolume * 100)}%`}
                    min={0}
                    max={0.4}
                    step={0.02}
                    value={storyboard.settings.bgmVolume}
                    onChange={(val) =>
                      onUpdateStoryboard((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, bgmVolume: val },
                      }))
                    }
                  />
                </>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)] m-0">
                  可选：上传一首轻快科技感免版权 BGM，导出时自动循环并压低至人声下方。
                </p>
              )}
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Group 3: Selected Shot Motion Inspector */}
          {selectedScheduled && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-tabular uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  单镜微调 · {selectedScheduled.shot.id}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-[160px]">
                  {selectedScheduled.shot.title}
                </span>
              </div>

              <SliderField
                label="镜头结束推镜缩放"
                valueDisplay={`${selectedScheduled.shot.motion.zoomTo.toFixed(2)}×`}
                min={1.0}
                max={1.35}
                step={0.01}
                value={selectedScheduled.shot.motion.zoomTo}
                onChange={(val) =>
                  onUpdateStoryboard((prev) => ({
                    ...prev,
                    shots: prev.shots.map((s) =>
                      s.id === selectedScheduled.shot.id
                        ? { ...s, motion: { ...s.motion, zoomTo: val } }
                        : s
                    ),
                  }))
                }
              />

              <div className="grid grid-cols-2 gap-3">
                <SliderField
                  label="焦点 X"
                  valueDisplay={`${selectedScheduled.shot.motion.focusX}%`}
                  min={15}
                  max={85}
                  step={5}
                  value={selectedScheduled.shot.motion.focusX}
                  onChange={(val) =>
                    onUpdateStoryboard((prev) => ({
                      ...prev,
                      shots: prev.shots.map((s) =>
                        s.id === selectedScheduled.shot.id
                          ? { ...s, motion: { ...s.motion, focusX: val } }
                          : s
                      ),
                    }))
                  }
                />
                <SliderField
                  label="焦点 Y"
                  valueDisplay={`${selectedScheduled.shot.motion.focusY}%`}
                  min={15}
                  max={85}
                  step={5}
                  value={selectedScheduled.shot.motion.focusY}
                  onChange={(val) =>
                    onUpdateStoryboard((prev) => ({
                      ...prev,
                      shots: prev.shots.map((s) =>
                        s.id === selectedScheduled.shot.id
                          ? { ...s, motion: { ...s.motion, focusY: val } }
                          : s
                      ),
                    }))
                  }
                />
              </div>

              <div>
                <FieldLabel label="入镜转场" />
                <Select
                  value={selectedScheduled.shot.motion.transition}
                  onChange={(e) =>
                    onUpdateStoryboard((prev) => ({
                      ...prev,
                      shots: prev.shots.map((s) =>
                        s.id === selectedScheduled.shot.id
                          ? {
                              ...s,
                              motion: {
                                ...s.motion,
                                transition: e.target.value as ShotTransition,
                              },
                            }
                          : s
                      ),
                    }))
                  }
                >
                  <option value="cut" className="bg-[#101217]">硬切 · Cut（快节奏）</option>
                  <option value="fade" className="bg-[#101217]">淡入 · Fade（丝滑）</option>
                  <option value="slide" className="bg-[#101217]">上滑 · Slide（动感）</option>
                  <option value="zoom" className="bg-[#101217]">推镜 · Zoom（冲击）</option>
                </Select>
              </div>
            </section>
          )}
        </div>

        {/* Sticky Bottom Render Action Dock */}
        <div className="shrink-0 p-4 border-t border-[var(--border-subtle)] bg-[#0D0F14] space-y-3">
          {activeJob && activeJob.kind === 'video' && (
            <div className="rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="text-[var(--text-primary)] font-medium truncate">
                  {activeJob.message}
                </span>
                <span className="font-tabular text-[var(--text-secondary)]">
                  {Math.round(activeJob.progress * 100)}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-black/50 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(activeJob.progress * 100)}%`,
                    background:
                      activeJob.status === 'failed'
                        ? 'var(--status-rose-text)'
                        : activeJob.status === 'completed'
                          ? 'var(--status-emerald-text)'
                          : 'var(--accent)',
                  }}
                />
              </div>
              {activeJob.error && (
                <div className="text-[11px] text-[var(--status-rose-text)] break-all">
                  {activeJob.error}
                </div>
              )}
            </div>
          )}

          <Button
            variant="accent"
            size="lg"
            className="w-full"
            loading={Boolean(isRenderingCurrent)}
            icon={<Sparkles className="w-4 h-4" />}
            onClick={() => onRenderVideo(aspect)}
          >
            {isRenderingCurrent
              ? '正在渲染 H.264 成片…'
              : `一键渲染导出 ${isPortrait ? '9:16 竖屏' : '16:9 横屏'} MP4`}
          </Button>

          {latestVideos.length > 0 && (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <a
                href={latestVideos[0].url}
                download={latestVideos[0].filename}
                className="text-[11.5px] text-[var(--status-emerald-text)] hover:underline flex items-center gap-1.5 truncate"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate font-tabular">
                  {latestVideos[0].filename} ({formatFileSize(latestVideos[0].sizeBytes)})
                </span>
              </a>
              <button
                type="button"
                onClick={() => onOpenFolder('out')}
                className="text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                打开
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
