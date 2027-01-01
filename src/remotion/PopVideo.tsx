import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  Video,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { AspectMode, ProjectStoryboard, Shot } from '../../shared/types';
import {
  buildTimeline,
  groupSubtitleLines,
  isImageFilename,
  type ScheduledShot,
} from './timeline';

export type PopVideoProps = {
  storyboard: ProjectStoryboard;
  aspect: AspectMode;
  apiOrigin?: string;
  forExport?: boolean;
};

const FONT_SANS =
  '"Inter", "PingFang SC", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cascadia Mono", ui-monospace, monospace';

const ACT_LABELS: Record<Shot['act'], string> = {
  hook: 'HOOK',
  contrast: 'CONTRAST',
  showcase: 'SHOWCASE',
  proof: 'DEEP DIVE',
  cta: 'OUTRO',
};

function resolveAssetUrl(url: string, apiOrigin?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (apiOrigin) {
    return `${apiOrigin}${url.startsWith('/') ? '' : '/'}${url}`;
  }
  return url;
}

const DirectorSlate: React.FC<{
  shot: Shot;
  accent: string;
  isPortrait: boolean;
}> = ({ shot, accent, isPortrait }) => {
  const frame = useCurrentFrame();
  const scanY = (frame * 3.5) % 100;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background:
          'linear-gradient(155deg, rgba(22,25,33,0.96) 0%, rgba(12,14,19,0.98) 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isPortrait ? 44 : 52,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle animated scan beam */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${scanY}%`,
          height: 2,
          background: `linear-gradient(90deg, transparent 0%, ${accent}66 50%, transparent 100%)`,
        }}
      />

      {/* Window top chrome */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          paddingBottom: 22,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 12, height: 12, borderRadius: 99, background: '#FF5F56' }} />
          <div style={{ width: 12, height: 12, borderRadius: 99, background: '#FFBD2E' }} />
          <div style={{ width: 12, height: 12, borderRadius: 99, background: '#27C93F' }} />
          <span
            style={{
              marginLeft: 14,
              fontFamily: FONT_MONO,
              fontSize: isPortrait ? 20 : 18,
              color: 'rgba(255,255,255,0.48)',
              letterSpacing: '0.06em',
            }}
          >
            DIRECTOR SLATE // {shot.id}
          </span>
        </div>

        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: isPortrait ? 18 : 16,
            color: accent,
            background: `${accent}18`,
            border: `1px solid ${accent}55`,
            borderRadius: 999,
            padding: '6px 16px',
            fontWeight: 600,
          }}
        >
          待拖入实机录屏
        </div>
      </div>

      {/* Center capture prompt */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, margin: 'auto 0' }}>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: isPortrait ? 20 : 18,
            color: accent,
            letterSpacing: '0.12em',
            fontWeight: 600,
          }}
        >
          {ACT_LABELS[shot.act]} · TARGET {shot.captureGuide.targetDurationSec}S
        </div>
        <div
          style={{
            fontSize: isPortrait ? 38 : 34,
            fontWeight: 700,
            color: '#F8FAFC',
            lineHeight: 1.3,
            letterSpacing: '-0.02em',
          }}
        >
          {shot.title}
        </div>
        <div
          style={{
            fontSize: isPortrait ? 24 : 21,
            color: 'rgba(241,245,249,0.74)',
            lineHeight: 1.65,
            background: 'rgba(255,255,255,0.035)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16,
            padding: isPortrait ? '24px 28px' : '20px 26px',
          }}
        >
          {shot.captureGuide.action}
        </div>
      </div>

      {/* Footer tool hint */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: FONT_MONO,
          fontSize: isPortrait ? 18 : 16,
          color: 'rgba(255,255,255,0.45)',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          paddingTop: 18,
        }}
      >
        <span>{shot.captureGuide.toolHint || 'OpenScreen / OBS · 60fps'}</span>
        <span>DROP CLIP IN STORYBOARD</span>
      </div>
    </div>
  );
};

