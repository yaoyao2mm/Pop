import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Clapperboard,
  Film,
  FolderPlus,
  LayoutDashboard,
  Mic,
  Send,
  Check,
  Loader2,
} from 'lucide-react';
import type { EnvironmentStatus, ProjectSummary } from '../../shared/types';
import { cn } from '../lib/format';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { SegmentedControl } from './ui/SegmentedControl';

export type StudioTab = 'overview' | 'storyboard' | 'preview' | 'publish';

export interface StudioHeaderProps {
  projects: ProjectSummary[];
  currentProjectId: string;
  activeTab: StudioTab;
  env: EnvironmentStatus | null;
  saving: boolean;
  ttsBusy: boolean;
  clipsBadge: string;
  onSelectProject: (id: string) => void;
  onOpenNewProject: () => void;
  onChangeTab: (tab: StudioTab) => void;
  onGenerateAllTts: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  projects,
  currentProjectId,
  activeTab,
  env,
  saving,
  ttsBusy,
  clipsBadge,
  onSelectProject,
  onOpenNewProject,
  onChangeTab,
  onGenerateAllTts,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentProject = projects.find((p) => p.id === currentProjectId);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="h-[52px] shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 flex items-center justify-between gap-4 select-none z-30">
      {/* Left: Brand Mark + Project Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-[7px] bg-[#0B0C0F] border border-[var(--border-default)] flex items-center justify-center relative shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <span className="font-bold text-[14px] tracking-[-0.04em] text-[var(--text-primary)] leading-none">
              P
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] absolute bottom-1 right-1 shadow-[0_0_6px_var(--accent)]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[13.5px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Pop
            </span>
            <span className="font-tabular text-[10.5px] text-[var(--text-muted)] uppercase tracking-[0.08em]">
              Studio
            </span>
          </div>
        </div>

        <span className="h-4 w-px bg-[var(--border-default)] shrink-0" />

        {/* Project Switcher Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] flex items-center gap-2 transition-colors cursor-pointer max-w-[220px]"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0" />
            <span className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
              {currentProject?.name ?? currentProjectId}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </button>

          {menuOpen && (
            <div className="absolute left-0 mt-1.5 w-[264px] rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[0_18px_48px_rgba(0,0,0,0.65)] p-1.5 z-50">
              <div className="px-2 py-1 text-[10.5px] font-tabular uppercase tracking-[0.08em] text-[var(--text-muted)]">
                本地制片项目 ({projects.length})
              </div>
              <div className="max-h-[240px] overflow-y-auto studio-scroll space-y-0.5 mt-0.5">
                {projects.map((p) => {
                  const active = p.id === currentProjectId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProject(p.id);
                        setMenuOpen(false);
                      }}
                      className={cn(
                        'w-full text-left px-2.5 py-2 rounded-[var(--radius-sm)] flex items-center justify-between gap-2 transition-colors cursor-pointer',
                        active
                          ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                          : 'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {p.tagline}
                        </div>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="border-t border-[var(--border-subtle)] mt-1.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenNewProject();
                  }}
                  className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] flex items-center gap-2 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>新建宣传项目</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: 4-Stage Studio Navigation */}
      <SegmentedControl<StudioTab>
        value={activeTab}
        onChange={onChangeTab}
        options={[
          {
            value: 'overview',
            label: '制片概览',
            icon: <LayoutDashboard className="w-3.5 h-3.5" />,
          },
          {
            value: 'storyboard',
            label: '分镜与素材',
            icon: <Clapperboard className="w-3.5 h-3.5" />,
            badge: clipsBadge,
          },
          {
            value: 'preview',
            label: '预览与渲染',
            icon: <Film className="w-3.5 h-3.5" />,
          },
          {
            value: 'publish',
            label: '多平台发布',
            icon: <Send className="w-3.5 h-3.5" />,
          },
        ]}
      />

      {/* Right: Sync Status, Runtime Health, Quick Action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
          {saving ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-[var(--accent)]" />
              <span>正在同步…</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-emerald-text)]" />
              <span>本地已同步</span>
            </>
          )}
        </div>

        {env && (
          <Badge
            tone={env.ffmpegAvailable ? 'emerald' : 'amber'}
            mono
            dot
            className="hidden lg:inline-flex"
          >
            {env.ffmpegAvailable ? 'FFMPEG · TTS' : 'NO FFMPEG'}
          </Badge>
        )}

        <Button
          variant="primary"
          size="sm"
          loading={ttsBusy}
          icon={<Mic className="w-3.5 h-3.5" />}
          onClick={onGenerateAllTts}
        >
          一键全配音
        </Button>
      </div>
    </header>
  );
};
