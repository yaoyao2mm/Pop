import { exec } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import type {
  AspectMode,
  EnvironmentStatus,
  PlatformId,
  ProjectStoryboard,
} from '../shared/types.js';
import { checkBinary, probeMedia } from './media.js';
import {
  getJob,
  listJobs,
  startCoverRenderJob,
  startVideoRenderJob,
} from './renderer.js';
import {
  createNewProject,
  ensureProjectDirs,
  getProjectDir,
  listOutputs,
  listProjects,
  loadBrief,
  loadStoryboard,
  PROJECTS_DIR,
  saveBrief,
  saveStoryboard,
} from './store.js';
import { synthesizeShotAudio } from './tts.js';

const PORT = Number(process.env.POP_API_PORT ?? 4791);
const HOST = '127.0.0.1';
const API_ORIGIN = `http://${HOST}:${PORT}`;

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Static media serving (supports HTTP byte-range for video/audio scrubbing)
app.use(
  '/media',
  express.static(PROJECTS_DIR, {
    acceptRanges: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Access-Control-Allow-Origin', '*');
    },
  })
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 512 * 1024 * 1024 }, // 512 MB max per local screen clip
});

app.get('/api/env', async (_req, res) => {
  const [ffmpegAvailable, ffprobeAvailable] = await Promise.all([
    checkBinary('ffmpeg'),
    checkBinary('ffprobe'),
  ]);
  const payload: EnvironmentStatus = {
    ffmpegAvailable,
    ffprobeAvailable,
    ttsProvider: 'msedge-tts',
    nodeVersion: process.version,
    platform: process.platform,
    projectsDir: PROJECTS_DIR,
  };
  res.json(payload);
});

