"use client"

import { Button } from "@/components/ui/button"
import { useNetwork } from "@/components/network/network-provider"
import { NetworkGraph } from "@/components/network/network-graph"
import { DisruptionButtons } from "@/components/network/details-panel"
import { PageHeader, Panel, PipeStatusPill, Stat } from "@/components/network/ui"
import { useStats } from "@/components/network/widgets"
import { isFailed } from "@/lib/network/types"

export default function DisruptionsPage() {
  const { pipes, nodeById, restoreAll, resetNetwork, select, selection } = useNetwork()
  const s = useStats()
  const failedCount = pipes.filter((p) => isFailed(p.status)).length

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Disruption Simulation"
        description="Simulate leakage (red, flow stopped), blockage (orange, flow prevented) or maintenance (grey, temporarily disabled) on any pipeline. Multiple simultaneous failures are supported."
        actions={
          <>
            <Button size="sm" variant="outline" disabled={!failedCount} onClick={restoreAll}>Restore all</Button>
            <Button size="sm" variant="outline" onClick={() => resetNetwork()}>Reset network</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Failed pipelines" value={failedCount} tone={failedCount ? "leak" : "ok"} />
        <Stat label="Affected neighbourhoods" value={s.affected} tone={s.affected ? "leak" : "ok"} />
        <Stat label="Disconnected locations" value={s.disconnected} tone={s.disconnected ? "block" : "ok"} />
        <Stat label="Routes available" value={s.routesAvailable} tone="reroute" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_30rem]">
        <NetworkGraph className="aspect-[1120/740] min-h-80 xl:sticky xl:top-20 xl:self-start" />
        <Panel title="Pipelines" bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {pipes.map((p) => (
              <li
                key={p.id}
                className={`flex flex-col gap-2 px-3 py-2.5 ${selection?.kind === "pipe" && selection.id === p.id ? "bg-accent" : ""}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" className="flex min-w-0 items-center gap-2 text-left text-sm" onClick={() => select({ kind: "pipe", id: p.id })}>
                    <span className="font-mono font-semibold">{p.code}</span>
                    <span className="truncate text-muted-foreground">
                      {nodeById.get(p.source)?.name} → {nodeById.get(p.target)?.name}
                    </span>
                  </button>
                  <PipeStatusPill status={p.status} />
                </div>
                <DisruptionButtons pipe={p} compact />
                {p.note && <p className="text-xs text-muted-foreground">Reason: {p.note}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
