import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { PlatformId, ProjectStoryboard } from '../../shared/types';

export type PopCoverProps = {
  storyboard: ProjectStoryboard;
  platform: PlatformId;
};

const FONT_SANS =
  '"Inter", "PingFang SC", "Microsoft YaHei UI", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cascadia Mono", ui-monospace, monospace';

export const PopCover: React.FC<PopCoverProps> = ({ storyboard, platform }) => {
  const copy = storyboard.publish[platform];
  const accent = storyboard.settings.accentColor || '#FF5A36';
  const isWide = platform === 'bilibili';
  const lines = copy.coverHeadline.split('\n').filter(Boolean);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#07080B',
        fontFamily: FONT_SANS,
        overflow: 'hidden',
        padding: isWide ? '84px 104px' : '92px 76px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Dramatic studio lighting */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 82% 18%, ${accent}38 0%, transparent 46%), radial-gradient(circle at 14% 88%, rgba(56,189,248,0.2) 0%, transparent 48%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '34px 34px',
          opacity: 0.5,
        }}
      />

      {/* Top metadata bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            background: `${accent}20`,
            border: `1.5px solid ${accent}80`,
            borderRadius: 999,
            padding: '12px 26px',
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 99,
              background: accent,
              boxShadow: `0 0 18px ${accent}`,
            }}
          />
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: isWide ? 24 : 26,
              fontWeight: 700,
              color: '#F8FAFC',
              letterSpacing: '0.08em',
            }}
          >
            {copy.coverBadge}
          </span>
        </div>

        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: isWide ? 22 : 24,
            color: 'rgba(255,255,255,0.52)',
            letterSpacing: '0.1em',
          }}
        >
          {storyboard.name.toUpperCase()}
        </div>
      </div>

      {/* Center Hero Headline + Glass Window Visual Accent */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: isWide ? 'row' : 'column',
          alignItems: isWide ? 'center' : 'flex-start',
          justifyContent: 'space-between',
          gap: isWide ? 60 : 52,
          margin: 'auto 0',
        }}
      >
        <div
          style={{
            flex: isWide ? 1.25 : undefined,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {lines.map((line, i) => (
              <div
                key={i}
                style={{
                  fontSize: isWide ? 96 : platform === 'douyin' ? 92 : 98,
                  fontWeight: 900,
                  lineHeight: 1.12,
                  letterSpacing: '-0.03em',
                  color: i === lines.length - 1 ? accent : '#F8FAFC',
                }}
              >
                {line}
              </div>
            ))}
          </div>

          <div
            style={{
              fontSize: isWide ? 34 : 36,
              fontWeight: 500,
              color: 'rgba(226,232,240,0.82)',
              lineHeight: 1.45,
            }}
          >
            {copy.coverSubline}
          </div>
        </div>

        {/* Precision Liquid-Glass Hardware Motif Card */}
        <div
          style={{
            flex: isWide ? 0.85 : undefined,
            width: isWide ? undefined : '100%',
            background:
              'linear-gradient(155deg, rgba(255,255,255,0.08) 0%, rgba(16,19,27,0.92) 100%)',
            border: '1.5px solid rgba(255,255,255,0.16)',
            boxShadow: `0 34px 90px rgba(0,0,0,0.65), 0 0 80px ${accent}22`,
            borderRadius: 30,
            padding: isWide ? 38 : 42,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 14, height: 14, borderRadius: 99, background: '#FF5F56' }} />
            <div style={{ width: 14, height: 14, borderRadius: 99, background: '#FFBD2E' }} />
            <div style={{ width: 14, height: 14, borderRadius: 99, background: '#27C93F' }} />
            <span
              style={{
                marginLeft: 10,
                fontFamily: FONT_MONO,
                fontSize: 20,
                color: 'rgba(255,255,255,0.52)',
              }}
            >
              {storyboard.category}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 18,
            }}
          >
            {['Full 网格', 'Mini 水晶', 'Orb 悬浮'].map((label, idx) => (
              <div
                key={label}
                style={{
                  background:
                    idx === 1
                      ? `${accent}24`
                      : 'rgba(255,255,255,0.045)',
                  border:
                    idx === 1
                      ? `1.5px solid ${accent}88`
                      : '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 18,
                  padding: '24px 16px',
                  textAlign: 'center',
                  fontSize: 24,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {label}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 10,
              borderTop: '1px solid rgba(255,255,255,0.09)',
              fontFamily: FONT_MONO,
              fontSize: 20,
              color: 'rgba(226,232,240,0.68)',
            }}
          >
            <span>LIVE DEMO INSIDE</span>
            <span style={{ color: '#34D399', fontWeight: 700 }}>● READY</span>
          </div>
        </div>
      </div>

      {/* Bottom editorial footer */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          paddingTop: 28,
        }}
      >
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {copy.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              style={{
                fontSize: isWide ? 24 : 26,
                color: 'rgba(241,245,249,0.72)',
                fontWeight: 600,
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: isWide ? 22 : 24,
            color: 'rgba(255,255,255,0.42)',
          }}
        >
          POP STUDIO
        </div>
      </div>
    </AbsoluteFill>
  );
};
