import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  OutputArtifact,
  ProjectStoryboard,
  ProjectSummary,
} from '../shared/types.js';
import { getShotDurationSec } from '../shared/voices.js';

export const ROOT_DIR = process.cwd();
export const PROJECTS_DIR = path.join(ROOT_DIR, 'projects');

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getProjectDir(projectId: string): string {
  const safe = sanitizeId(projectId);
  if (!safe || safe !== projectId) {
    throw new Error(`Invalid project id: ${projectId}`);
  }
  return path.join(PROJECTS_DIR, safe);
}

export async function ensureProjectDirs(projectId: string): Promise<string> {
  const dir = getProjectDir(projectId);
  await fs.mkdir(path.join(dir, 'assets', 'clips'), { recursive: true });
  await fs.mkdir(path.join(dir, 'assets', 'audio'), { recursive: true });
  await fs.mkdir(path.join(dir, 'out'), { recursive: true });
  return dir;
}

export function computeProjectSummary(sb: ProjectStoryboard): ProjectSummary {
  const pause = sb.settings.pauseBetweenShotsSec ?? 0.18;
  const clipsRequired = sb.shots.filter((s) => s.captureGuide.required).length;
  const clipsReady = sb.shots.filter((s) => s.captureGuide.required && Boolean(s.clip)).length;
  const audioReady = sb.shots.filter((s) => Boolean(s.audio)).length;

  const portraitDurationSec = Number(
    sb.shots
      .filter((s) => s.includeIn.includes('portrait'))
      .reduce((acc, s) => acc + getShotDurationSec(s, pause), 0)
      .toFixed(1)
  );
  const landscapeDurationSec = Number(
    sb.shots
      .filter((s) => s.includeIn.includes('landscape'))
      .reduce((acc, s) => acc + getShotDurationSec(s, pause), 0)
      .toFixed(1)
  );

  let derivedStatus = sb.status;
  if (clipsRequired > 0 && clipsReady === clipsRequired && audioReady === sb.shots.length) {
    derivedStatus = 'ready';
  } else if (clipsReady > 0 || audioReady > 0) {
    derivedStatus = 'reviewing';
  }

  return {
    id: sb.id,
    name: sb.name,
    tagline: sb.tagline,
    category: sb.category,
    status: derivedStatus,
    updatedAt: sb.updatedAt,
    totalShots: sb.shots.length,
    clipsRequired,
    clipsReady,
    audioReady,
    portraitDurationSec,
    landscapeDurationSec,
  };
}

export async function listProjects(): Promise<ProjectSummary[]> {
  await fs.mkdir(PROJECTS_DIR, { recursive: true });
  const entries = await fs.readdir(PROJECTS_DIR, { withFileTypes: true });
  const summaries: ProjectSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const sbPath = path.join(PROJECTS_DIR, entry.name, 'storyboard.json');
    try {
      const raw = await fs.readFile(sbPath, 'utf-8');
      const sb = JSON.parse(raw) as ProjectStoryboard;
      summaries.push(computeProjectSummary(sb));
    } catch {
      // Skip incomplete directories
    }
  }

  summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return summaries;
}

export async function loadStoryboard(projectId: string): Promise<ProjectStoryboard> {
  const dir = getProjectDir(projectId);
  const raw = await fs.readFile(path.join(dir, 'storyboard.json'), 'utf-8');
  return JSON.parse(raw) as ProjectStoryboard;
}

