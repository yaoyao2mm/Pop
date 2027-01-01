import React, { useState } from 'react';
import { Player } from '@remotion/player';
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import type {
  OutputArtifact,
  PlatformId,
  ProjectStoryboard,
  RenderJobState,
} from '../../shared/types';
import { cn, formatFileSize } from '../lib/format';
import { PopCover } from '../remotion/PopCover';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { FieldLabel, Input, Textarea } from '../components/ui/FormControls';
import { Panel } from '../components/ui/Panel';
import { SegmentedControl } from '../components/ui/SegmentedControl';

export interface PublishViewProps {
  storyboard: ProjectStoryboard;
  outputs: OutputArtifact[];
  activeJob: RenderJobState | null;
  onUpdateStoryboard: (updater: (prev: ProjectStoryboard) => ProjectStoryboard) => void;
  onRenderCover: (platform: PlatformId) => void;
  onOpenFolder: (sub: 'out' | 'clips' | 'root') => void;
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}

const COVER_DIMS: Record<PlatformId, { width: number; height: number; ratio: string }> = {
  xiaohongshu: { width: 1242, height: 1660, ratio: '3 / 4' },
  douyin: { width: 1080, height: 1920, ratio: '9 / 16' },
  bilibili: { width: 1920, height: 1080, ratio: '16 / 9' },
};

