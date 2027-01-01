import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clapperboard,
  Film,
  FolderOpen,
  Mic,
  Monitor,
  Smartphone,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { OutputArtifact, ProjectStoryboard } from '../../shared/types';
import { FREE_CHINESE_VOICES } from '../../shared/voices';
import { formatDurationShort, formatFileSize } from '../lib/format';
import { buildTimeline } from '../remotion/timeline';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import type { StudioTab } from '../components/StudioHeader';

export interface OverviewViewProps {
  storyboard: ProjectStoryboard;
  outputs: OutputArtifact[];
  ttsBusy: boolean;
  onNavigate: (tab: StudioTab) => void;
  onGenerateAllTts: () => void;
  onOpenFolder: (sub: 'out' | 'clips' | 'root') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  storyboard,
  outputs,
  ttsBusy,
  onNavigate,
  onGenerateAllTts,
  onOpenFolder,
}) => {
  const portraitPlan = buildTimeline(storyboard, 'portrait');
  const landscapePlan = buildTimeline(storyboard, 'landscape');

  const clipsRequired = storyboard.shots.filter((s) => s.captureGuide.required).length;
  const clipsReady = storyboard.shots.filter(
    (s) => s.captureGuide.required && Boolean(s.clip)
  ).length;
  const motionAutoCount = storyboard.shots.length - clipsRequired;
  const audioReady = storyboard.shots.filter((s) => Boolean(s.audio)).length;
  const voicePreset = FREE_CHINESE_VOICES.find((v) => v.id === storyboard.settings.voice);

  const clipRatio = clipsRequired > 0 ? Math.round((clipsReady / clipsRequired) * 100) : 100;
  const audioRatio =
    storyboard.shots.length > 0
      ? Math.round((audioReady / storyboard.shots.length) * 100)
      : 0;

  const steps = [
    {
      done: audioReady === storyboard.shots.length && storyboard.shots.length > 0,
      title: 'Gate 1 · 审剧本并生成免费中文配音',
      desc: '检查每镜钩子与口播文案，一键合成词级同步神经语音，先听一遍整体节奏。',
      cta: audioReady === storyboard.shots.length ? '去微调文案' : '立即生成全套配音',
      onClick:
        audioReady === storyboard.shots.length
          ? () => onNavigate('storyboard')
          : onGenerateAllTts,
    },
    {
      done: clipsReady === clipsRequired && clipsRequired > 0,
      title: `按清单录制 ${clipsRequired} 段 6–10 秒实机短片`,
      desc: '推荐用免费开源的 OpenScreen 照着分镜卡片录屏，直接拖进对应卡片自动归档。',
      cta: '打开分镜与录屏清单',
      onClick: () => onNavigate('storyboard'),
    },
    {
      done: outputs.some((o) => o.kind === 'video'),
      title: 'Gate 2 · 双画幅预览微调并一键出片',
      desc: '在预览台核对 9:16 安全区与 16:9 横屏动效，一键导出 MP4 与三平台封面 PNG。',
      cta: '进入实时预览台',
      onClick: () => onNavigate('preview'),
    },
  ];

  return (
    <div className="h-full overflow-y-auto studio-scroll">
      <div className="max-w-[1180px] mx-auto px-6 py-6 space-y-5">
        {/* Hero Project Banner */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-xl)] p-6 relative overflow-hidden">
          <div
            className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none opacity-15 blur-3xl"
            style={{ background: storyboard.settings.accentColor }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent" mono dot>
                  PROJECT #{storyboard.id.toUpperCase()}
                </Badge>
                <Badge tone="neutral">{storyboard.category}</Badge>
                {storyboard.sourceRepoPath && (
                  <span className="inline-flex items-center gap-1.5 h-[22px] px-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-tabular text-[11px] text-[var(--text-secondary)]">
                    <Terminal className="w-3 h-3 text-[var(--text-muted)]" />
                    {storyboard.sourceRepoPath}
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                  {storyboard.name}
                  <span className="text-[var(--text-muted)] font-normal mx-2.5">/</span>
                  <span className="text-[16px] font-medium text-[var(--text-secondary)]">
                    {storyboard.tagline}
                  </span>
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                variant="secondary"
                size="md"
                icon={<Clapperboard className="w-3.5 h-3.5" />}
                onClick={() => onNavigate('storyboard')}
              >
                分镜与录屏清单
              </Button>
              <Button
                variant="secondary"
                size="md"
                loading={ttsBusy}
                icon={<Mic className="w-3.5 h-3.5" />}
                onClick={onGenerateAllTts}
              >
                生成全部免费配音
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={<Film className="w-3.5 h-3.5" />}
                onClick={() => onNavigate('preview')}
              >
                进入预览渲染台
              </Button>
            </div>
          </div>
        </div>

        {/* 4 Equal-Width Telemetry KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* KPI 1: Clips */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                实机录屏素材
              </span>
              <Badge tone={clipsReady === clipsRequired ? 'emerald' : 'amber'} mono>
                {clipRatio}%
              </Badge>
            </div>
            <div>
              <div className="font-tabular text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-none">
                {clipsReady}
                <span className="text-[14px] text-[var(--text-muted)] font-normal">
                  {' '}
                  / {clipsRequired} 镜
                </span>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-1.5">
                另有 {motionAutoCount} 镜由代码自动渲染
              </p>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${clipRatio}%`,
                  background:
                    clipsReady === clipsRequired
                      ? 'var(--status-emerald-text)'
                      : 'var(--accent)',
                }}
              />
            </div>
          </div>

          {/* KPI 2: TTS Audio */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                免费神经配音
              </span>
              <Badge tone={audioReady === storyboard.shots.length ? 'emerald' : 'sky'} mono>
                {audioRatio}%
              </Badge>
            </div>
            <div>
              <div className="font-tabular text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-none">
                {audioReady}
                <span className="text-[14px] text-[var(--text-muted)] font-normal">
                  {' '}
                  / {storyboard.shots.length} 句
                </span>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-1.5 truncate">
                {voicePreset?.name ?? storyboard.settings.voice}
              </p>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${audioRatio}%`,
                  background:
                    audioReady === storyboard.shots.length
                      ? 'var(--status-emerald-text)'
                      : 'var(--status-sky-text)',
                }}
              />
            </div>
          </div>

          {/* KPI 3: Portrait 9:16 */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                小红书 · 抖音竖屏
              </span>
              <Smartphone className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            </div>
            <div>
              <div className="font-tabular text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-none">
                {formatDurationShort(portraitPlan.totalDurationSec)}
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-1.5 font-tabular">
                1080×1920 · {portraitPlan.shots.length} 镜快节奏
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge tone="neutral" mono>
                9:16
              </Badge>
              <Badge tone="neutral" mono>
                30 FPS
              </Badge>
            </div>
          </div>

          {/* KPI 4: Landscape 16:9 */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                B站硬核横屏
              </span>
              <Monitor className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            </div>
            <div>
              <div className="font-tabular text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-none">
                {formatDurationShort(landscapePlan.totalDurationSec)}
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-1.5 font-tabular">
                1920×1080 · {landscapePlan.shots.length} 镜完整版
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge tone="neutral" mono>
                16:9
              </Badge>
              <Badge tone="sky" mono>
                含深度加餐
              </Badge>
            </div>
          </div>
        </div>

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: AI Director Brief */}
          <Panel
            title="AI 导演爆款诊断卡"
            subtitle="遵循 Hook-Retain-Reward 与包装 80% 法则自动提炼"
            action={
              <Badge tone="accent" mono>
                <Sparkles className="w-3 h-3" />
                DIRECTOR BRIEF
              </Badge>
            }
            className="lg:col-span-7"
            bodyClassName="p-0 divide-y divide-[var(--border-subtle)]"
          >
            {[
              { label: '目标受众', tag: 'AUDIENCE', value: storyboard.brief.targetAudience },
              { label: '核心痛点', tag: 'PAIN', value: storyboard.brief.corePain },
              {
                label: '差异化爽点',
                tag: 'ADVANTAGE',
                value: storyboard.brief.unfairAdvantage,
              },
              {
                label: '黄金 3 秒钩子',
                tag: '0–3S HOOK',
                value: storyboard.brief.hookStrategy,
              },
              { label: '互动转化 CTA', tag: 'PAYOFF', value: storyboard.brief.callToAction },
            ].map((row) => (
              <div key={row.tag} className="px-4 py-3.5 grid grid-cols-[120px_1fr] gap-4">
                <div>
                  <div className="text-[12px] font-medium text-[var(--text-primary)]">
                    {row.label}
                  </div>
                  <div className="font-tabular text-[10px] text-[var(--text-muted)] tracking-[0.06em] mt-0.5">
                    {row.tag}
                  </div>
                </div>
                <p className="text-[12.5px] text-[var(--text-secondary)] leading-[1.65] m-0">
                  {row.value}
                </p>
              </div>
            ))}
          </Panel>

          {/* Right: 3-Step Execution Checklist + Outputs */}
          <div className="lg:col-span-5 space-y-5">
            <Panel
              title="3 步轻量出片流程"
              subtitle="AI 负责 85% 编排与合成，你只需把关两个轻闸门"
              bodyClassName="space-y-3"
            >
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    {step.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-emerald-text)] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                        {step.title}
                      </div>
                      <p className="text-[11.5px] text-[var(--text-muted)] mt-1 leading-relaxed m-0">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                  <div className="pl-6">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={step.onClick}
                      className="px-2 -ml-2 text-[var(--text-primary)] hover:text-white"
                    >
                      <span>{step.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </Panel>

            <Panel
              title="本地输出产物"
              subtitle={`projects/${storyboard.id}/out/`}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<FolderOpen className="w-3.5 h-3.5" />}
                  onClick={() => onOpenFolder('out')}
                >
                  打开目录
                </Button>
              }
            >
              {outputs.length === 0 ? (
                <div className="py-5 text-center text-[12px] text-[var(--text-muted)]">
                  尚未导出 MP4 或封面，前往「预览与渲染」一键生成。
                </div>
              ) : (
                <div className="space-y-2">
                  {outputs.map((item) => (
                    <a
                      key={item.filename}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-tabular text-[12px] text-[var(--text-primary)] truncate">
                          {item.filename}
                        </div>
                        <div className="font-tabular text-[11px] text-[var(--text-muted)]">
                          {formatFileSize(item.sizeBytes)}
                        </div>
                      </div>
                      <Badge tone={item.kind === 'video' ? 'accent' : 'sky'} mono>
                        {item.kind === 'video' ? 'MP4' : 'PNG'}
                      </Badge>
                    </a>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
};