export async function saveStoryboard(
  projectId: string,
  storyboard: ProjectStoryboard
): Promise<ProjectStoryboard> {
  const dir = await ensureProjectDirs(projectId);
  const next: ProjectStoryboard = {
    ...storyboard,
    id: projectId,
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(
    path.join(dir, 'storyboard.json'),
    JSON.stringify(next, null, 2),
    'utf-8'
  );
  return next;
}

export async function loadBrief(projectId: string): Promise<string> {
  const dir = getProjectDir(projectId);
  try {
    return await fs.readFile(path.join(dir, 'brief.md'), 'utf-8');
  } catch {
    return '';
  }
}

export async function saveBrief(projectId: string, markdown: string): Promise<void> {
  const dir = await ensureProjectDirs(projectId);
  await fs.writeFile(path.join(dir, 'brief.md'), markdown, 'utf-8');
}

export async function listOutputs(projectId: string): Promise<OutputArtifact[]> {
  const outDir = path.join(getProjectDir(projectId), 'out');
  try {
    const names = await fs.readdir(outDir);
    const items: OutputArtifact[] = [];
    for (const name of names) {
      if (!name.endsWith('.mp4') && !name.endsWith('.png')) continue;
      const stat = await fs.stat(path.join(outDir, name));
      items.push({
        filename: name,
        url: `/media/${projectId}/out/${encodeURIComponent(name)}?t=${Math.floor(stat.mtimeMs)}`,
        sizeBytes: stat.size,
        kind: name.endsWith('.mp4') ? 'video' : 'cover',
        updatedAt: stat.mtime.toISOString(),
      });
    }
    items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return items;
  } catch {
    return [];
  }
}

export async function createNewProject(input: {
  name: string;
  tagline: string;
  sourceRepoPath?: string;
  category?: string;
}): Promise<ProjectStoryboard> {
  const baseId = sanitizeId(input.name) || `project-${Date.now()}`;
  let id = baseId;
  let counter = 2;
  while (true) {
    try {
      await fs.access(path.join(PROJECTS_DIR, id));
      id = `${baseId}-${counter++}`;
    } catch {
      break;
    }
  }

  await ensureProjectDirs(id);
  const now = new Date().toISOString();
  const sb: ProjectStoryboard = {
    schemaVersion: '1.0',
    id,
    name: input.name.trim(),
    tagline: input.tagline.trim() || '本地项目演示短视频',
    sourceRepoPath: input.sourceRepoPath?.trim() || undefined,
    category: input.category?.trim() || 'Software Demo',
    status: 'scripting',
    updatedAt: now,
    brief: {
      targetAudience: '开发者、效率工具爱好者与技术社区用户',
      corePain: '待由 AI 导演读取项目源码后补充核心痛点',
      unfairAdvantage: '待提炼最直观的差异化视觉爽点',
      hookStrategy: '前 3 秒直接展示最惊艳的成品运行画面，抛中痛点。',
      callToAction: '点个关注，评论区告诉我你的想法。',
    },
    settings: {
      voice: 'zh-CN-YunxiNeural',
      speechRate: 1.08,
      accentColor: '#FF5A36',
      subtitleSize: 50,
      showSafeZone: true,
      bgmVolume: 0.14,
      bgmFilename: null,
      fps: 30,
      pauseBetweenShotsSec: 0.18,
    },
    shots: [
      {
        id: 'S01',
        act: 'hook',
        title: '黄金 3 秒 · 成品结果前置',
        visualType: 'screen_clip',
        includeIn: ['portrait', 'landscape'],
        narration: `花三秒钟，看看我用业余时间给自己做的 ${input.name.trim()}，直接把这件事的效率拉满。`,
        headline: input.tagline.trim() || input.name.trim(),
        subline: 'HOOK · 0-5s',
        highlightKeywords: [input.name.trim(), '效率拉满'],
        estimatedDurationSec: 5.8,
        captureGuide: {
          required: true,
          action: `用 OpenScreen 录一段 5~6 秒 ${input.name.trim()} 最惊艳的核心操作瞬间。`,
          tip: '不要放 Logo 片头，第一帧直接进入最抓眼的运行界面。',
          targetDurationSec: 6,
          toolHint: 'OpenScreen · 60fps',
        },
        clip: null,
        audio: null,
        motion: {
          zoomFrom: 1.0,
          zoomTo: 1.08,
          focusX: 50,
          focusY: 50,
          transition: 'cut',
        },
      },
      {
        id: 'S02',
        act: 'cta',
        title: '收尾引导 · CTA',
        visualType: 'cta_card',
        includeIn: ['portrait', 'landscape'],
        narration: `喜欢 ${input.name.trim()} 的朋友记得点个关注，评论区聊聊你还想看到什么功能！`,
        headline: input.name.trim(),
        subline: 'OUTRO · CTA',
        highlightKeywords: [input.name.trim(), '点个关注'],
        estimatedDurationSec: 5.5,
        captureGuide: {
          required: false,
          action: '纯代码收尾动效卡（无需录屏）',
          tip: '可在预览面板微调配色和文案。',
          targetDurationSec: 6,
        },
        clip: null,
        audio: null,
        motion: {
          zoomFrom: 1.0,
          zoomTo: 1.0,
          focusX: 50,
          focusY: 50,
          transition: 'fade',
          ctaSubtext: input.tagline.trim() || '本地优先 · 独立开发作品',
          ctaBadges: ['独立开发', '评论区交流'],
        },
      },
    ],
    publish: {
      xiaohongshu: {
        platform: 'xiaohongshu',
        label: '小红书',
        aspect: 'portrait',
        coverAspect: '3:4',
        titleOptions: [
          {
            title: `自己搓了个 ${input.name.trim()}，直接把日常效率拉满✨`,
            formula: '独立开发成果 + 痛点爽感',
            score: 90,
          },
        ],
        selectedTitleIndex: 0,
        description: `${input.tagline.trim()}\n\n评论区告诉我你的使用场景 👇`,
        tags: ['独立开发', '效率神器', 'AI工具'],
        coverBadge: '独立开发作品',
        coverHeadline: input.name.trim(),
        coverSubline: input.tagline.trim() || '实战演示',
        pinnedComment: '有兴趣体验或看源码思路的朋友，评论区扣 1 交流！',
      },
      douyin: {
        platform: 'douyin',
        label: '抖音',
        aspect: 'portrait',
        coverAspect: '9:16',
        titleOptions: [
          {
            title: `看看我给自己做的 ${input.name.trim()}，真的太顺手了！`,
            formula: '直给成果 + 情绪感叹',
            score: 88,
          },
        ],
        selectedTitleIndex: 0,
        description: `${input.tagline.trim()}，觉得好用点个赞支持一下！`,
        tags: ['独立开发', '软件推荐', '程序员'],
        coverBadge: '自研小工具',
        coverHeadline: input.name.trim(),
        coverSubline: input.tagline.trim() || '真实运行演示',
        pinnedComment: '欢迎在评论区提需求！',
      },
      bilibili: {
        platform: 'bilibili',
        label: 'B站',
        aspect: 'landscape',
        coverAspect: '16:9',
        titleOptions: [
          {
            title: `【独立开发】我给自己做了个 ${input.name.trim()}：${input.tagline.trim()}`,
            formula: '硬核自研 + 直白价值',
            score: 91,
          },
        ],
        selectedTitleIndex: 0,
        description: `本期分享我最近做的本地项目 ${input.name.trim()}。\n\n求一个一键三连！`,
        tags: ['独立开发', '开源项目', '程序员'],
        coverBadge: 'PROJECT DEMO',
        coverHeadline: input.name.trim(),
        coverSubline: input.tagline.trim() || '完整演示',
        pinnedComment: '欢迎在评论区聊聊你平时最想自动化的工作流！',
      },
    },
  };

  await saveBrief(
    id,
    `# ${sb.name} — 导演项目简报\n\n- 定位：${sb.tagline}\n${sb.sourceRepoPath ? `- 源码路径：\`${sb.sourceRepoPath}\`\n` : ''}`
  );
  return saveStoryboard(id, sb);
}
