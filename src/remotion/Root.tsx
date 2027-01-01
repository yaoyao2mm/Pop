import React from 'react';
import { Composition, Still } from 'remotion';
import type { ProjectStoryboard } from '../../shared/types';
import visionStoryboard from '../../projects/vision/storyboard.json';
import { PopCover } from './PopCover';
import { PopVideo } from './PopVideo';
import { buildTimeline } from './timeline';

const defaultStoryboard = visionStoryboard as unknown as ProjectStoryboard;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PopPortrait"
        component={PopVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={buildTimeline(defaultStoryboard, 'portrait').totalFrames}
        defaultProps={{
          storyboard: defaultStoryboard,
          aspect: 'portrait' as const,
          forExport: true,
        }}
        calculateMetadata={({ props }) => {
          const plan = buildTimeline(props.storyboard, 'portrait');
          return {
            fps: plan.fps,
            durationInFrames: plan.totalFrames,
            width: 1080,
            height: 1920,
          };
        }}
      />

      <Composition
        id="PopLandscape"
        component={PopVideo}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={buildTimeline(defaultStoryboard, 'landscape').totalFrames}
        defaultProps={{
          storyboard: defaultStoryboard,
          aspect: 'landscape' as const,
          forExport: true,
        }}
        calculateMetadata={({ props }) => {
          const plan = buildTimeline(props.storyboard, 'landscape');
          return {
            fps: plan.fps,
            durationInFrames: plan.totalFrames,
            width: 1920,
            height: 1080,
          };
        }}
      />

      <Still
        id="CoverXiaohongshu"
        component={PopCover}
        width={1242}
        height={1660}
        defaultProps={{
          storyboard: defaultStoryboard,
          platform: 'xiaohongshu' as const,
        }}
      />

      <Still
        id="CoverDouyin"
        component={PopCover}
        width={1080}
        height={1920}
        defaultProps={{
          storyboard: defaultStoryboard,
          platform: 'douyin' as const,
        }}
      />

      <Still
        id="CoverBilibili"
        component={PopCover}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: defaultStoryboard,
          platform: 'bilibili' as const,
        }}
      />
    </>
  );
};
