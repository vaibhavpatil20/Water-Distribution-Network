"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { analyseNetwork } from "@/lib/network/analysis"
import { loadEngine, type GraphEngine } from "@/lib/network/engine"
import { SAMPLE_NODES, SAMPLE_PIPES } from "@/lib/network/sample"
import {
  PIPE_STATUS_LABEL,
  type Activity,
  type ActivityLevel,
  type Analysis,
  type DisruptionType,
  type NetNode,
  type Path,
  type Pipe,
  type PipeStatus,
} from "@/lib/network/types"

export type Selection = { kind: "node"; id: number } | { kind: "pipe"; id: number } | null

export interface Toast {
  id: number
  tone: "success" | "error" | "info"
  message: string
}

const DEFAULT_NOTES: Record<DisruptionType, string> = {
  leaking: "Pressure drop detected – suspected main burst",
  blocked: "Flow sensor reports obstruction – sediment build-up",
  maintenance: "Scheduled valve and joint maintenance",
}

interface NetworkContextValue {
  nodes: NetNode[]
  pipes: Pipe[]
  activities: Activity[]
  analysis: Analysis | null
  engineError: boolean
  selection: Selection
  highlightPath: Path | null
  toasts: Toast[]
  nodeById: Map<number, NetNode>
  pipeById: Map<number, Pipe>
  select: (s: Selection) => void
  setHighlightPath: (p: Path | null) => void
  disrupt: (pipeId: number, type: DisruptionType, note?: string) => void
  restore: (pipeId: number) => void
  restoreAll: () => void
  setPipeStatus: (pipeId: number, status: PipeStatus) => void
  applyRoute: (path: Path, targetId: number) => void
  closeBypass: (pipeId: number) => void
  addNode: (node: Omit<NetNode, "id" | "x" | "y">) => boolean
  updateNode: (id: number, patch: Partial<Pick<NetNode, "name" | "population" | "capacity" | "x" | "y">>) => void
  removeNode: (id: number) => void
  addPipe: (pipe: { source: number; target: number; capacity: number; status: PipeStatus }) => boolean
  updatePipe: (id: number, patch: Partial<Pick<Pipe, "capacity" | "status">>) => void
  removePipe: (id: number) => void
  resetNetwork: (silent?: boolean) => void
  log: (level: ActivityLevel, message: string) => void
  notify: (tone: Toast["tone"], message: string) => void
}

const NetworkContext = createContext<NetworkContextValue | null>(null)

const COLUMN_X: Record<NetNode["type"], number> = { reservoir: 90, treatment: 300, tank: 560, residential: 880 }

