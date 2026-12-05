# Every Drop Matters – Smart Water Distribution Network

An interactive urban water distribution network simulator built for **SDG 6 (Clean Water and Sanitation)**. It models reservoirs, treatment plants, overhead tanks, residential neighbourhoods, and directed pipelines using a **C graph engine compiled to WebAssembly**, paired with a **Next.js** monitoring and simulation interface.

## Key Features

- **Network Dashboard (`/`)**: Live overview of network health, pipeline statuses, population receiving water, neighbourhood supply status, active alerts, and activity log.
- **Network Visualization (`/network`)**: Interactive directed SVG graph with zoom/pan, animated water-flow indicators, live BFS/DFS traversal output from the reservoir, and an inspector panel to edit or disrupt locations and pipelines.
- **Pipeline Management (`/pipelines`)**: Filterable table of pipelines and locations to adjust capacities, change statuses, add new nodes/edges, or remove elements—recomputed immediately by the graph engine.
- **Disruption Simulation (`/disruptions`)**: Simulate single or simultaneous pipeline failures—**Leaking**, **Blocked**, or **Maintenance**—and restore individual mains or the entire network.
- **Affected Area Analysis (`/affected`)**: Breadth-First Search (BFS) from Central Reservoir over operational pipelines to identify disconnected locations, affected neighbourhoods, and the failed upstream pipelines responsible.
- **Alternative Routes (`/routes`)**: BFS shortest-path search across operational and standby bypass pipelines to find rerouting paths, preview them on the graph, and open/close bypass valves.
- **Reports and Analytics (`/reports`)**: Real-time supply metrics, neighbourhood status breakdown, activity log, and one-click **CSV** and **JSON** report exports.
- **Demo Mode (`/demo`)**: Seven scripted scenarios demonstrating normal distribution, leakage, blockage, maintenance, bypass rerouting, complete disconnection, and restoration.

## Architecture

### C Graph Engine (`engine/`)

- [`engine/water_network.h`](engine/water_network.h) & [`engine/water_network.c`](engine/water_network.c): Directed adjacency-list graph (`MAX_VERTICES = 128`, `MAX_EDGES = 512`) supporting node types (`NODE_RESERVOIR`, `NODE_TREATMENT`, `NODE_TANK`, `NODE_RESIDENTIAL`) and pipeline statuses (`PIPE_ACTIVE`, `PIPE_LEAKING`, `PIPE_BLOCKED`, `PIPE_MAINTENANCE`, `PIPE_STANDBY`, `PIPE_REROUTED`).
- [`engine/graph_algorithms.h`](engine/graph_algorithms.h) & [`engine/graph_algorithms.c`](engine/graph_algorithms.c):
  - Multi-source `ga_bfs` and `ga_dfs` starting from all reservoirs (`source = -1`) or a specific vertex.
  - `ga_is_reachable`, `ga_find_disconnected`, and `ga_find_affected`.
  - `ga_find_path` shortest-path BFS in three modes:
    - `mode 0`: Flow-carrying pipelines only (`ACTIVE`, `REROUTED`)
    - `mode 1`: Operational + standby bypass pipelines (`ACTIVE`, `REROUTED`, `STANDBY`)
    - `mode 2`: Designed non-bypass supply path (used to attribute failures to upstream mains)
- [`engine/build.sh`](engine/build.sh): Compiles the C sources with Emscripten (`emcc`) into a single self-contained WebAssembly JS bundle at `public/wasm/water_engine.js`.

### Web Application (`app/`, `components/`, `lib/`)

- **Framework**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `@base-ui/react`, `lucide-react`, and `next-themes`.
- **WASM Bridge & Fallback** ([`lib/network/engine.ts`](lib/network/engine.ts)): Loads `/wasm/water_engine.js` (`createWaterEngine`) in the browser and automatically falls back to an equivalent JavaScript implementation if WebAssembly is unavailable (indicated in the sidebar).
- **Default Sample Network** ([`lib/network/sample.ts`](lib/network/sample.ts)): 14 locations (1 reservoir, 2 treatment plants, 3 overhead tanks, 8 neighbourhoods) connected by 17 pipelines (13 primary mains + 4 standby bypass mains).

## Project Structure

```text
project/
├── app/                    # Next.js App Router pages and global styles
├── components/
│   ├── network/            # Graph SVG renderer, provider, forms, widgets
│   ├── shell/              # App shell, sidebar, topbar, theme toggle, toaster
│   └── ui/                 # Reusable UI primitives
├── engine/                 # C graph engine & Emscripten build script
├── lib/network/            # WASM bridge, network analysis, sample data, scenarios
└── public/wasm/            # Prebuilt water_engine.js (WASM embedded)
```

## Getting Started

### Prerequisites

- **Node.js** (v20+ recommended; tested on v24.15.0)
- **pnpm** (or Corepack via `corepack pnpm`)

### 1. Install dependencies

```bash
pnpm install
```

If `pnpm` is not installed globally, use Corepack:

```bash
corepack pnpm install
```

### 2. Run the development server

```bash
corepack pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build and run for production

```bash
corepack pnpm build
corepack pnpm start
```

> **Windows note:** If `next build` encounters a Turbopack PostCSS worker error on `app/globals.css`, build with webpack instead:
> ```bash
> corepack pnpm exec next build --webpack
> corepack pnpm start
> ```

### 4. Rebuilding the C → WebAssembly engine (optional)

`public/wasm/water_engine.js` is already prebuilt and committed. If you modify the C code in `engine/` and have [Emscripten](https://emscripten.org/) (`emcc`) installed, rebuild with:

```bash
bash engine/build.sh
```
