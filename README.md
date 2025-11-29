# AOI Creation — NRW Orthophoto

Single-page React + TypeScript app that mirrors the provided Figma: draw AOIs on top of the NRW WMS orthophoto feed, toggle layers, geocode places, and persist shapes locally.

## Setup
- Requirements: Node 20+, npm.
- Install: `npm install`
- Dev server: `npm run dev` then open the shown URL.
- Build: `npm run build`
- Preview build: `npm run preview`
- E2E tests: `npx playwright install --with-deps` (first run), then `npm run test:e2e`

No environment variables are required. Everything runs client-side.

## Features delivered
- Live WMS layer (`nw_dop_rgb`) over switchable base tiles.
- Drawing (polygon/rectangle/circle) with edit/delete, stored in localStorage via Zustand.
- AOI list with persistence and quick delete; custom map controls (zoom/reset/fit AOIs).
- Layer toggles (WMS, drawn AOIs), base-style switch, scale bar.
- Geocoding search (Nominatim) with map fly-to.
- Tailwind-crafted UI aligned to the Figma style, responsive layout.

## Map library choice
- **Leaflet + react-leaflet**: lightweight, strong WMS/CRS support, simple draw tooling via `leaflet-draw`, wide plugin ecosystem, and easy custom controls. Works well with Vite + TS.
- Considered **MapLibre GL** (better WebGL performance/3D, but heavier and WMS via raster bridge) and **OpenLayers** (powerful but steeper API, heavier bundle). Leaflet hit the simplicity/perf balance for this brief.

## Architecture decisions
- **State**: Zustand store (`src/store/mapStore.ts`) persisted to `localStorage` for AOIs, layer toggles, base layer, and last viewport.
- **Map composition**: `MapView` hosts base tiles, WMS overlay, draw controls, custom chrome. Draw events convert to GeoJSON and persist through the store.
- **UI shell**: `App.tsx` composes sidebar, map, control panels, stats, AOI list, and geocoding card.
- **Styling**: Tailwind with a small design token extension (ink palette, shadows, font stack). Single `index.css` for global background and Tailwind directives.
- **Testing**: Playwright e2e to validate core flows (render, toggles, persistence hydration, mocked geocoding).

## Data model (ER-style)
```
+-----------+       +-------------+
| MapView   |       | GeocodeQuery|
+-----------+       +-------------+
      |                   ^
      v                   |
+-----------+     +----------------+
| MapState  |<----| LocalStorage   |
+-----------+     +----------------+
| wmsVisible|     persists: wmsVisible,
| drawings  |                drawingsVisible,
| baseLayer |                baseLayer,
| view      |                features[],
| features[]|                view
| geocode   |
+-----------+
      |
      v
+---------------------------+
| AoiFeature (GeoJSON)      |
| id, properties:{name,...} |
+---------------------------+
```
All state is client-side; no backend schema is required.

## API surface (external)
- **GET /search (Nominatim)**  
  `https://nominatim.openstreetmap.org/search?format=json&q={query}&limit=5`  
  Response (array of places):  
  ```json
  [
    {
      "display_name": "Cologne, Germany",
      "lat": "50.9375",
      "lon": "6.9603"
    }
  ]
  ```
- **GET /wms (NRW WMS tiles)**  
  `https://www.wms.nrw.de/geobasis/wms_nw_dop?service=WMS&request=GetMap&layers=nw_dop_rgb&format=image/jpeg&version=1.3.0&crs=EPSG:3857&bbox={minX},{minY},{maxX},{maxY}&width=256&height=256`  
  Response: binary raster tile (JPEG/PNG) rendered by the NRW service.
- No local API routes are exposed; the SPA is entirely client-side and only calls the two external endpoints above.

## Performance considerations
- GeoJSON rendering memoized; styles are lightweight to reduce reflows.
- Drawn layer visibility toggle lets users hide complex overlays.
- Future for 1000s of shapes: move to WebGL-backed map (MapLibre) or Leaflet canvas renderer, chunked/virtualized marker layers, server-side bbox filtering, and debounced map events.
- WMS kept at near-opaque to avoid extra overdraw; custom fit-to-AOI control reduces tile churn from manual zooming.

## Testing strategy
- Playwright E2E (`tests/e2e/app.spec.ts`):
  - Renders shell/controls.
  - WMS toggle state.
  - Hydration from persisted AOIs (localStorage seed).
  - Mocked geocoding results with route interception.
- With more time: unit tests for store reducers, visual regression for map UI, and contract tests for geocoding/WMS fallbacks.

## Tradeoffs
- Kept everything client-side; no backend caching of WMS or geocode results.
- Leaflet draw controls are classic-looking; custom-skinned controls would need more time.
- Accessibility is improved (ARIA on switches/buttons) but could use fuller keyboard shortcuts for drawing tools.

## Production readiness
- Add error toasts/offline cues, WMS fallback/health checks, and retry logic for geocoding.
- Integrate analytics/observability (Sentry) and feature flagging for heavy layers.
- Bundle tuning: code-split map stack, move icon sprites to CDN, enable PWA caching for base tiles.
- Security: strict CSP, rate-limit geocoding via proxy, and input sanitization for popups.
- Testing hardening: CI with Playwright trace retention, smoke tests on build artifacts.

## Time spent (approx)
- Scaffolding + deps: 30m
- Map integration + draw/persistence: 1h 10m
- UI build + controls: 1h
- Geocoding + polish: 25m
- Tests + fixes: 30m
- Docs: 20m
"# Frontend-" 
"# Frontend-" 
"# Frontend-" 