let activitySeq = 0
const makeActivity = (level: ActivityLevel, message: string): Activity => ({
  id: ++activitySeq,
  time: Date.now(),
  level,
  message,
})

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [engine, setEngine] = useState<GraphEngine | null>(null)
  const [nodes, setNodes] = useState<NetNode[]>(SAMPLE_NODES)
  const [pipes, setPipes] = useState<Pipe[]>(SAMPLE_PIPES)
  const [activities, setActivities] = useState<Activity[]>(() => [
    makeActivity("info", "Sample network loaded: 14 locations, 17 pipelines"),
  ])
  const [selection, setSelection] = useState<Selection>(null)
  const [highlightPath, setHighlightPath] = useState<Path | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastSeq = useRef(0)

  useEffect(() => {
    let cancelled = false
    loadEngine().then((e) => {
      if (cancelled) return
      setEngine(e)
      setActivities((a) => [
        makeActivity(
          e.kind === "wasm" ? "success" : "warning",
          e.kind === "wasm"
            ? "C graph engine (WebAssembly) initialised"
            : "WebAssembly unavailable – running JavaScript fallback engine",
        ),
        ...a,
      ])
    })
    return () => {
      cancelled = true
    }
  }, [])

  const analysis = useMemo(() => (engine ? analyseNetwork(engine, nodes, pipes) : null), [engine, nodes, pipes])

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const pipeById = useMemo(() => new Map(pipes.map((p) => [p.id, p])), [pipes])

  const log = useCallback((level: ActivityLevel, message: string) => {
    setActivities((a) => [makeActivity(level, message), ...a].slice(0, 200))
  }, [])

  const notify = useCallback((tone: Toast["tone"], message: string) => {
    const id = ++toastSeq.current
    setToasts((t) => [...t, { id, tone, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const pipeLabel = useCallback(
    (p: Pipe) => `${p.code} (${nodeById.get(p.source)?.name ?? "?"} → ${nodeById.get(p.target)?.name ?? "?"})`,
    [nodeById],
  )

  const disrupt = useCallback(
    (pipeId: number, type: DisruptionType, note?: string) => {
      const pipe = pipeById.get(pipeId)
      if (!pipe) return
      setPipes((ps) => ps.map((p) => (p.id === pipeId ? { ...p, status: type, note: note || DEFAULT_NOTES[type] } : p)))
      const verb = type === "leaking" ? "Leakage reported on" : type === "blocked" ? "Blockage reported on" : "Maintenance started on"
      log(type === "maintenance" ? "warning" : "critical", `${verb} ${pipeLabel(pipe)}`)
    },
    [pipeById, log, pipeLabel],
  )

  const restore = useCallback(
    (pipeId: number) => {
      const pipe = pipeById.get(pipeId)
      if (!pipe) return
      setPipes((ps) => ps.map((p) => (p.id === pipeId ? { ...p, status: "active", note: undefined } : p)))
      log("success", `${pipeLabel(pipe)} restored to service`)
    },
    [pipeById, log, pipeLabel],
  )

  const restoreAll = useCallback(() => {
    const failed = pipes.filter((p) => p.status === "leaking" || p.status === "blocked" || p.status === "maintenance")
    if (!failed.length) return
    setPipes((ps) =>
      ps.map((p) =>
        p.status === "leaking" || p.status === "blocked" || p.status === "maintenance"
          ? { ...p, status: "active", note: undefined }
          : p,
      ),
    )
    log("success", `Restored ${failed.map((p) => p.code).join(", ")}`)
  }, [pipes, log])

  const setPipeStatus = useCallback(
    (pipeId: number, status: PipeStatus) => {
      const pipe = pipeById.get(pipeId)
      if (!pipe || pipe.status === status) return
      if (status === "leaking" || status === "blocked" || status === "maintenance") return disrupt(pipeId, status)
      setPipes((ps) => ps.map((p) => (p.id === pipeId ? { ...p, status, note: undefined } : p)))
      log("info", `${pipeLabel(pipe)} status changed to ${PIPE_STATUS_LABEL[status]}`)
    },
    [pipeById, disrupt, log, pipeLabel],
  )

  const applyRoute = useCallback(
    (path: Path, targetId: number) => {
      const bypasses = path.edges.filter((e) => pipeById.get(e)?.status === "standby")
      setPipes((ps) => ps.map((p) => (bypasses.includes(p.id) ? { ...p, status: "rerouted" } : p)))
      const codes = bypasses.map((e) => pipeById.get(e)?.code).join(", ")
      log("success", `Alternative route applied for ${nodeById.get(targetId)?.name}: bypass ${codes} opened`)
      setHighlightPath(null)
    },
    [pipeById, nodeById, log],
  )

  const closeBypass = useCallback(
    (pipeId: number) => {
      const pipe = pipeById.get(pipeId)
      if (!pipe) return
      setPipes((ps) => ps.map((p) => (p.id === pipeId ? { ...p, status: "standby" } : p)))
      log("info", `Bypass ${pipeLabel(pipe)} closed and returned to standby`)
    },
    [pipeById, log, pipeLabel],
  )

  const addNode = useCallback(
    (node: Omit<NetNode, "id" | "x" | "y">) => {
      const name = node.name.trim()
      if (!name) {
        notify("error", "Location name is required")
        return false
      }
      if (nodes.some((n) => n.name.toLowerCase() === name.toLowerCase())) {
        notify("error", `A location named "${name}" already exists`)
        return false
      }
      const id = nodes.reduce((m, n) => Math.max(m, n.id), -1) + 1
      if (id >= 128) {
        notify("error", "Engine limit of 128 locations reached")
        return false
      }
      const sameColumn = nodes.filter((n) => n.type === node.type)
      const y = sameColumn.length ? Math.max(...sameColumn.map((n) => n.y)) + 90 : 360
      setNodes((ns) => [...ns, { ...node, name, id, x: COLUMN_X[node.type], y }])
      log("info", `Location added: ${name}`)
      notify("success", `${name} added to the network`)
      return true
    },
    [nodes, log, notify],
  )

  const updateNode = useCallback(
    (id: number, patch: Partial<Pick<NetNode, "name" | "population" | "capacity" | "x" | "y">>) => {
      setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...patch } : n)))
    },
    [],
  )

  const removeNode = useCallback(
    (id: number) => {
      const node = nodeById.get(id)
      if (!node) return
      const attached = pipes.filter((p) => p.source === id || p.target === id)
      setNodes((ns) => ns.filter((n) => n.id !== id))
      setPipes((ps) => ps.filter((p) => p.source !== id && p.target !== id))
      setSelection(null)
      log("warning", `Location removed: ${node.name}${attached.length ? ` (with ${attached.map((p) => p.code).join(", ")})` : ""}`)
      notify("success", `${node.name} removed`)
    },
    [nodeById, pipes, log, notify],
  )

  const addPipe = useCallback(
    (pipe: { source: number; target: number; capacity: number; status: PipeStatus }) => {
      if (pipe.source === pipe.target) {
        notify("error", "Source and destination must be different")
        return false
      }
      if (pipes.some((p) => p.source === pipe.source && p.target === pipe.target)) {
        notify("error", "A pipeline already connects these locations")
        return false
      }
      if (!Number.isFinite(pipe.capacity) || pipe.capacity <= 0) {
        notify("error", "Capacity must be a positive number")
        return false
      }
      const id = pipes.reduce((m, p) => Math.max(m, p.id), 0) + 1
      const code = `P${String(id).padStart(2, "0")}`
      setPipes((ps) => [...ps, { ...pipe, id, code }])
      log("info", `Pipeline ${code} added: ${nodeById.get(pipe.source)?.name} → ${nodeById.get(pipe.target)?.name}`)
      notify("success", `Pipeline ${code} created`)
      return true
    },
    [pipes, nodeById, log, notify],
  )

  const updatePipe = useCallback(
    (id: number, patch: Partial<Pick<Pipe, "capacity" | "status">>) => {
      const pipe = pipeById.get(id)
      if (!pipe) return
      if (patch.status && patch.status !== pipe.status) setPipeStatus(id, patch.status)
      if (patch.capacity !== undefined && patch.capacity !== pipe.capacity) {
        setPipes((ps) => ps.map((p) => (p.id === id ? { ...p, capacity: patch.capacity as number } : p)))
        log("info", `${pipe.code} capacity set to ${patch.capacity} L/s`)
      }
    },
    [pipeById, setPipeStatus, log],
  )

  const removePipe = useCallback(
    (id: number) => {
      const pipe = pipeById.get(id)
      if (!pipe) return
      setPipes((ps) => ps.filter((p) => p.id !== id))
      setSelection(null)
      log("warning", `Pipeline removed: ${pipeLabel(pipe)}`)
      notify("success", `${pipe.code} removed`)
    },
    [pipeById, log, notify, pipeLabel],
  )

  const resetNetwork = useCallback(
    (silent?: boolean) => {
      setNodes(SAMPLE_NODES)
      setPipes(SAMPLE_PIPES)
      setSelection(null)
      setHighlightPath(null)
      if (!silent) {
        log("info", "Simulation reset – all pipelines restored to initial state")
        notify("info", "Network reset to initial state")
      }
    },
    [log, notify],
  )

  const value: NetworkContextValue = {
    nodes,
    pipes,
    activities,
    analysis,
    engineError: engine?.kind === "js-fallback",
    selection,
    highlightPath,
    toasts,
    nodeById,
    pipeById,
    select: setSelection,
    setHighlightPath,
    disrupt,
    restore,
    restoreAll,
    setPipeStatus,
    applyRoute,
    closeBypass,
    addNode,
    updateNode,
    removeNode,
    addPipe,
    updatePipe,
    removePipe,
    resetNetwork,
    log,
    notify,
  }

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
}

export function useNetwork() {
  const ctx = useContext(NetworkContext)
  if (!ctx) throw new Error("useNetwork must be used inside NetworkProvider")
  return ctx
}
