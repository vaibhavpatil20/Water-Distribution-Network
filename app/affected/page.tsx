"use client"

import { useNetwork } from "@/components/network/network-provider"
import { NetworkGraph } from "@/components/network/network-graph"
import { EmptyState, NodeTypeIcon, PageHeader, Panel, PipeStatusPill, Stat, formatNumber } from "@/components/network/ui"
import { NODE_TYPE_LABEL, isFailed } from "@/lib/network/types"

export default function AffectedPage() {
  const { analysis, nodeById, pipes } = useNetwork()
  if (!analysis) return <EmptyState>Loading graph engine…</EmptyState>
  const failed = pipes.filter((p) => isFailed(p.status))

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Affected Area Analysis"
        description="Breadth-first traversal starts at Central Reservoir and follows only operational pipelines. Any neighbourhood the traversal cannot reach has lost supply. Results come from the graph engine, not manual entry."
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Affected areas" value={analysis.affected.length} tone={analysis.affected.length ? "leak" : "ok"} />
        <Stat label="Unaffected areas" value={analysis.unaffected.length} tone="ok" />
        <Stat label="Disconnected locations" value={analysis.disconnected.length} tone={analysis.disconnected.length ? "block" : "ok"} />
        <Stat label="Failed pipelines" value={failed.length} tone={failed.length ? "leak" : "ok"} hint={failed.map((p) => p.code).join(", ") || undefined} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Affected neighbourhoods" description="No path from the reservoir through operational pipelines">
          {analysis.affectedDetails.length === 0 ? (
            <EmptyState>All neighbourhoods are receiving water.</EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {analysis.affectedDetails.map((d) => {
                const n = nodeById.get(d.nodeId)
                return (
                  <li key={d.nodeId} className="flex flex-col gap-1.5 rounded-sm border border-leak/30 bg-leak-soft px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-leak">{n?.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{formatNumber(n?.population ?? 0)} residents</span>
                    </div>
                    <ul className="flex flex-col gap-1 text-xs">
                      {d.failedPipes.map((id) => {
                        const p = pipes.find((x) => x.id === id)
                        if (!p) return null
                        return (
                          <li key={id} className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-medium">{p.code}</span>
                            <PipeStatusPill status={p.status} />
                            <span className="text-muted-foreground">{p.note}</span>
                          </li>
                        )
                      })}
                    </ul>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
        <Panel title="Unaffected neighbourhoods" description="Reached by BFS from Central Reservoir">
          <ul className="grid gap-2 sm:grid-cols-2">
            {analysis.unaffected.map((id) => {
              const n = nodeById.get(id)
              return (
                <li key={id} className="flex items-center justify-between gap-2 rounded-sm border border-ok/30 bg-ok-soft px-3 py-2 text-sm">
                  <span className="font-medium text-ok">{n?.name}</span>
                  <span className="text-xs text-muted-foreground">{analysis.supplyState[id] === "rerouted" ? "via bypass" : "normal"}</span>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <NetworkGraph className="aspect-[1120/740] min-h-72" />
        <Panel title="Disconnected locations" description="All vertices unreachable from the reservoir">
          {analysis.disconnected.length === 0 ? (
            <EmptyState>None</EmptyState>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {analysis.disconnected.map((id) => {
                const n = nodeById.get(id)
                if (!n) return null
                return (
                  <li key={id} className="flex items-center gap-2 py-1.5 text-sm">
                    <NodeTypeIcon type={n.type} className="size-4 text-leak" />
                    <span className="flex-1">{n.name}</span>
                    <span className="text-xs text-muted-foreground">{NODE_TYPE_LABEL[n.type]}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
