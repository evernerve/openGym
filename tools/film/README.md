# The film and the pictures

Everything in [docs/media](../../docs/media) is made here. The screens are the real app, driven by a script.

```bash
npm install && npx playwright install chromium && pip install bpy   # also needs ffmpeg
npm run app        # builds the app with its sample profile
npm run record     # plays it and saves every frame, content/takes
npm run barbell    # ray-traces the barbell, content/3d (about two hours on four cores, can be stopped and resumed)
npm run look       # 40 moments of the film on one sheet
npm run film       # the film, 60 fps
npm run stills     # hero, store panels, social preview
npm run diagrams   # light and dark
npm run publish    # small files for the README
npm run check
```

| File | What it holds |
|---|---|
| `project.js` | words, colours, the mark, the numbers of the chart |
| `film.js`, `stills.js` | the scenes and the layouts |
| `3d/bar.py` | the barbell, in true millimetres, and its camera moves |
| `tools/record.mjs`, `tools/seed.mjs` | what is tapped in the app, and the invented profile |
| `diagrams/` | one page per diagram |

The licensed exercise pictures are blocked while recording (`tools/app.mjs`). They may not be used outside the app.
Fonts: Inter and JetBrains Mono, both SIL OFL 1.1 (`lib/fonts`).
