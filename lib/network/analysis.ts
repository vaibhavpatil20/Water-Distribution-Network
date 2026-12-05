import type { GraphEngine } from "./engine"
import { isFailed, type AffectedDetail, type Analysis, type NetNode, type Pipe, type SupplyState } from "./types"

export function analyseNetwork(engine: GraphEngine, nodes: NetNode[], pipes: Pipe[]): Analysis {
  const started = performance.now()
  engine.load(nodes, pipes)

  const bfsOrder = engine.bfs()
  const dfsOrder = engine.dfs()
  const reachable = new Set(bfsOrder)
  const disconnected = engine.disconnected()
  const affected = engine.affected()
  const affectedSet = new Set(affected)
  const unaffected = nodes.filter((n) => n.type === "residential" && !affectedSet.has(n.id)).map((n) => n.id)

  const pipeById = new Map(pipes.map((p) => [p.id, p]))
  const flowingPipes = new Set(
    pipes
      .filter((p) => (p.status === "active" || p.status === "rerouted") && reachable.has(p.source))
      .map((p) => p.id),
  )

  const supplyState: Record<number, SupplyState> = {}
  for (const n of nodes) {
    if (!reachable.has(n.id)) {
      supplyState[n.id] = "no-supply"
      continue
    }
    const path = engine.findPath(n.id, 0)
    const viaBypass = path?.edges.some((e) => pipeById.get(e)?.status === "rerouted")
    supplyState[n.id] = viaBypass ? "rerouted" : "supplied"
  }

  const affectedDetails: AffectedDetail[] = affected.map((nodeId) => {
    const designPath = engine.findPath(nodeId, 2)
    const failedOnPath = (designPath?.edges ?? []).filter((e) => {
      const pipe = pipeById.get(e)
      return pipe ? isFailed(pipe.status) : false
    })
    const failedPipes = failedOnPath.length
      ? failedOnPath
      : pipes.filter((p) => p.target === nodeId && isFailed(p.status)).map((p) => p.id)
    return { nodeId, failedPipes, alternative: engine.findPath(nodeId, 1) }
  })

  return {
    engine: engine.kind,
    bfsOrder,
    dfsOrder,
    reachable,
    disconnected,
    affected,
    unaffected,
    flowingPipes,
    supplyState,
    affectedDetails,
    computeMs: performance.now() - started,
  }
}
