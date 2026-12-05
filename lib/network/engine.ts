import { NODE_TYPE_CODE, PIPE_STATUS_CODE, type NetNode, type Path, type Pipe } from "./types"

/*
 * Bridge to the graph engine. The primary engine is the C implementation in
 * /engine compiled to WebAssembly (public/wasm/water_engine.js). If the WASM
 * module cannot be loaded, a clearly labelled JavaScript port of the same
 * algorithms is used and the UI reports "JS fallback".
 */
export interface GraphEngine {
  kind: "wasm" | "js-fallback"
  load(nodes: NetNode[], pipes: Pipe[]): void
  bfs(source?: number): number[]
  dfs(source?: number): number[]
  isReachable(target: number, source?: number): boolean
  disconnected(source?: number): number[]
  affected(source?: number): number[]
  findPath(target: number, mode: 0 | 1 | 2, source?: number): Path | null
}

type WasmFn = (...args: number[]) => number
interface WasmModule {
  [key: `_${string}`]: WasmFn
}

declare global {
  interface Window {
    createWaterEngine?: () => Promise<WasmModule>
  }
}

function createWasmEngine(m: WasmModule): GraphEngine {
  const readResults = (count: number) => {
    const out: number[] = []
    for (let i = 0; i < count; i++) out.push(m._ga_get_result(i))
    return out
  }
  return {
    kind: "wasm",
    load(nodes, pipes) {
      m._wn_create_graph()
      for (const n of nodes) m._wn_add_vertex(n.id, NODE_TYPE_CODE[n.type])
      for (const p of pipes) {
        m._wn_add_edge(p.id, p.source, p.target, p.capacity, PIPE_STATUS_CODE[p.status])
      }
    },
    bfs: (source = -1) => readResults(m._ga_bfs(source)),
    dfs: (source = -1) => readResults(m._ga_dfs(source)),
    isReachable: (target, source = -1) => m._ga_is_reachable(source, target) === 1,
    disconnected: (source = -1) => readResults(m._ga_find_disconnected(source)),
    affected: (source = -1) => readResults(m._ga_find_affected(source)),
    findPath(target, mode, source = -1) {
      const len = m._ga_find_path(source, target, mode)
      if (len === 0) return null
      const vertices: number[] = []
      const edges: number[] = []
      for (let i = 0; i < len; i++) vertices.push(m._ga_get_path_vertex(i))
      for (let i = 0; i < len - 1; i++) edges.push(m._ga_get_path_edge(i))
      return { vertices, edges }
    },
  }
}

/* JavaScript port of engine/*.c, used only when WebAssembly is unavailable. */
function createJsFallbackEngine(): GraphEngine {
  let types = new Map<number, number>()
  let adjacency = new Map<number, { edge: number; dest: number; status: number }[]>()

  const allowed = (status: number, mode: number) =>
    mode === 0 ? status === 0 || status === 5 : mode === 1 ? status === 0 || status === 5 || status === 4 : status !== 4

  const seeds = (source: number) =>
    source >= 0 ? (types.has(source) ? [source] : []) : [...types].filter(([, t]) => t === 0).map(([id]) => id)

  const bfsVisit = (source: number) => {
    const visited = new Set<number>(seeds(source))
    const queue = [...visited]
    const order: number[] = []
    while (queue.length) {
      const u = queue.shift() as number
      order.push(u)
      for (const n of adjacency.get(u) ?? []) {
        if (!visited.has(n.dest) && allowed(n.status, 0)) {
          visited.add(n.dest)
          queue.push(n.dest)
        }
      }
    }
    return { order, visited }
  }

  return {
    kind: "js-fallback",
    load(nodes, pipes) {
      types = new Map(nodes.map((n) => [n.id, NODE_TYPE_CODE[n.type]]))
      adjacency = new Map(nodes.map((n) => [n.id, []]))
      for (const p of pipes) {
        if (!types.has(p.source) || !types.has(p.target)) continue
        adjacency.get(p.source)?.unshift({ edge: p.id, dest: p.target, status: PIPE_STATUS_CODE[p.status] })
      }
    },
    bfs: (source = -1) => bfsVisit(source).order,
    dfs(source = -1) {
      const visited = new Set<number>()
      const order: number[] = []
      const visit = (u: number) => {
        order.push(u)
        for (const n of adjacency.get(u) ?? []) {
          if (!visited.has(n.dest) && allowed(n.status, 0)) {
            visited.add(n.dest)
            visit(n.dest)
          }
        }
      }
      const roots = seeds(source)
      roots.forEach((r) => visited.add(r))
      roots.forEach(visit)
      return order
    },
    isReachable: (target, source = -1) => bfsVisit(source).visited.has(target),
    disconnected(source = -1) {
      const { visited } = bfsVisit(source)
      return [...types.keys()].filter((id) => !visited.has(id)).sort((a, b) => a - b)
    },
    affected(source = -1) {
      const { visited } = bfsVisit(source)
      return [...types].filter(([id, t]) => t === 3 && !visited.has(id)).map(([id]) => id).sort((a, b) => a - b)
    },
    findPath(target, mode, source = -1) {
      if (!types.has(target)) return null
      const start = seeds(source)
      const visited = new Set(start)
      const parent = new Map<number, { from: number; edge: number }>()
      const queue = [...start]
      let found = visited.has(target)
      while (queue.length && !found) {
        const u = queue.shift() as number
        for (const n of adjacency.get(u) ?? []) {
          if (!visited.has(n.dest) && allowed(n.status, mode)) {
            visited.add(n.dest)
            parent.set(n.dest, { from: u, edge: n.edge })
            queue.push(n.dest)
            if (n.dest === target) {
              found = true
              break
            }
          }
        }
      }
      if (!found) return null
      const vertices = [target]
      const edges: number[] = []
      let cur = target
      while (parent.has(cur)) {
        const step = parent.get(cur) as { from: number; edge: number }
        edges.unshift(step.edge)
        vertices.unshift(step.from)
        cur = step.from
      }
      return { vertices, edges }
    },
  }
}

let enginePromise: Promise<GraphEngine> | null = null

export function loadEngine(): Promise<GraphEngine> {
  if (enginePromise) return enginePromise
  enginePromise = new Promise<GraphEngine>((resolve) => {
    const fallback = (reason: unknown) => {
      console.warn("[engine] WebAssembly engine unavailable, using JS fallback:", reason)
      resolve(createJsFallbackEngine())
    }
    const init = () => {
      if (!window.createWaterEngine) return fallback("createWaterEngine not defined")
      window.createWaterEngine().then((m) => resolve(createWasmEngine(m)), fallback)
    }
    if (window.createWaterEngine) return init()
    const script = document.createElement("script")
    script.src = "/wasm/water_engine.js"
    script.async = true
    script.onload = init
    script.onerror = () => fallback("script failed to load")
    document.head.appendChild(script)
  })
  return enginePromise
}