const SplitCompareCard: React.FC<{
  shot: Shot;
  accent: string;
  isPortrait: boolean;
}> = ({ shot, accent, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftEnter = spring({ frame, fps, config: { damping: 18, stiffness: 130 } });
  const rightEnter = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  const beforeBullets = shot.motion.beforeBullets ?? [];
  const afterBullets = shot.motion.afterBullets ?? [];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        gap: isPortrait ? 26 : 32,
        alignItems: 'stretch',
        justifyContent: 'center',
      }}
    >
      {/* BEFORE */}
      <div
        style={{
          flex: 1,
          background: 'rgba(24, 17, 22, 0.88)',
          border: '1px solid rgba(244, 63, 94, 0.28)',
          borderRadius: 24,
          padding: isPortrait ? '34px 36px' : '40px 42px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 22,
          transform: `translateY(${interpolate(leftEnter, [0, 1], [36, 0])}px)`,
          opacity: leftEnter,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 18,
              fontWeight: 600,
              color: '#FB7185',
              background: 'rgba(244,63,94,0.14)',
              border: '1px solid rgba(244,63,94,0.3)',
              borderRadius: 8,
              padding: '5px 12px',
            }}
          >
            BEFORE
          </span>
          <span style={{ fontSize: isPortrait ? 30 : 28, fontWeight: 700, color: '#FECDD3' }}>
            {shot.motion.beforeTitle || '传统方式'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {beforeBullets.map((b, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 14,
                fontSize: isPortrait ? 25 : 23,
                lineHeight: 1.5,
                color: 'rgba(255,255,255,0.78)',
              }}
            >
              <span style={{ color: '#F43F5E', fontWeight: 700, fontFamily: FONT_MONO }}>✕</span>
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>

      {/* AFTER */}
      <div
        style={{
          flex: 1,
          background:
            'linear-gradient(155deg, rgba(16, 26, 28, 0.94) 0%, rgba(12, 16, 22, 0.96) 100%)',
          border: `1px solid ${accent}55`,
          boxShadow: `0 24px 64px ${accent}18`,
          borderRadius: 24,
          padding: isPortrait ? '34px 36px' : '40px 42px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 22,
          transform: `translateY(${interpolate(rightEnter, [0, 1], [36, 0])}px)`,
          opacity: rightEnter,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 18,
              fontWeight: 600,
              color: '#34D399',
              background: 'rgba(16,185,129,0.16)',
              border: '1px solid rgba(16,185,129,0.34)',
              borderRadius: 8,
              padding: '5px 12px',
            }}
          >
            AFTER
          </span>
          <span style={{ fontSize: isPortrait ? 30 : 28, fontWeight: 700, color: '#F8FAFC' }}>
            {shot.motion.afterTitle || '现在的方式'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {afterBullets.map((b, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 14,
                fontSize: isPortrait ? 25 : 23,
                lineHeight: 1.5,
                color: '#F1F5F9',
              }}
            >
              <span style={{ color: '#34D399', fontWeight: 700, fontFamily: FONT_MONO }}>✓</span>
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const FeatureGridCard: React.FC<{
  shot: Shot;
  accent: string;
  isPortrait: boolean;
}> = ({ shot, accent, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cards = shot.motion.featureCards ?? [];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        gridTemplateColumns: isPortrait ? '1fr' : '1fr 1fr',
        gap: isPortrait ? 20 : 28,
        alignContent: 'center',
      }}
    >
      {cards.map((card, idx) => {
        const enter = spring({
          frame: Math.max(0, frame - idx * 5),
          fps,
          config: { damping: 18, stiffness: 140 },
        });
        return (
          <div
            key={idx}
            style={{
              background:
                'linear-gradient(150deg, rgba(23,26,34,0.92) 0%, rgba(14,16,22,0.96) 100%)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 22,
              padding: isPortrait ? '28px 32px' : '34px 36px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
              opacity: enter,
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 17,
                color: accent,
                letterSpacing: '0.1em',
                fontWeight: 600,
              }}
            >
              {card.label}
            </div>
            <div
              style={{
                fontSize: isPortrait ? 38 : 42,
                fontWeight: 700,
                color: '#F8FAFC',
                letterSpacing: '-0.02em',
              }}
            >
              {card.value}
            </div>
            <div
              style={{
                fontSize: isPortrait ? 22 : 21,
                color: 'rgba(226,232,240,0.72)',
                lineHeight: 1.5,
              }}
            >
              {card.detail}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const CtaEndCard: React.FC<{
  shot: Shot;
  projectName: string;
  accent: string;
  isPortrait: boolean;
}> = ({ shot, projectName, accent, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const badges = shot.motion.ctaBadges ?? [];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 28,
        background:
          'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.06) 0%, rgba(12,14,19,0.96) 68%)',
        border: '1px solid rgba(255,255,255,0.12)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: isPortrait ? 52 : 72,
        gap: 28,
        transform: `scale(${interpolate(pop, [0, 1], [0.94, 1])})`,
        opacity: pop,
      }}
    >
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 20,
          background: '#0C0D10',
          border: `1.5px solid ${accent}88`,
          boxShadow: `0 0 44px ${accent}44`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 34,
          fontWeight: 800,
          color: '#F8FAFC',
          letterSpacing: '-0.04em',
        }}
      >
        {projectName.slice(0, 1).toUpperCase()}
      </div>

      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 18,
          letterSpacing: '0.16em',
          color: accent,
          fontWeight: 600,
        }}
      >
        {shot.subline || projectName.toUpperCase()}
      </div>

      <div
        style={{
          fontSize: isPortrait ? 54 : 58,
          fontWeight: 800,
          color: '#F8FAFC',
          lineHeight: 1.2,
          letterSpacing: '-0.03em',
          maxWidth: isPortrait ? 820 : 1120,
        }}
      >
        {shot.headline}
      </div>

      {shot.motion.ctaSubtext && (
        <div
          style={{
            fontSize: isPortrait ? 26 : 24,
            color: 'rgba(226,232,240,0.72)',
            maxWidth: 820,
            lineHeight: 1.5,
          }}
        >
          {shot.motion.ctaSubtext}
        </div>
      )}

      {badges.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 14,
            marginTop: 8,
          }}
        >
          {badges.map((badge, i) => (
            <div
              key={i}
              style={{
                fontSize: 20,
                fontWeight: 500,
                color: '#F8FAFC',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: 999,
                padding: '10px 22px',
              }}
            >
              {badge}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const SubtitleOverlay: React.FC<{
  shot: Shot;
  shotDurationSec: number;
  accent: string;
  subtitleSize: number;
  isPortrait: boolean;
}> = ({ shot, shotDurationSec, accent, subtitleSize, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localSec = frame / fps;

  const lines = groupSubtitleLines(shot, shotDurationSec, isPortrait ? 14 : 22);
  if (lines.length === 0) return null;

  const activeLine =
    localSec <= lines[0].startSec
      ? lines[0]
      : lines.find((line) => localSec >= line.startSec - 0.06 && localSec <= line.endSec + 0.2) ??
        [...lines].reverse().find((line) => localSec >= line.startSec) ??
        lines[0];

  if (!activeLine) return null;

  const keywords = (shot.highlightKeywords ?? []).map((k) => k.toLowerCase());

  return (
    <div
      style={{
        position: 'absolute',
        left: isPortrait ? 56 : 140,
        right: isPortrait ? 56 : 140,
        bottom: isPortrait ? 400 : 62,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: 'rgba(8, 10, 14, 0.82)',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 14px 40px rgba(0,0,0,0.5)',
          borderRadius: 18,
          padding: isPortrait ? '18px 30px' : '14px 28px',
          maxWidth: '100%',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontSize: isPortrait ? subtitleSize : Math.round(subtitleSize * 0.82),
            fontWeight: 700,
            lineHeight: 1.38,
            letterSpacing: '-0.01em',
            color: '#F8FAFC',
          }}
        >
          {activeLine.words.map((w, idx) => {
            const isSpoken = localSec >= w.startSec - 0.03;
            const isCurrent = localSec >= w.startSec - 0.03 && localSec <= w.endSec + 0.06;
            const isKeyword = keywords.some(
              (kw) => kw.length > 0 && w.text.toLowerCase().includes(kw)
            );
            return (
              <span
                key={idx}
                style={{
                  color: isCurrent
                    ? accent
                    : isKeyword
                      ? '#FDE047'
                      : isSpoken
                        ? '#F8FAFC'
                        : 'rgba(248,250,252,0.52)',
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const ShotScene: React.FC<{
  scheduled: ScheduledShot;
  totalShots: number;
  storyboard: ProjectStoryboard;
  aspect: AspectMode;
  apiOrigin?: string;
  forExport?: boolean;
}> = ({ scheduled, totalShots, storyboard, aspect, apiOrigin, forExport }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { shot, durationInFrames, durationSec, index } = scheduled;
  const isPortrait = aspect === 'portrait';
  const accent = storyboard.settings.accentColor || '#FF5A36';

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 150 },
  });

  const fadeIn =
    shot.motion.transition === 'fade'
      ? interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' })
      : 1;

  const slideOffset =
    shot.motion.transition === 'slide'
      ? interpolate(enterProgress, [0, 1], [44, 0])
      : 0;

  const cameraScale = interpolate(
    frame,
    [0, durationInFrames],
    [shot.motion.zoomFrom || 1, shot.motion.zoomTo || 1.06],
    { extrapolateRight: 'clamp' }
  );

  const clipUrl = shot.clip ? resolveAssetUrl(shot.clip.url, apiOrigin) : '';
  const audioUrl = shot.audio ? resolveAssetUrl(shot.audio.url, apiOrigin) : '';
  const clipIsImage = shot.clip ? isImageFilename(shot.clip.filename) : false;

  const showTopHeader = shot.visualType !== 'cta_card';

  return (
    <AbsoluteFill
      style={{
        opacity: fadeIn,
        fontFamily: FONT_SANS,
        padding: isPortrait ? '110px 52px 490px 52px' : '54px 86px 158px 86px',
        display: 'flex',
        flexDirection: 'column',
        gap: isPortrait ? 32 : 24,
      }}
    >
      {/* Top Editorial Header */}
      {showTopHeader && (
        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: isPortrait ? 'flex-start' : 'center',
            justifyContent: 'space-between',
            gap: isPortrait ? 14 : 24,
            transform: `translateY(${interpolate(enterProgress, [0, 1], [-12, 0])}px)`,
            opacity: interpolate(enterProgress, [0, 1], [0.92, 1]),
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 99,
                  background: accent,
                  boxShadow: `0 0 14px ${accent}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: isPortrait ? 20 : 17,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  color: accent,
                }}
              >
                {shot.subline || `${ACT_LABELS[shot.act]} · ${shot.id}`}
              </span>
            </div>

            <div
              style={{
                fontSize: isPortrait ? 52 : 40,
                fontWeight: 800,
                color: '#F8FAFC',
                lineHeight: 1.16,
                letterSpacing: '-0.025em',
              }}
            >
              {shot.headline}
            </div>
          </div>

          {!isPortrait && (
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 16,
                color: 'rgba(255,255,255,0.48)',
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(255,255,255,0.03)',
                borderRadius: 999,
                padding: '8px 18px',
                whiteSpace: 'nowrap',
              }}
            >
              {storyboard.name.toUpperCase()} · {String(index + 1).padStart(2, '0')}/
              {String(totalShots).padStart(2, '0')}
            </div>
          )}
        </div>
      )}

      {/* Main Visual Frame */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          transform: `translateY(${slideOffset}px)`,
        }}
      >
        {shot.visualType === 'split_compare' ? (
          <SplitCompareCard shot={shot} accent={accent} isPortrait={isPortrait} />
        ) : shot.visualType === 'feature_grid' ? (
          <FeatureGridCard shot={shot} accent={accent} isPortrait={isPortrait} />
        ) : shot.visualType === 'cta_card' ? (
          <CtaEndCard
            shot={shot}
            projectName={storyboard.name}
            accent={accent}
            isPortrait={isPortrait}
          />
        ) : (
          /* Screen Clip Bezel */
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: isPortrait ? 28 : 22,
              overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.14)',
              boxShadow:
                '0 32px 84px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.14)',
              background: '#0D0F14',
              position: 'relative',
            }}
          >
            {clipUrl ? (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  transform: `scale(${cameraScale})`,
                  transformOrigin: `${shot.motion.focusX ?? 50}% ${shot.motion.focusY ?? 50}%`,
                }}
              >
                {clipIsImage ? (
                  <Img
                    src={clipUrl}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : forExport ? (
                  <OffthreadVideo
                    src={clipUrl}
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <Video
                    src={clipUrl}
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                )}
              </div>
            ) : (
              <DirectorSlate shot={shot} accent={accent} isPortrait={isPortrait} />
            )}
          </div>
        )}
      </div>

      {/* Synchronized Word-Highlighted Subtitles */}
      <SubtitleOverlay
        shot={shot}
        shotDurationSec={durationSec}
        accent={accent}
        subtitleSize={storyboard.settings.subtitleSize || 50}
        isPortrait={isPortrait}
      />

      {/* Voiceover Track */}
      {audioUrl && <Audio src={audioUrl} volume={1} />}
    </AbsoluteFill>
  );
};

export const PopVideo: React.FC<PopVideoProps> = ({
  storyboard,
  aspect,
  apiOrigin,
  forExport = false,
}) => {
  const frame = useCurrentFrame();
  const plan = buildTimeline(storyboard, aspect);
  const isPortrait = aspect === 'portrait';
  const accent = storyboard.settings.accentColor || '#FF5A36';
  const bgmUrl = storyboard.settings.bgmFilename
    ? resolveAssetUrl(
        `/media/${storyboard.id}/assets/audio/${encodeURIComponent(storyboard.settings.bgmFilename)}`,
        apiOrigin
      )
    : '';

  const globalProgress = Math.min(1, frame / Math.max(1, plan.totalFrames));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#07080B',
        fontFamily: FONT_SANS,
        overflow: 'hidden',
      }}
    >
      {/* Subtle calibrated studio radial glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 75% 15%, ${accent}22 0%, transparent 48%), radial-gradient(circle at 20% 85%, rgba(56,189,248,0.12) 0%, transparent 46%)`,
        }}
      />

      {/* Architectural precision dot-grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          opacity: 0.45,
        }}
      />

      {/* Top thin cinema progress rail */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 5,
          background: 'rgba(255,255,255,0.06)',
          zIndex: 40,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${globalProgress * 100}%`,
            background: accent,
          }}
        />
      </div>

      {/* Scheduled Shots */}
      {plan.shots.map((scheduled) => (
        <Sequence
          key={scheduled.shot.id}
          from={scheduled.startFrame}
          durationInFrames={scheduled.durationInFrames}
        >
          <ShotScene
            scheduled={scheduled}
            totalShots={plan.shots.length}
            storyboard={storyboard}
            aspect={aspect}
            apiOrigin={apiOrigin}
            forExport={forExport}
          />
        </Sequence>
      ))}

      {/* Optional Background Music */}
      {bgmUrl && (
        <Audio src={bgmUrl} volume={storyboard.settings.bgmVolume ?? 0.14} loop />
      )}

      {/* Preview-Only Platform Safe-Zone Mask (Douyin / Xiaohongshu) */}
      {isPortrait && storyboard.settings.showSafeZone && !forExport && (
        <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 60 }}>
          {/* Right action rail (Like / Comment / Star / Share) */}
          <div
            style={{
              position: 'absolute',
              right: 22,
              bottom: 350,
              width: 118,
              height: 480,
              border: '2px dashed rgba(245,158,11,0.55)',
              background: 'rgba(245,158,11,0.08)',
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT_MONO,
              fontSize: 16,
              color: 'rgba(251,191,36,0.9)',
              writingMode: 'vertical-rl',
              letterSpacing: '0.1em',
            }}
          >
            互动按钮遮挡区
          </div>

          {/* Bottom platform caption & tab bar zone */}
          <div
            style={{
              position: 'absolute',
              left: 24,
              right: 24,
              bottom: 24,
              height: 310,
              border: '2px dashed rgba(245,158,11,0.55)',
              background: 'rgba(245,158,11,0.08)',
              borderRadius: 20,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'center',
              paddingTop: 28,
              fontFamily: FONT_MONO,
              fontSize: 20,
              color: 'rgba(251,191,36,0.92)',
            }}
          >
            小红书 / 抖音 底部标题与导航遮挡安全区（导出时自动隐藏）
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
