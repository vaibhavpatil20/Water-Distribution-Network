export type NodeType = "reservoir" | "treatment" | "tank" | "residential"

export type PipeStatus =
  | "active"
  | "leaking"
  | "blocked"
  | "maintenance"
  | "standby"
  | "rerouted"

export type DisruptionType = "leaking" | "blocked" | "maintenance"

/* Numeric codes must match the enums in engine/water_network.h */
export const NODE_TYPE_CODE: Record<NodeType, number> = {
  reservoir: 0,
  treatment: 1,
  tank: 2,
  residential: 3,
}

export const PIPE_STATUS_CODE: Record<PipeStatus, number> = {
  active: 0,
  leaking: 1,
  blocked: 2,
  maintenance: 3,
  standby: 4,
  rerouted: 5,
}

export interface NetNode {
  id: number
  name: string
  type: NodeType
  x: number
  y: number
  population: number
  capacity: number
}

export interface Pipe {
  id: number
  code: string
  source: number
  target: number
  capacity: number
  status: PipeStatus
  note?: string
}

export type ActivityLevel = "info" | "success" | "warning" | "critical"

export interface Activity {
  id: number
  time: number
  level: ActivityLevel
  message: string
}

export interface Path {
  vertices: number[]
  edges: number[]
}

export type SupplyState = "supplied" | "rerouted" | "no-supply"

export interface AffectedDetail {
  nodeId: number
  failedPipes: number[]
  alternative: Path | null
}

export interface Analysis {
  engine: "wasm" | "js-fallback"
  bfsOrder: number[]
  dfsOrder: number[]
  reachable: Set<number>
  disconnected: number[]
  affected: number[]
  unaffected: number[]
  flowingPipes: Set<number>
  supplyState: Record<number, SupplyState>
  affectedDetails: AffectedDetail[]
  computeMs: number
}

export const NODE_TYPE_LABEL: Record<NodeType, string> = {
  reservoir: "Reservoir",
  treatment: "Treatment facility",
  tank: "Overhead tank",
  residential: "Neighbourhood",
}

export const PIPE_STATUS_LABEL: Record<PipeStatus, string> = {
  active: "Active",
  leaking: "Leaking",
  blocked: "Blocked",
  maintenance: "Maintenance",
  standby: "Standby bypass",
  rerouted: "Rerouted",
}

export const FAILURE_STATUSES: PipeStatus[] = ["leaking", "blocked", "maintenance"]

export function isFailed(status: PipeStatus) {
  return FAILURE_STATUSES.includes(status)
}
