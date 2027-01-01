import crypto from 'node:crypto';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import type {
  AspectMode,
  PlatformId,
  ProjectStoryboard,
  RenderJobState,
} from '../shared/types.js';
import { ensureProjectDirs, loadStoryboard, ROOT_DIR } from './store.js';

const jobs = new Map<string, RenderJobState>();
let cachedServeUrl: string | null = null;
let bundlingPromise: Promise<string> | null = null;

function absolutizeMediaUrl(url: string | undefined, apiOrigin: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${apiOrigin}${url.startsWith('/') ? '' : '/'}${url}`;
}

function hydrateStoryboardForRenderer(
  storyboard: ProjectStoryboard,
  apiOrigin: string
): ProjectStoryboard {
  return {
    ...storyboard,
    shots: storyboard.shots.map((shot) => ({
      ...shot,
      clip: shot.clip
        ? { ...shot.clip, url: absolutizeMediaUrl(shot.clip.url, apiOrigin) }
        : null,
      audio: shot.audio
        ? { ...shot.audio, url: absolutizeMediaUrl(shot.audio.url, apiOrigin) }
        : null,
    })),
  };
}

async function getRemotionBundle(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl;
  if (!bundlingPromise) {
    const entryPoint = path.join(ROOT_DIR, 'src', 'remotion', 'index.ts');
    bundlingPromise = bundle({
      entryPoint,
      onProgress: () => {},
    })
      .then((url) => {
        cachedServeUrl = url;
        return url;
      })
      .catch((err) => {
        bundlingPromise = null;
        throw err;
      });
  }
  return bundlingPromise;
}

export function getJob(jobId: string): RenderJobState | undefined {
  return jobs.get(jobId);
}

export function listJobs(projectId?: string): RenderJobState[] {
  const all = Array.from(jobs.values());
  const filtered = projectId ? all.filter((j) => j.projectId === projectId) : all;
  return filtered.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function startVideoRenderJob(params: {
  projectId: string;
  aspect: AspectMode;
  apiOrigin: string;
}): RenderJobState {
  const jobId = `vid_${crypto.randomBytes(5).toString('hex')}`;
  const state: RenderJobState = {
    jobId,
    projectId: params.projectId,
    kind: 'video',
    target: params.aspect,
    status: 'queued',
    progress: 0.02,
    message: '正在准备 Remotion 渲染任务…',
    startedAt: new Date().toISOString(),
  };
  jobs.set(jobId, state);

  void (async () => {
    try {
      const projectDir = await ensureProjectDirs(params.projectId);
      const rawStoryboard = await loadStoryboard(params.projectId);
      const storyboard = hydrateStoryboardForRenderer(rawStoryboard, params.apiOrigin);

      state.status = 'bundling';
      state.progress = 0.08;
      state.message = '正在编译 Remotion 视频工程包…';

      const serveUrl = await getRemotionBundle();
      const compositionId = params.aspect === 'portrait' ? 'PopPortrait' : 'PopLandscape';
      const inputProps = {
        storyboard,
        aspect: params.aspect,
        apiOrigin: params.apiOrigin,
        forExport: true,
      };

      const composition = await selectComposition({
        serveUrl,
        id: compositionId,
        inputProps,
      });

      const filename = `${params.projectId}-${params.aspect === 'portrait' ? '9x16-xhs-douyin' : '16x9-bilibili'}.mp4`;
      const outputLocation = path.join(projectDir, 'out', filename);

      state.status = 'rendering';
      state.progress = 0.14;
      state.message = `正在逐帧渲染 ${composition.width}×${composition.height} H.264 视频…`;

      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        pixelFormat: 'yuv420p',
        outputLocation,
        inputProps,
        onProgress: ({ progress }) => {
          state.progress = Number((0.14 + progress * 0.85).toFixed(3));
          state.message = `正在渲染成片 ${Math.round(progress * 100)}%`;
        },
      });

      state.status = 'completed';
      state.progress = 1;
      state.message = '成片渲染完成！';
      state.outputPath = outputLocation;
      state.outputUrl = `/media/${params.projectId}/out/${encodeURIComponent(filename)}?t=${Date.now()}`;
      state.finishedAt = new Date().toISOString();
    } catch (err) {
      state.status = 'failed';
      state.message = '渲染失败';
      state.error = err instanceof Error ? err.message : String(err);
      state.finishedAt = new Date().toISOString();
    }
  })();

  return state;
}

export function startCoverRenderJob(params: {
  projectId: string;
  platform: PlatformId;
  apiOrigin: string;
}): RenderJobState {
  const jobId = `cov_${crypto.randomBytes(5).toString('hex')}`;
  const state: RenderJobState = {
    jobId,
    projectId: params.projectId,
    kind: 'cover',
    target: params.platform,
    status: 'queued',
    progress: 0.05,
    message: '正在准备封面渲染…',
    startedAt: new Date().toISOString(),
  };
  jobs.set(jobId, state);

  void (async () => {
    try {
      const projectDir = await ensureProjectDirs(params.projectId);
      const rawStoryboard = await loadStoryboard(params.projectId);
      const storyboard = hydrateStoryboardForRenderer(rawStoryboard, params.apiOrigin);

      state.status = 'bundling';
      state.progress = 0.25;
      state.message = '正在加载封面渲染器…';
      const serveUrl = await getRemotionBundle();

      const compositionMap: Record<PlatformId, string> = {
        xiaohongshu: 'CoverXiaohongshu',
        douyin: 'CoverDouyin',
        bilibili: 'CoverBilibili',
      };

      const inputProps = {
        storyboard,
        platform: params.platform,
      };

      const composition = await selectComposition({
        serveUrl,
        id: compositionMap[params.platform],
        inputProps,
      });

      const filename = `${params.projectId}-cover-${params.platform}.png`;
      const outputLocation = path.join(projectDir, 'out', filename);

      state.status = 'rendering';
      state.progress = 0.65;
      state.message = `正在导出 ${composition.width}×${composition.height} 封面 PNG…`;

      await renderStill({
        composition,
        serveUrl,
        output: outputLocation,
        imageFormat: 'png',
        inputProps,
      });

      state.status = 'completed';
      state.progress = 1;
      state.message = '封面导出完成！';
      state.outputPath = outputLocation;
      state.outputUrl = `/media/${params.projectId}/out/${encodeURIComponent(filename)}?t=${Date.now()}`;
      state.finishedAt = new Date().toISOString();
    } catch (err) {
      state.status = 'failed';
      state.message = '封面导出失败';
      state.error = err instanceof Error ? err.message : String(err);
      state.finishedAt = new Date().toISOString();
    }
  })();

  return state;
}
