export interface VoicePreset {
  id: string;
  name: string;
  gender: 'male' | 'female';
  tone: string;
  recommendedFor: string;
}

export const FREE_CHINESE_VOICES: VoicePreset[] = [
  {
    id: 'zh-CN-YunxiNeural',
    name: '云希 · 青年科技解说',
    gender: 'male',
    tone: '清爽干脆、节奏感强',
    recommendedFor: '抖音 / 小红书 / 独立开发者演示首选',
  },
  {
    id: 'zh-CN-YunjianNeural',
    name: '云健 · 沉稳硬核评测',
    gender: 'male',
    tone: '磁性有力、专业可信',
    recommendedFor: 'B站硬核架构与技术解析',
  },
  {
    id: 'zh-CN-YunyangNeural',
    name: '云扬 · 资讯发布会感',
    gender: 'male',
    tone: '标准大气、吐字清晰',
    recommendedFor: '正式产品发布 / 科技快讯',
  },
  {
    id: 'zh-CN-XiaoxiaoNeural',
    name: '晓晓 · 温暖自然种草',
    gender: 'female',
    tone: '亲和流畅、表现力丰富',
    recommendedFor: '小红书效率神器 / 轻度种草',
  },
  {
    id: 'zh-CN-XiaoyiNeural',
    name: '晓伊 · 灵动轻快分享',
    gender: 'female',
    tone: '活泼明快、年轻化',
    recommendedFor: '快节奏短视频 / 创意工具',
  },
];

export function formatEdgeRate(rate: number): string {
  const pct = Math.round((rate - 1) * 100);
  if (pct >= 0) {
    return `+${pct}%`;
  }
  return `${pct}%`;
}

export function getShotDurationSec(
  shot: { audio: { durationSec: number } | null; estimatedDurationSec: number },
  pauseSec: number
): number {
  const base = shot.audio?.durationSec && shot.audio.durationSec > 0.3
    ? shot.audio.durationSec
    : shot.estimatedDurationSec;
  return Number((base + pauseSec).toFixed(2));
}
