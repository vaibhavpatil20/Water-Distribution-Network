"use client"

import Link from "next/link"
import { ArrowRight, Eye, Route } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useNetwork } from "./network-provider"
import { EmptyState, PIPE_STATUS_STYLE, formatNumber, formatTime } from "./ui"
import { PIPE_STATUS_LABEL, type AffectedDetail, type PipeStatus } from "@/lib/network/types"

export function useStats() {
  const { nodes, pipes, analysis } = useNetwork()
  const count = (t: string) => nodes.filter((n) => n.type === t).length
  const byStatus = (s: PipeStatus) => pipes.filter((p) => p.status === s).length
  const residential = nodes.filter((n) => n.type === "residential")
  const totalPop = residential.reduce((s, n) => s + n.population, 0)
  const affectedSet = new Set(analysis?.affected ?? [])
  const servedPop = residential.filter((n) => !affectedSet.has(n.id)).reduce((s, n) => s + n.population, 0)
  const routesAvailable = analysis?.affectedDetails.filter((d) => d.alternative).length ?? 0
  const operational = byStatus("active") + byStatus("rerouted")
  const primary = pipes.filter((p) => p.status !== "standby").length
  const health = primary ? Math.round(((operational / primary) * 0.5 + (residential.length ? (residential.length - affectedSet.size) / residential.length : 1) * 0.5) * 100) : 100
  return {
    reservoirs: count("reservoir"),
    treatment: count("treatment"),
    tanks: count("tank"),
    residential: residential.length,
    pipes: pipes.length,
    active: byStatus("active"),
    leaking: byStatus("leaking"),
    blocked: byStatus("blocked"),
    maintenance: byStatus("maintenance"),
    standby: byStatus("standby"),
    rerouted: byStatus("rerouted"),
    affected: analysis?.affected.length ?? 0,
    unaffected: analysis?.unaffected.length ?? residential.length,
    disconnected: analysis?.disconnected.length ?? 0,
    routesAvailable,
    totalPop,
    servedPop,
    health,
  }
}

export function HBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="h-3 rounded-sm bg-muted">
        <span className="block h-full rounded-sm" style={{ width: `${max ? (value / max) * 100 : 0}%`, background: color }} />
      </span>
      <span className="text-right font-mono tabular-nums">{value}</span>
    </div>
  )
}

export function PipeStatusChart() {
  const s = useStats()
  const rows: [PipeStatus, number][] = [
    ["active", s.active],
    ["rerouted", s.rerouted],
    ["leaking", s.leaking],
    ["blocked", s.blocked],
    ["maintenance", s.maintenance],
    ["standby", s.standby],
  ]
  return (
    <div className="flex flex-col gap-2">
      {rows.map(([status, v]) => (
        <HBar key={status} label={PIPE_STATUS_LABEL[status]} value={v} max={s.pipes} color={PIPE_STATUS_STYLE[status].stroke} />
      ))}
    </div>
  )
}

export function PopulationBar() {
  const s = useStats()
  const pct = s.totalPop ? (s.servedPop / s.totalPop) * 100 : 100
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-semibold tabular-nums text-ok">{formatNumber(s.servedPop)}</span>
        <span className="text-xs text-muted-foreground">of {formatNumber(s.totalPop)} residents</span>
      </div>
      <div className="flex h-3 overflow-hidden rounded-sm bg-leak-soft" role="img" aria-label={`${pct.toFixed(1)}% of population receiving water`}>
        <span className="h-full bg-ok" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{pct.toFixed(1)}% receiving water</span>
        <span className="text-leak">{formatNumber(s.totalPop - s.servedPop)} without supply</span>
      </div>
    </div>
  )
}

export function ActivityLog({ limit = 12 }: { limit?: number }) {
  const { activities } = useNetwork()
  const color = { info: "bg-water", success: "bg-ok", warning: "bg-block", critical: "bg-leak" }
  return (
    <ol className="flex flex-col divide-y divide-border">
      {activities.slice(0, limit).map((a) => (
        <li key={a.id} className="flex items-start gap-2.5 py-2 text-sm first:pt-0 last:pb-0">
          <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", color[a.level])} />
          <span className="flex-1 leading-relaxed">{a.message}</span>
          <time className="shrink-0 font-mono text-xs text-muted-foreground">{formatTime(a.time)}</time>
        </li>
      ))}
    </ol>
  )
}

