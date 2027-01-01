# Pop Viral Director Methodology

Pop Studio encodes battle-tested retention and packaging frameworks into structured `storyboard.json` blueprints so AI coding agents can direct viral project demos without generic "text-to-video slop".

## 1. Packaging Is 80% of Reach (Outlier Framing)
Never open a developer demo with architecture diagrams, install commands, or a 5-second logo animation.
- **Title Formula**: `[Relatable Pain / Identity] + [Concrete Transformation] + [Unfair Mechanism]`
- **Silent Test**: Mute the preview — can a viewer understand what your project does within 3 seconds purely from motion + headline + visual contrast?

## 2. The 4-Act Viral Arc ("But & Therefore" Pacing)
1. **Act 1 · Hook (0–3s)**: Start at the visual climax. Show the single most mesmerizing interaction immediately while naming the exact pain.
2. **Act 2 · Contrast (3–15s)**: Amplify the "old painful way" vs. your "1-click new reality". Use clean split-comparison motion graphics.
3. **Act 3 · Showcase (15–45s)**: Pick only the top **2–3 most visually intuitive differentiators**. Transition via conflict/consequence ("但是… / 最爽的是…"), never flat lists ("第一、第二、第三").
4. **Act 4 · Proof & CTA (Last 5–10s)**: Pay off the opening promise and give a single low-friction call to action.

## 3. Pattern Interrupts Every 3–6 Seconds
- Alternate between real **OpenScreen / desktop footage** (`screen_clip`) and **kinetic motion cards** (`split_compare`, `feature_grid`, `cta_card`).
- Apply gentle, eased camera zoom/focus keyframes (`zoomFrom -> zoomTo`, `focusX/Y`) on clips so no frame feels stagnant.
- Keep inter-shot dead air ultra-tight (`0.15s–0.22s`).

## 4. Multi-Platform One-Source Adaptation
Use `shot.includeIn` to share core visual footage across formats while tailoring pacing:
- **小红书 & 抖音 (`portrait`, 9:16, 40–60s)**: Fast hook, high-contrast top headline, subtitle safe-zone clearance above bottom UI icons, high-value cover (`3:4` for Xiaohongshu, `9:16` for Douyin).
- **B站 (`landscape`, 16:9, 75–180s)**: Retains the same high-retention hook, unlocks `landscape`-only deep-dive shots (`proof` act: architecture, MCP/CLI workflow, real dev storytelling).
