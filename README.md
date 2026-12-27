# Cognition map study

This is a single-page cognition map demonstration using a child's birthday party as an illustrative planning scenario. The research checklist, written draft and invitation visual are examples, not outputs from live tools or a sourced series. Every example connection is marked as inferred.

Run a local server from this directory, for example `python3 -m http.server 8000`, and open `http://localhost:8000`. The JSON is fetched separately and therefore needs HTTP rather than opening the HTML file directly.

`map.json` follows Cocode's graph shape: a map has metadata, an array of typed nodes, and directed edges with `source` and `target`. Series positions, summaries, 3D positions, tool labels, optional scripted sensei conversations and example artifacts, connection explanations, and inference flags live in `data`. `metadata.demoPulsePath` lists the directed edges used in the compounding example, in travel order, and `metadata.storyFocus` supplies the highlighted ideas and hints for the other sections. Add `metadata.onboardingUrl` with an HTTP(S) URL to enable the onboarding button. The JSON uses the OpenAPI array representation; Cocode's web TypeScript model uses a node record in memory.

The scene uses a lightweight 3D projection rendered with HTML and SVG rather than WebGL, so it remains usable without WebGL. Scrolling controls the camera, signal and highlighted ideas in both directions. The legend distinguishes the current idea, ideas already used in the example, and other ideas. Reduced-motion mode keeps the map still while updating the highlights and hints.