app.get('/api/projects', async (_req, res) => {
  try {
    const projects = await listProjects();
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const { name, tagline, sourceRepoPath, category } = req.body as {
      name?: string;
      tagline?: string;
      sourceRepoPath?: string;
      category?: string;
    };
    if (!name || !name.trim()) {
      res.status(400).json({ error: '项目名称不能为空' });
      return;
    }
    const storyboard = await createNewProject({
      name,
      tagline: tagline ?? '',
      sourceRepoPath,
      category,
    });
    res.status(201).json({ storyboard });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    const projectId = req.params.id;
    const [storyboard, briefMarkdown, outputs] = await Promise.all([
      loadStoryboard(projectId),
      loadBrief(projectId),
      listOutputs(projectId),
    ]);
    res.json({
      storyboard,
      briefMarkdown,
      outputs,
      jobs: listJobs(projectId),
    });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.put('/api/projects/:id/storyboard', async (req, res) => {
  try {
    const projectId = req.params.id;
    const body = req.body as ProjectStoryboard;
    const saved = await saveStoryboard(projectId, body);
    res.json({ storyboard: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.put('/api/projects/:id/brief', async (req, res) => {
  try {
    const projectId = req.params.id;
    const { briefMarkdown } = req.body as { briefMarkdown?: string };
    await saveBrief(projectId, briefMarkdown ?? '');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/projects/:id/shots/:shotId/tts', async (req, res) => {
  try {
    const { id: projectId, shotId } = req.params;
    const sb = await loadStoryboard(projectId);
    const shotIndex = sb.shots.findIndex((s) => s.id === shotId);
    if (shotIndex === -1) {
      res.status(404).json({ error: `Shot ${shotId} not found` });
      return;
    }

    const override = req.body as {
      narration?: string;
      voice?: string;
      speechRate?: number;
    };
    const shot = sb.shots[shotIndex];
    const narration = override.narration?.trim() || shot.narration;
    const voice = override.voice || sb.settings.voice;
    const speechRate = override.speechRate ?? sb.settings.speechRate;

    const audioAsset = await synthesizeShotAudio({
      projectId,
      shotId,
      text: narration,
      voice,
      speechRate,
    });

    sb.shots[shotIndex] = {
      ...shot,
      narration,
      audio: audioAsset,
    };
    sb.settings.voice = voice;
    sb.settings.speechRate = speechRate;

    const saved = await saveStoryboard(projectId, sb);
    res.json({ storyboard: saved, audio: audioAsset });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/projects/:id/tts/all', async (req, res) => {
  try {
    const projectId = req.params.id;
    const sb = await loadStoryboard(projectId);
    const override = req.body as { voice?: string; speechRate?: number };
    const voice = override.voice || sb.settings.voice;
    const speechRate = override.speechRate ?? sb.settings.speechRate;
    sb.settings.voice = voice;
    sb.settings.speechRate = speechRate;

    const errors: { shotId: string; error: string }[] = [];

    for (let i = 0; i < sb.shots.length; i += 1) {
      const shot = sb.shots[i];
      if (!shot.narration.trim()) continue;
      try {
        const audio = await synthesizeShotAudio({
          projectId,
          shotId: shot.id,
          text: shot.narration,
          voice,
          speechRate,
        });
        sb.shots[i] = { ...shot, audio };
      } catch (err) {
        errors.push({
          shotId: shot.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const saved = await saveStoryboard(projectId, sb);
    res.json({ storyboard: saved, errors });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post(
  '/api/projects/:id/shots/:shotId/clip',
  upload.single('file'),
  async (req, res) => {
    try {
      const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const shotId = Array.isArray(req.params.shotId)
        ? req.params.shotId[0]
        : req.params.shotId;
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: '未收到上传文件' });
        return;
      }

      const sb = await loadStoryboard(projectId);
      const shotIndex = sb.shots.findIndex((s) => s.id === shotId);
      if (shotIndex === -1) {
        res.status(404).json({ error: `Shot ${shotId} not found` });
        return;
      }

      const projectDir = await ensureProjectDirs(projectId);
      const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
      const safeExt = ['.mp4', '.mov', '.webm', '.mkv', '.png', '.jpg', '.jpeg', '.webp'].includes(
        ext
      )
        ? ext
        : '.mp4';
      const filename = `${shotId}${safeExt}`;
      const targetPath = path.join(projectDir, 'assets', 'clips', filename);
      await fs.writeFile(targetPath, file.buffer);

      const probe = await probeMedia(targetPath);
      const clipAsset = {
        filename,
        url: `/media/${projectId}/assets/clips/${encodeURIComponent(filename)}?t=${Date.now()}`,
        durationSec: probe.durationSec,
        width: probe.width,
        height: probe.height,
        uploadedAt: new Date().toISOString(),
      };

      sb.shots[shotIndex] = {
        ...sb.shots[shotIndex],
        clip: clipAsset,
      };
      const saved = await saveStoryboard(projectId, sb);
      res.json({ storyboard: saved, clip: clipAsset });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  }
);

app.delete('/api/projects/:id/shots/:shotId/clip', async (req, res) => {
  try {
    const { id: projectId, shotId } = req.params;
    const sb = await loadStoryboard(projectId);
    const shotIndex = sb.shots.findIndex((s) => s.id === shotId);
    if (shotIndex === -1) {
      res.status(404).json({ error: `Shot ${shotId} not found` });
      return;
    }

    const existing = sb.shots[shotIndex].clip;
    if (existing) {
      const targetPath = path.join(getProjectDir(projectId), 'assets', 'clips', existing.filename);
      await fs.rm(targetPath, { force: true });
    }
    sb.shots[shotIndex] = { ...sb.shots[shotIndex], clip: null };
    const saved = await saveStoryboard(projectId, sb);
    res.json({ storyboard: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/projects/:id/bgm', upload.single('file'), async (req, res) => {
  try {
    const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: '未收到 BGM 音频文件' });
      return;
    }
    const sb = await loadStoryboard(projectId);
    const projectDir = await ensureProjectDirs(projectId);
    const ext = path.extname(file.originalname).toLowerCase() || '.mp3';
    const filename = `bgm${ext}`;
    await fs.writeFile(path.join(projectDir, 'assets', 'audio', filename), file.buffer);
    sb.settings.bgmFilename = filename;
    const saved = await saveStoryboard(projectId, sb);
    res.json({ storyboard: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.delete('/api/projects/:id/bgm', async (req, res) => {
  try {
    const projectId = req.params.id;
    const sb = await loadStoryboard(projectId);
    if (sb.settings.bgmFilename) {
      const target = path.join(
        getProjectDir(projectId),
        'assets',
        'audio',
        sb.settings.bgmFilename
      );
      await fs.rm(target, { force: true });
    }
    sb.settings.bgmFilename = null;
    const saved = await saveStoryboard(projectId, sb);
    res.json({ storyboard: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/projects/:id/render/video', async (req, res) => {
  try {
    const projectId = req.params.id;
    const { aspect } = req.body as { aspect?: AspectMode };
    const safeAspect: AspectMode = aspect === 'landscape' ? 'landscape' : 'portrait';
    const job = startVideoRenderJob({
      projectId,
      aspect: safeAspect,
      apiOrigin: API_ORIGIN,
    });
    res.status(202).json({ job });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post('/api/projects/:id/render/cover', async (req, res) => {
  try {
    const projectId = req.params.id;
    const { platform } = req.body as { platform?: PlatformId };
    const safePlatform: PlatformId =
      platform === 'douyin' || platform === 'bilibili' ? platform : 'xiaohongshu';
    const job = startCoverRenderJob({
      projectId,
      platform: safePlatform,
      apiOrigin: API_ORIGIN,
    });
    res.status(202).json({ job });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.get('/api/jobs/:jobId', (req, res) => {
  const job = getJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }
  res.json({ job });
});

app.post('/api/projects/:id/open-folder', async (req, res) => {
  try {
    const projectId = req.params.id;
    const { sub } = req.body as { sub?: 'out' | 'clips' | 'root' };
    const dir = await ensureProjectDirs(projectId);
    const target =
      sub === 'clips'
        ? path.join(dir, 'assets', 'clips')
        : sub === 'root'
          ? dir
          : path.join(dir, 'out');

    const cmd =
      process.platform === 'win32'
        ? `explorer "${target}"`
        : process.platform === 'darwin'
          ? `open "${target}"`
          : `xdg-open "${target}"`;

    exec(cmd);
    res.json({ ok: true, path: target });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`[Pop Studio API] running at ${API_ORIGIN}`);
  console.log(`[Pop Studio API] projects dir: ${PROJECTS_DIR}`);
});
