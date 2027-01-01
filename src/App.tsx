import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type {
  AspectMode,
  EnvironmentStatus,
  OutputArtifact,
  PlatformId,
  ProjectStoryboard,
  ProjectSummary,
  RenderJobState,
} from '../shared/types';
import { NewProjectModal } from './components/NewProjectModal';
import { StudioHeader, type StudioTab } from './components/StudioHeader';
import { Button } from './components/ui/Button';
import { ToastStack, type ToastItem } from './components/ui/Toast';
import { api } from './lib/api';
import { OverviewView } from './views/OverviewView';
import { PreviewView } from './views/PreviewView';
import { PublishView } from './views/PublishView';
import { StoryboardView } from './views/StoryboardView';

function readInitialTab(): StudioTab {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'storyboard' || hash === 'preview' || hash === 'publish' || hash === 'overview') {
    return hash;
  }
  return 'overview';
}

export const App: React.FC = () => {
  const [env, setEnv] = useState<EnvironmentStatus | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string>('vision');
  const [storyboard, setStoryboard] = useState<ProjectStoryboard | null>(null);
  const [outputs, setOutputs] = useState<OutputArtifact[]>([]);
  const [activeTab, setActiveTabState] = useState<StudioTab>(readInitialTab);
  const [previewAspect, setPreviewAspect] = useState<AspectMode>('portrait');
  const [focusShotId, setFocusShotId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [ttsBusyAll, setTtsBusyAll] = useState(false);
  const [ttsBusyShotId, setTtsBusyShotId] = useState<string | null>(null);
  const [uploadingShotId, setUploadingShotId] = useState<string | null>(null);
  const [activeJob, setActiveJob] = useState<RenderJobState | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const saveTimerRef = useRef<number | null>(null);

  const setActiveTab = useCallback((tab: StudioTab) => {
    setActiveTabState(tab);
    window.history.replaceState(null, '', `#${tab}`);
  }, []);

  const notify = useCallback((tone: ToastItem['tone'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshProjectList = useCallback(async () => {
    const { projects: list } = await api.listProjects();
    setProjects(list);
    return list;
  }, []);

  const loadProjectData = useCallback(async (projectId: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, envInfo] = await Promise.all([
        api.getProject(projectId),
        api.getEnv().catch(() => null),
      ]);
      setStoryboard(data.storyboard);
      setOutputs(data.outputs);
      if (envInfo) setEnv(envInfo);
      setCurrentProjectId(projectId);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [envInfo, list] = await Promise.all([api.getEnv(), refreshProjectList()]);
        setEnv(envInfo);
        const initialId = list.some((p) => p.id === 'vision')
          ? 'vision'
          : list[0]?.id ?? 'vision';
        await loadProjectData(initialId);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      }
    })();
  }, [loadProjectData, refreshProjectList]);

  // Poll active background render job
  useEffect(() => {
    if (
      !activeJob ||
      activeJob.status === 'completed' ||
      activeJob.status === 'failed'
    ) {
      return;
    }
    const timer = window.setInterval(async () => {
      try {
        const { job } = await api.getJob(activeJob.jobId);
        setActiveJob(job);
        if (job.status === 'completed') {
          notify('success', job.message || '导出完成！');
          const refreshed = await api.getProject(currentProjectId);
          setOutputs(refreshed.outputs);
        } else if (job.status === 'failed') {
          notify('error', `导出失败：${job.error ?? '未知错误'}`);
        }
      } catch {
        // retry on next tick
      }
    }, 900);
    return () => window.clearInterval(timer);
  }, [activeJob, currentProjectId, notify]);

  const handleUpdateStoryboard = useCallback(
    (updater: (prev: ProjectStoryboard) => ProjectStoryboard) => {
      setStoryboard((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current);
        }
        setSaving(true);
        saveTimerRef.current = window.setTimeout(async () => {
          try {
            await api.saveStoryboard(next.id, next);
            await refreshProjectList();
          } catch (err) {
            notify('error', `自动保存失败：${err instanceof Error ? err.message : String(err)}`);
          } finally {
            setSaving(false);
          }
        }, 420);
        return next;
      });
    },
    [notify, refreshProjectList]
  );

  const handleSynthesizeShot = async (shotId: string) => {
    if (!storyboard) return;
    const shot = storyboard.shots.find((s) => s.id === shotId);
    if (!shot) return;
    setTtsBusyShotId(shotId);
    try {
      const { storyboard: updated } = await api.synthesizeShotTts(storyboard.id, shotId, {
        narration: shot.narration,
        voice: storyboard.settings.voice,
        speechRate: storyboard.settings.speechRate,
      });
      setStoryboard(updated);
      await refreshProjectList();
      notify('success', `镜头 ${shotId} 免费配音生成完成`);
    } catch (err) {
      notify('error', `配音生成失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setTtsBusyShotId(null);
    }
  };

  const handleSynthesizeAll = async () => {
    if (!storyboard) return;
    setTtsBusyAll(true);
    notify('info', '正在调用免费中文神经语音批量合成所有镜头…');
    try {
      const { storyboard: updated, errors } = await api.synthesizeAllTts(storyboard.id, {
        voice: storyboard.settings.voice,
        speechRate: storyboard.settings.speechRate,
      });
      setStoryboard(updated);
      await refreshProjectList();
      if (errors.length > 0) {
        notify('error', `部分镜头配音失败（${errors.length} 镜）：${errors[0].error}`);
      } else {
        notify('success', `全部 ${updated.shots.length} 镜配音与字级字幕时间轴已就绪！`);
      }
    } catch (err) {
      notify('error', `批量配音失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setTtsBusyAll(false);
    }
  };

  const handleUploadClip = async (shotId: string, file: File) => {
    if (!storyboard) return;
    setUploadingShotId(shotId);
    try {
      const { storyboard: updated } = await api.uploadShotClip(storyboard.id, shotId, file);
      setStoryboard(updated);
      await refreshProjectList();
      notify('success', `已将 ${file.name} 归档至镜头 ${shotId}`);
    } catch (err) {
      notify('error', `上传素材失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploadingShotId(null);
    }
  };

  const handleDeleteClip = async (shotId: string) => {
    if (!storyboard) return;
    try {
      const { storyboard: updated } = await api.deleteShotClip(storyboard.id, shotId);
      setStoryboard(updated);
      await refreshProjectList();
      notify('info', `已移除镜头 ${shotId} 的录屏素材`);
    } catch (err) {
      notify('error', `移除失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleUploadBgm = async (file: File) => {
    if (!storyboard) return;
    try {
      const { storyboard: updated } = await api.uploadBgm(storyboard.id, file);
      setStoryboard(updated);
      notify('success', `已添加背景音乐 ${file.name}`);
    } catch (err) {
      notify('error', `上传 BGM 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleDeleteBgm = async () => {
    if (!storyboard) return;
    try {
      const { storyboard: updated } = await api.deleteBgm(storyboard.id);
      setStoryboard(updated);
      notify('info', '已移除背景音乐');
    } catch (err) {
      notify('error', `移除 BGM 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleRenderVideo = async (aspect: AspectMode) => {
    if (!storyboard) return;
    try {
      // Ensure latest edits are saved before rendering
      await api.saveStoryboard(storyboard.id, storyboard);
      const { job } = await api.startVideoRender(storyboard.id, aspect);
      setActiveJob(job);
      notify('info', `已启动 ${aspect === 'portrait' ? '9:16 竖屏' : '16:9 横屏'} MP4 渲染任务`);
    } catch (err) {
      notify('error', `启动渲染失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleRenderCover = async (platform: PlatformId) => {
    if (!storyboard) return;
    try {
      await api.saveStoryboard(storyboard.id, storyboard);
      const { job } = await api.startCoverRender(storyboard.id, platform);
      setActiveJob(job);
      notify('info', '正在渲染高清封面 PNG…');
    } catch (err) {
      notify('error', `启动封面导出失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleOpenFolder = async (sub: 'out' | 'clips' | 'root') => {
    if (!storyboard) return;
    try {
      await api.openFolder(storyboard.id, sub);
    } catch (err) {
      notify('error', `无法打开目录：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleCreateProject = async (payload: {
    name: string;
    tagline: string;
    sourceRepoPath?: string;
    category?: string;
  }) => {
    try {
      const { storyboard: created } = await api.createProject(payload);
      await refreshProjectList();
      setStoryboard(created);
      setOutputs([]);
      setCurrentProjectId(created.id);
      setActiveTab('overview');
      notify('success', `已创建新宣传项目「${created.name}」`);
    } catch (err) {
      notify('error', `创建失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const clipsRequired = storyboard
    ? storyboard.shots.filter((s) => s.captureGuide.required).length
    : 0;
  const clipsReady = storyboard
    ? storyboard.shots.filter((s) => s.captureGuide.required && Boolean(s.clip)).length
    : 0;

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      <StudioHeader
        projects={projects}
        currentProjectId={currentProjectId}
        activeTab={activeTab}
        env={env}
        saving={saving}
        ttsBusy={ttsBusyAll}
        clipsBadge={`${clipsReady}/${clipsRequired}`}
        onSelectProject={(id) => void loadProjectData(id)}
        onOpenNewProject={() => setNewModalOpen(true)}
        onChangeTab={setActiveTab}
        onGenerateAllTts={() => void handleSynthesizeAll()}
      />

      <main className="flex-1 min-h-0 overflow-hidden">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
            <span className="text-[12.5px]">正在加载本地制片工程…</span>
          </div>
        ) : loadError || !storyboard ? (
          <div className="h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="text-[14px] font-semibold text-[var(--text-primary)]">
              无法连接到 Pop Studio 本地服务
            </div>
            <p className="text-[12px] text-[var(--text-muted)] max-w-md m-0">
              {loadError ?? '请确认本地 API 服务（端口 4791）已启动。'}
            </p>
            <Button
              variant="secondary"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void loadProjectData(currentProjectId)}
            >
              重新连接
            </Button>
          </div>
        ) : activeTab === 'overview' ? (
          <OverviewView
            storyboard={storyboard}
            outputs={outputs}
            ttsBusy={ttsBusyAll}
            onNavigate={setActiveTab}
            onGenerateAllTts={() => void handleSynthesizeAll()}
            onOpenFolder={(sub) => void handleOpenFolder(sub)}
          />
        ) : activeTab === 'storyboard' ? (
          <StoryboardView
            storyboard={storyboard}
            ttsBusyShotId={ttsBusyShotId}
            ttsBusyAll={ttsBusyAll}
            uploadingShotId={uploadingShotId}
            onUpdateStoryboard={handleUpdateStoryboard}
            onSynthesizeShot={(id) => void handleSynthesizeShot(id)}
            onSynthesizeAll={() => void handleSynthesizeAll()}
            onUploadClip={(id, file) => void handleUploadClip(id, file)}
            onDeleteClip={(id) => void handleDeleteClip(id)}
            onJumpToPreviewShot={(shotId, preferredAspect) => {
              setPreviewAspect(preferredAspect);
              setFocusShotId(shotId);
              setActiveTab('preview');
            }}
          />
        ) : activeTab === 'preview' ? (
          <PreviewView
            storyboard={storyboard}
            aspect={previewAspect}
            focusShotId={focusShotId}
            activeJob={activeJob}
            outputs={outputs}
            ttsBusy={ttsBusyAll}
            onChangeAspect={setPreviewAspect}
            onUpdateStoryboard={handleUpdateStoryboard}
            onSynthesizeAll={() => void handleSynthesizeAll()}
            onUploadBgm={(file) => void handleUploadBgm(file)}
            onDeleteBgm={() => void handleDeleteBgm()}
            onRenderVideo={(asp) => void handleRenderVideo(asp)}
            onOpenFolder={(sub) => void handleOpenFolder(sub)}
          />
        ) : (
          <PublishView
            storyboard={storyboard}
            outputs={outputs}
            activeJob={activeJob}
            onUpdateStoryboard={handleUpdateStoryboard}
            onRenderCover={(platform) => void handleRenderCover(platform)}
            onOpenFolder={(sub) => void handleOpenFolder(sub)}
            onNotify={notify}
          />
        )}
      </main>

      <NewProjectModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreateProject}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
};