export function ActiveAlerts() {
  const { pipes, nodeById } = useNetwork()
  const failed = pipes.filter((p) => p.status === "leaking" || p.status === "blocked" || p.status === "maintenance")
  if (!failed.length) return <EmptyState>No active alerts. All primary mains are operational.</EmptyState>
  return (
    <ul className="flex flex-col gap-2">
      {failed.map((p) => (
        <li key={p.id} className="flex items-start gap-2 rounded-sm border border-border px-3 py-2 text-sm">
          <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: PIPE_STATUS_STYLE[p.status].stroke }} />
          <div className="flex flex-col">
            <span className="font-medium">
              <span className="font-mono">{p.code}</span> · {PIPE_STATUS_LABEL[p.status]}
            </span>
            <span className="text-xs text-muted-foreground">
              {nodeById.get(p.source)?.name} → {nodeById.get(p.target)?.name}
              {p.note ? ` · ${p.note}` : ""}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function RouteView({ detail, showApply = true }: { detail: AffectedDetail; showApply?: boolean }) {
  const { nodeById, pipeById, applyRoute, setHighlightPath, highlightPath } = useNetwork()
  const node = nodeById.get(detail.nodeId)
  const failedCodes = detail.failedPipes.map((id) => pipeById.get(id)?.code).filter(Boolean)
  const route = detail.alternative
  const previewing = route && highlightPath && highlightPath.edges.join() === route.edges.join()

  return (
    <article className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <h3 className="font-semibold text-navy">{node?.name}</h3>
          <p className="text-xs text-muted-foreground">
            Population {formatNumber(node?.population ?? 0)} · failed on design path:{" "}
            <span className="font-mono text-leak">{failedCodes.join(", ") || "—"}</span>
          </p>
        </div>
        <span
          className={cn(
            "rounded-sm px-1.5 py-0.5 text-xs font-medium",
            route ? "bg-reroute-soft text-reroute" : "bg-leak-soft text-leak",
          )}
        >
          {route ? "Route available" : "No route"}
        </span>
      </header>

      {route ? (
        <>
          <ol className="flex flex-wrap items-center gap-1 text-xs" aria-label="Alternative route">
            {route.vertices.map((v, i) => (
              <li key={v} className="flex items-center gap-1">
                <span className="rounded-sm border border-reroute/40 bg-reroute-soft px-1.5 py-0.5 font-medium text-reroute">
                  {nodeById.get(v)?.name}
                </span>
                {i < route.edges.length && (
                  <span className="flex items-center gap-0.5 text-muted-foreground">
                    <ArrowRight className="size-3" aria-hidden />
                    <span className="font-mono">{pipeById.get(route.edges[i])?.code}</span>
                    <ArrowRight className="size-3" aria-hidden />
                  </span>
                )}
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">
            {route.edges.length} pipelines · {Math.max(0, route.vertices.length - 2)} intermediate locations · opens bypass{" "}
            <span className="font-mono">
              {route.edges.filter((e) => pipeById.get(e)?.status === "standby").map((e) => pipeById.get(e)?.code).join(", ")}
            </span>
          </p>
          {showApply && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setHighlightPath(previewing ? null : route)}>
                <Eye /> {previewing ? "Hide on graph" : "Preview on graph"}
              </Button>
              <Button size="sm" className="bg-reroute text-primary-foreground hover:bg-reroute/90" onClick={() => applyRoute(route, detail.nodeId)}>
                <Route /> Apply Route
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-sm bg-leak-soft px-2 py-1.5 text-sm text-leak">
          No alternative route available. This neighbourhood remains disconnected.
        </p>
      )}
    </article>
  )
}

export function GoToGraph() {
  return (
    <Button size="sm" variant="outline" render={<Link href="/network" />} nativeButton={false}>
      Open network graph <ArrowRight />
    </Button>
  )
}
