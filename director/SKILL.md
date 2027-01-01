---
name: pop-director
description: Analyze any local software/code project and generate a viral multi-platform storyboard.json + capture checklist for Pop Studio.
---

# Pop Director Agent Skill

When the user asks you to create a new promotional video project inside `Pop`:

1. **Inspect the Target Project First**
   - Read the target repository's `README.md`, `package.json` / `Cargo.toml` / `pyproject.toml`, and key UI/feature files.
   - Identify the single most visually impressive interaction (the **0–3s Visual Hook**) and the sharpest real user pain point.

2. **Author `projects/<slug>/brief.md` and `projects/<slug>/storyboard.json`**
   - Strictly follow `shared/types.ts` (`ProjectStoryboard`, `schemaVersion: "1.0"`).
   - Design 6–9 shots following `director/METHODOLOGY.md`:
     - Keep `portrait` (小红书 / 抖音) total runtime between **42s and 60s**.
     - Add 1–3 `landscape`-only `proof` shots for B站 technical depth.
     - Mix real `screen_clip` shots (5–10s each, with crystal-clear `captureGuide.action` and `OpenScreen` tips) with zero-recording motion cards (`split_compare`, `feature_grid`, `cta_card`).
   - Populate tailored `publish` copy for `xiaohongshu`, `douyin`, and `bilibili` (3 scored title options per platform, tags, cover headline/subline, pinned comment).

3. **Human Gates (Never Skip)**
   - **Gate 1**: Let the user review the storyboard & listen to generated TTS voiceovers in Pop Studio before recording.
   - **Gate 2**: After the user drops recorded clips onto shot cards, preview both 9:16 and 16:9 in Pop Studio, refine timing/zoom/copy on request, and export final MP4s + PNG covers.
