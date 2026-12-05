"use client"

import { useNetwork } from "@/components/network/network-provider"
import { NetworkGraph } from "@/components/network/network-graph"
import { EmptyState, PageHeader, Panel, PipeStatusPill } from "@/components/network/ui"
import { RouteView } from "@/components/network/widgets"

export default function RoutesPage() {
  const { analysis, pipes, nodeById, closeBypass } = useNetwork()
  if (!analysis) return <EmptyState>Loading graph engine…</EmptyState>
  const openBypasses = pipes.filter((p) => p.status === "rerouted")

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Alternative Routes"
        description="For each affected neighbourhood the engine runs a BFS shortest-path search from the reservoir that may use operational and standby bypass pipelines, but never failed ones. Applying a route opens the bypass valves on that path."
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_28rem]">
        <NetworkGraph className="aspect-[1120/740] min-h-80 xl:sticky xl:top-20 xl:self-start" />
        <div className="flex flex-col gap-4">
          <Panel title="Affected neighbourhoods" description={`${analysis.affectedDetails.filter((d) => d.alternative).length} of ${analysis.affectedDetails.length} have an alternative route`}>
            {analysis.affectedDetails.length === 0 ? (
              <EmptyState>No neighbourhood is currently disconnected. Simulate a disruption to search for routes.</EmptyState>
            ) : (
              <div className="flex flex-col gap-3">
                {analysis.affectedDetails.map((d) => (
                  <RouteView key={d.nodeId} detail={d} />
                ))}
              </div>
            )}
          </Panel>
          <Panel title="Open bypass mains">
            {openBypasses.length === 0 ? (
              <EmptyState>No bypass valves open</EmptyState>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {openBypasses.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span>
                      <span className="font-mono font-medium">{p.code}</span>{" "}
                      <span className="text-muted-foreground">
                        {nodeById.get(p.source)?.name} → {nodeById.get(p.target)?.name}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <PipeStatusPill status={p.status} />
                      <button type="button" className="text-xs text-water hover:underline" onClick={() => closeBypass(p.id)}>
                        Close
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
