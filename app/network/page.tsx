"use client"

import { useNetwork } from "@/components/network/network-provider"
import { NetworkGraph } from "@/components/network/network-graph"
import { DetailsPanel } from "@/components/network/details-panel"
import { AddNodeForm, AddPipeForm } from "@/components/network/management-forms"
import { PageHeader, Panel } from "@/components/network/ui"

export default function NetworkPage() {
  const { analysis, nodeById, highlightPath, setHighlightPath } = useNetwork()
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Network Visualization"
        description="Directed graph of the distribution system. Scroll to zoom, drag to pan, click a location or pipeline to inspect, edit or disrupt it. White dashes show water flowing along pipelines reachable from the reservoir."
        actions={
          highlightPath ? (
            <button type="button" onClick={() => setHighlightPath(null)} className="rounded-sm border border-reroute/40 bg-reroute-soft px-2 py-1 text-xs font-medium text-reroute">
              Showing route preview · clear
            </button>
          ) : null
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-4">
          <NetworkGraph className="aspect-[1120/740] min-h-80" />
          {analysis && (
            <Panel title="Traversal output" description="Visit order computed by the graph engine from Central Reservoir">
              <dl className="flex flex-col gap-2 text-xs">
                {(["BFS", "DFS"] as const).map((k) => (
                  <div key={k} className="grid gap-1 sm:grid-cols-[3rem_1fr]">
                    <dt className="font-mono font-semibold text-navy">{k}</dt>
                    <dd className="leading-relaxed text-muted-foreground">
                      {(k === "BFS" ? analysis.bfsOrder : analysis.dfsOrder).map((id) => nodeById.get(id)?.name).join(" → ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <DetailsPanel />
          <AddNodeForm />
          <AddPipeForm />
        </div>
      </div>
    </div>
  )
}
