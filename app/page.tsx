"use client"

import { useNetwork } from "@/components/network/network-provider"
import { NetworkGraph } from "@/components/network/network-graph"
import { PageHeader, Panel, Stat, SupplyPill, formatNumber } from "@/components/network/ui"
import { ActiveAlerts, ActivityLog, GoToGraph, PipeStatusChart, PopulationBar, useStats } from "@/components/network/widgets"

export default function DashboardPage() {
  const s = useStats()
  const { nodes, analysis } = useNetwork()
  const residential = nodes.filter((n) => n.type === "residential")
  const healthTone = s.health >= 90 ? "ok" : s.health >= 60 ? "block" : "leak"

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Network Dashboard"
        description="Live overview of the distribution network. Every figure is recomputed by the graph engine (BFS from Central Reservoir) whenever a pipeline or location changes."
        actions={<GoToGraph />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
        <Stat label="Reservoirs" value={s.reservoirs} />
        <Stat label="Treatment facilities" value={s.treatment} />
        <Stat label="Overhead tanks" value={s.tanks} />
        <Stat label="Neighbourhoods" value={s.residential} />
        <Stat label="Total pipelines" value={s.pipes} hint={`${s.standby + s.rerouted} bypass mains`} />
        <Stat label="Active pipelines" value={s.active + s.rerouted} tone="water" />
        <Stat label="Leaking" value={s.leaking} tone={s.leaking ? "leak" : "default"} />
        <Stat label="Blocked" value={s.blocked} tone={s.blocked ? "block" : "default"} />
        <Stat label="Under maintenance" value={s.maintenance} tone={s.maintenance ? "maint" : "default"} />
        <Stat label="Affected areas" value={s.affected} tone={s.affected ? "leak" : "ok"} />
        <Stat label="Unaffected areas" value={s.unaffected} tone="ok" />
        <Stat label="Alternative routes" value={s.routesAvailable} tone={s.routesAvailable ? "reroute" : "default"} hint={s.affected ? `for ${s.affected} affected` : "none needed"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Overall network health">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline gap-2">
              <span className={`font-mono text-3xl font-semibold tabular-nums text-${healthTone}`}>{s.health}%</span>
              <span className="text-xs text-muted-foreground">pipeline availability × supply coverage</span>
            </div>
            <div className="h-2 rounded-sm bg-muted">
              <div className={`h-full rounded-sm bg-${healthTone}`} style={{ width: `${s.health}%` }} />
            </div>
            <dl className="grid grid-cols-2 gap-y-1 text-xs">
              <dt className="text-muted-foreground">Reachable locations</dt>
              <dd className="text-right font-mono">{analysis?.reachable.size ?? "—"} / {nodes.length}</dd>
              <dt className="text-muted-foreground">Disconnected locations</dt>
              <dd className="text-right font-mono">{s.disconnected}</dd>
            </dl>
          </div>
        </Panel>
        <Panel title="Population receiving water">
          <PopulationBar />
        </Panel>
        <Panel title="Pipeline status">
          <PipeStatusChart />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <Panel title="Water distribution status" description="Click any element to inspect it on the Network page" bodyClassName="p-0">
          <NetworkGraph className="aspect-[1120/740] rounded-none border-0" />
        </Panel>
        <Panel title="Neighbourhood summary" bodyClassName="p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Neighbourhood</th>
                <th className="px-3 py-2 text-right font-medium">Population</th>
                <th className="px-3 py-2 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {residential.map((n) => (
                <tr key={n.id}>
                  <td className="px-3 py-2">{n.name}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{formatNumber(n.population)}</td>
                  <td className="px-3 py-2">{analysis && <SupplyPill state={analysis.supplyState[n.id]} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Active alerts">
          <ActiveAlerts />
        </Panel>
        <Panel title="Recent activity">
          <ActivityLog limit={8} />
        </Panel>
      </div>
    </div>
  )
}