export const PublishView: React.FC<PublishViewProps> = ({
  storyboard,
  outputs,
  activeJob,
  onUpdateStoryboard,
  onRenderCover,
  onOpenFolder,
  onNotify,
}) => {
  const [platform, setPlatform] = useState<PlatformId>('xiaohongshu');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyData = storyboard.publish[platform];
  const dims = COVER_DIMS[platform];

  const isRenderingCover =
    activeJob &&
    activeJob.kind === 'cover' &&
    activeJob.target === platform &&
    (activeJob.status === 'queued' ||
      activeJob.status === 'bundling' ||
      activeJob.status === 'rendering');

  const patchPlatform = (patch: Partial<typeof copyData>) => {
    onUpdateStoryboard((prev) => ({
      ...prev,
      publish: {
        ...prev.publish,
        [platform]: {
          ...prev.publish[platform],
          ...patch,
        },
      },
    }));
  };

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify('success', `已复制${label}到剪贴板`);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      onNotify('error', '剪贴板写入失败，请手动选中复制');
    }
  };

  const activeTitle =
    copyData.titleOptions[copyData.selectedTitleIndex]?.title ??
    copyData.titleOptions[0]?.title ??
    storyboard.name;

  const fullBodyWithTags = `${copyData.description.trim()}\n\n${copyData.tags
    .map((t) => `#${t}`)
    .join(' ')}`;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Platform Switcher Sub-bar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<PlatformId>
          size="sm"
          value={platform}
          onChange={setPlatform}
          options={[
            { value: 'xiaohongshu', label: '小红书', badge: '3:4 封面' },
            { value: 'douyin', label: '抖音', badge: '9:16 竖屏' },
            { value: 'bilibili', label: 'B站', badge: '16:9 横屏' },
          ]}
        />

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Copy className="w-3.5 h-3.5" />}
            onClick={() =>
              void copyText(
                'all',
                `${activeTitle}\n\n${fullBodyWithTags}`,
                `${copyData.label}完整发布包`
              )
            }
          >
            一键复制标题 + 正文 + 标签
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<FolderOpen className="w-3.5 h-3.5" />}
            onClick={() => onOpenFolder('out')}
          >
            打开导出目录
          </Button>
        </div>
      </div>

      {/* Main 2-Column Publish Workspace */}
      <div className="flex-1 overflow-y-auto studio-scroll">
        <div className="max-w-[1200px] mx-auto px-6 py-5 grid grid-cols-1 lg:grid-cols-[1fr_410px] gap-5 items-start">
          {/* Left: Viral Packaging & Copywriting */}
          <div className="space-y-5">
            <Panel
              title={`${copyData.label} · 爆款标题候选`}
              subtitle="按点击率公式生成，点击选定主标题"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  icon={
                    copiedKey === 'title' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--status-emerald-text)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={() => void copyText('title', activeTitle, '标题')}
                >
                  复制选中标题
                </Button>
              }
              bodyClassName="space-y-2.5"
            >
              {copyData.titleOptions.map((opt, idx) => {
                const selected = idx === copyData.selectedTitleIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => patchPlatform({ selectedTitleIndex: idx })}
                    className={cn(
                      'w-full text-left p-3.5 rounded-[var(--radius-md)] border transition-all cursor-pointer flex items-start justify-between gap-3',
                      selected
                        ? 'bg-[var(--bg-active)] border-[var(--accent-border)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="text-[13.5px] font-semibold text-[var(--text-primary)] leading-snug">
                        {opt.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        公式：{opt.formula}
                      </div>
                    </div>
                    <Badge tone={selected ? 'accent' : 'emerald'} mono>
                      {opt.score} 分
                    </Badge>
                  </button>
                );
              })}
            </Panel>

            <Panel
              title="正文文案与话题标签"
              subtitle="支持直接精修，实时保存到项目文件"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  icon={
                    copiedKey === 'body' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--status-emerald-text)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={() => void copyText('body', fullBodyWithTags, '正文与标签')}
                >
                  复制正文 + 标签
                </Button>
              }
              bodyClassName="space-y-4"
            >
              <div>
                <FieldLabel label="正文内容" hint={`${copyData.description.length} 字`} />
                <Textarea
                  rows={8}
                  value={copyData.description}
                  onChange={(e) => patchPlatform({ description: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel label="话题标签" hint="空格或逗号分隔" />
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {copyData.tags.map((tag) => (
                    <Badge key={tag} tone="neutral">
                      #{tag}
                    </Badge>
                  ))}
                </div>
                <Input
                  value={copyData.tags.join(' ')}
                  onChange={(e) =>
                    patchPlatform({
                      tags: e.target.value
                        .split(/[\s,，#]+/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            </Panel>

            <Panel
              title="置顶评论互动钩子"
              subtitle="发布后立刻置顶在评论区，拉高评论互动权重"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  icon={
                    copiedKey === 'comment' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--status-emerald-text)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={() =>
                    void copyText('comment', copyData.pinnedComment, '置顶评论')
                  }
                >
                  复制评论
                </Button>
              }
            >
              <Textarea
                rows={3}
                value={copyData.pinnedComment}
                onChange={(e) => patchPlatform({ pinnedComment: e.target.value })}
              />
            </Panel>
          </div>

          {/* Right: Live High-Res Cover Designer & Artifacts */}
          <div className="space-y-5">
            <Panel
              title={`${copyData.label} · 实时封面工坊`}
              subtitle={`导出规格 ${dims.width}×${dims.height} PNG`}
              action={
                <Badge tone="sky" mono>
                  {copyData.coverAspect}
                </Badge>
              }
              bodyClassName="space-y-4"
            >
              <div className="w-full rounded-[var(--radius-md)] bg-[#06070A] border border-[var(--border-subtle)] p-4 flex items-center justify-center">
                <div
                  className="rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-default)] shadow-[0_14px_40px_rgba(0,0,0,0.65)] shrink-0"
                  style={
                    platform === 'douyin'
                      ? { width: 224, height: 398 }
                      : platform === 'xiaohongshu'
                        ? { width: 282, height: 376 }
                        : { width: '100%', aspectRatio: '16 / 9' }
                  }
                >
                  <Player
                    component={PopCover}
                    inputProps={{ storyboard, platform }}
                    durationInFrames={1}
                    fps={30}
                    compositionWidth={dims.width}
                    compositionHeight={dims.height}
                    controls={false}
                    acknowledgeRemotionLicense
                    style={{ width: '100%', height: '100%' }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <FieldLabel label="封面顶标 Badge" />
                  <Input
                    value={copyData.coverBadge}
                    onChange={(e) => patchPlatform({ coverBadge: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel label="封面主标题（支持换行）" />
                  <Textarea
                    rows={2}
                    value={copyData.coverHeadline}
                    onChange={(e) => patchPlatform({ coverHeadline: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel label="封面副标题" />
                  <Input
                    value={copyData.coverSubline}
                    onChange={(e) => patchPlatform({ coverSubline: e.target.value })}
                  />
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                loading={Boolean(isRenderingCover)}
                icon={<Sparkles className="w-4 h-4" />}
                onClick={() => onRenderCover(platform)}
              >
                {isRenderingCover
                  ? '正在渲染高清封面 PNG…'
                  : `导出 ${copyData.label} 高清封面 PNG`}
              </Button>
            </Panel>

            <Panel
              title="已导出的成片与封面"
              subtitle={`projects/${storyboard.id}/out/`}
              action={
                <Badge tone="neutral" mono>
                  {outputs.length} 个文件
                </Badge>
              }
            >
              {outputs.length === 0 ? (
                <div className="py-6 text-center space-y-1.5 text-[var(--text-muted)]">
                  <ImageIcon className="w-5 h-5 mx-auto opacity-60" />
                  <div className="text-[12px]">点击上方按钮即可导出高清封面 PNG</div>
                </div>
              ) : (
                <div className="space-y-2">
                  {outputs.map((item) => (
                    <div
                      key={item.filename}
                      className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                    >
                      <div className="min-w-0">
                        <div className="font-tabular text-[11.5px] text-[var(--text-primary)] truncate">
                          {item.filename}
                        </div>
                        <div className="font-tabular text-[10.5px] text-[var(--text-muted)]">
                          {formatFileSize(item.sizeBytes)}
                        </div>
                      </div>
                      <a
                        href={item.url}
                        download={item.filename}
                        className="h-7 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[11.5px] text-[var(--text-primary)] inline-flex items-center gap-1 shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        下载
                      </a>
                    </div>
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
