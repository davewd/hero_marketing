# Cognition map study

This is a single-page cognition map demonstration using a child's birthday party as an illustrative planning scenario. The research checklist, written draft and invitation visual are examples, not outputs from live tools or a sourced series. Every example connection is marked as inferred.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The map JSON is fetched separately, so run the site through the development server rather than opening `index.html` directly.

## Build

```sh
npm run build
npm run preview
```

The production-ready static site is generated in `dist/` and can be deployed to any static host.

`map.json` follows Cocode's graph shape: a map has metadata, an array of typed nodes, and directed edges with `source` and `target`. Series positions, summaries, 3D positions, tool labels, optional scripted sensei conversations and example artifacts, connection explanations, and inference flags live in `data`. `metadata.demoPulsePath` lists the directed edges used in the compounding example, in travel order, and `metadata.storyFocus` supplies the highlighted ideas and hints for the other sections. Add `metadata.onboardingUrl` with an HTTP(S) URL to enable the onboarding button. The JSON uses the OpenAPI array representation; Cocode's web TypeScript model uses a node record in memory.

The scene uses a lightweight 3D projection rendered with HTML and SVG rather than WebGL, so it remains usable without WebGL. Scrolling controls the camera, signal and highlighted ideas in both directions. The legend distinguishes the current idea, ideas already used in the example, and other ideas. Reduced-motion mode keeps the map still while updating the highlights and hints.
