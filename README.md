# Pop Studio

> **Beauty is productivity.** An open-source, local-first **AI Director & Production Workbench** for turning your local software projects into high-retention multi-platform videos (小红书 / 抖音 / B站).

## Why Pop Studio?

Most AI video tools either generate generic stock-footage "slop" or force you into complex multi-track timeline editors. **Pop Studio** separates creative direction from mechanical editing:

1. **AI Director Layer (`director/`)** — Encodes viral retention rules (0–3s visual hook, Before/After contrast, 3–5s pattern interrupts, platform-specific packaging) into a clean, file-first `storyboard.json` contract that any coding agent (Antigravity, Claude Code, Codex) can author directly from your local repository.
2. **Guided Shot Capture** — Instead of recording one long stressful take, Pop breaks each demo into bite-sized 5–10s shot cards with OpenScreen capture checklists. Drag and drop clips straight onto their shot card.
3. **Free Neural Voiceover + Word-Level Subtitles** — One-click Chinese neural TTS via MIT-licensed `msedge-tts` (zero API keys required) with exact word-level timestamps synced into dynamic karaoke subtitles.
4. **Dual-Format Programmatic Rendering (Remotion)** — Preview and export both **9:16 Vertical (1080×1920)** for 小红书 / 抖音 (with live platform safe-zone overlay) and **16:9 Horizontal (1920×1080)** for B站, plus crisp PNG cover art from a single storyboard.

## Quick Start

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5178` (or register `Pop` inside your local **Vision** desktop OS!).

## Project Layout

```text
Pop/
├── director/          # Viral video methodology & Agent Skill
├── projects/          # One folder per video project (file-first storage)
│   └── vision/        # Preloaded Project #0 storyboard & publish kit
├── shared/            # Single-source TypeScript schema & voice presets
├── server/            # Local Express API, Edge-TTS synthesis, Remotion render runner
└── src/               # Industrial-grade React 19 + Tailwind v4 Studio UI & Remotion compositions
```

## License

MIT
