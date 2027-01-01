import type {
  AspectMode,
  EnvironmentStatus,
  OutputArtifact,
  PlatformId,
  ProjectStoryboard,
  ProjectSummary,
  RenderJobState,
  ShotAudioAsset,
  ShotClipAsset,
} from '../../shared/types';

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // fallback
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const api = {
  getEnv: () => request<EnvironmentStatus>('/api/env'),

  listProjects: () => request<{ projects: ProjectSummary[] }>('/api/projects'),

  createProject: (body: {
    name: string;
    tagline: string;
    sourceRepoPath?: string;
    category?: string;
  }) =>
    request<{ storyboard: ProjectStoryboard }>('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  getProject: (id: string) =>
    request<{
      storyboard: ProjectStoryboard;
      briefMarkdown: string;
      outputs: OutputArtifact[];
      jobs: RenderJobState[];
    }>(`/api/projects/${encodeURIComponent(id)}`),

  saveStoryboard: (id: string, storyboard: ProjectStoryboard) =>
    request<{ storyboard: ProjectStoryboard }>(
      `/api/projects/${encodeURIComponent(id)}/storyboard`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(storyboard),
      }
    ),

  synthesizeShotTts: (
    projectId: string,
    shotId: string,
    body?: { narration?: string; voice?: string; speechRate?: number }
  ) =>
    request<{ storyboard: ProjectStoryboard; audio: ShotAudioAsset }>(
      `/api/projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(shotId)}/tts`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      }
    ),

  synthesizeAllTts: (
    projectId: string,
    body?: { voice?: string; speechRate?: number }
  ) =>
    request<{
      storyboard: ProjectStoryboard;
      errors: { shotId: string; error: string }[];
    }>(`/api/projects/${encodeURIComponent(projectId)}/tts/all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    }),

  uploadShotClip: (projectId: string, shotId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ storyboard: ProjectStoryboard; clip: ShotClipAsset }>(
      `/api/projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(shotId)}/clip`,
      {
        method: 'POST',
        body: form,
      }
    );
  },

  deleteShotClip: (projectId: string, shotId: string) =>
    request<{ storyboard: ProjectStoryboard }>(
      `/api/projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(shotId)}/clip`,
      { method: 'DELETE' }
    ),

  uploadBgm: (projectId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ storyboard: ProjectStoryboard }>(
      `/api/projects/${encodeURIComponent(projectId)}/bgm`,
      { method: 'POST', body: form }
    );
  },

  deleteBgm: (projectId: string) =>
    request<{ storyboard: ProjectStoryboard }>(
      `/api/projects/${encodeURIComponent(projectId)}/bgm`,
      { method: 'DELETE' }
    ),

  startVideoRender: (projectId: string, aspect: AspectMode) =>
    request<{ job: RenderJobState }>(
      `/api/projects/${encodeURIComponent(projectId)}/render/video`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aspect }),
      }
    ),

  startCoverRender: (projectId: string, platform: PlatformId) =>
    request<{ job: RenderJobState }>(
      `/api/projects/${encodeURIComponent(projectId)}/render/cover`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform }),
      }
    ),

  getJob: (jobId: string) =>
    request<{ job: RenderJobState }>(`/api/jobs/${encodeURIComponent(jobId)}`),

  openFolder: (projectId: string, sub: 'out' | 'clips' | 'root' = 'out') =>
    request<{ ok: boolean; path: string }>(
      `/api/projects/${encodeURIComponent(projectId)}/open-folder`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sub }),
      }
    ),
};
