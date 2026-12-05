"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNetwork } from "@/components/network/network-provider"
import { PageHeader, Panel, Stat, SUPPLY_LABEL, formatNumber } from "@/components/network/ui"
import { ActivityLog, HBar, PipeStatusChart, PopulationBar, useStats } from "@/components/network/widgets"
import { NODE_TYPE_LABEL, PIPE_STATUS_LABEL } from "@/lib/network/types"

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`

export default function ReportsPage() {
  const { nodes, pipes, nodeById, analysis, activities, notify } = useNetwork()
  const s = useStats()
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")

  const exportJson = () => {
    if (!analysis) return
    const report = {
      generatedAt: new Date().toISOString(),
      engine: analysis.engine,
      summary: s,
      locations: nodes.map((n) => ({ id: n.id, name: n.name, type: n.type, population: n.population, supply: analysis.supplyState[n.id] })),
      pipelines: pipes.map((p) => ({
        id: p.code,
        source: nodeById.get(p.source)?.name,
        destination: nodeById.get(p.target)?.name,
        capacity: p.capacity,
        status: p.status,
        reason: p.note ?? null,
        flowing: analysis.flowingPipes.has(p.id),
      })),
      affected: analysis.affectedDetails.map((d) => ({
        neighbourhood: nodeById.get(d.nodeId)?.name,
        failedPipelines: d.failedPipes.map((id) => pipes.find((p) => p.id === id)?.code),
        alternativeRoute: d.alternative ? d.alternative.vertices.map((v) => nodeById.get(v)?.name) : null,
      })),
      bfsOrder: analysis.bfsOrder.map((v) => nodeById.get(v)?.name),
      dfsOrder: analysis.dfsOrder.map((v) => nodeById.get(v)?.name),
      activity: activities.map((a) => ({ time: new Date(a.time).toISOString(), level: a.level, message: a.message })),
    }
    download(`water-network-report-${stamp}.json`, JSON.stringify(report, null, 2), "application/json")
    notify("success", "JSON report exported")
  }

  const exportCsv = () => {
    if (!analysis) return
    const rows = [
      ["Section", "ID", "Name / Route", "Type", "Status", "Population / Capacity", "Detail"],
      ...pipes.map((p) => [
        "Pipeline",
        p.code,
        `${nodeById.get(p.source)?.name} -> ${nodeById.get(p.target)?.name}`,
        "pipeline",
        PIPE_STATUS_LABEL[p.status],
        p.capacity,
        p.note ?? "",
      ]),
      ...nodes.map((n) => [
        "Location",
        n.id,
        n.name,
        NODE_TYPE_LABEL[n.type],
        SUPPLY_LABEL[analysis.supplyState[n.id]],
        n.type === "residential" ? n.population : n.capacity,
        "",
      ]),
    ]
    download(`water-network-report-${stamp}.csv`, rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv")
    notify("success", "CSV report exported")
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Reports and Analytics"
        description="Snapshot of the current simulation state. Exports include every pipeline, location, affected-area result and the activity log."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={exportCsv} disabled={!analysis}>
              <Download /> Export CSV
            </Button>
            <Button size="sm" variant="outline" onClick={exportJson} disabled={!analysis}>
              <Download /> Export JSON
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Operational pipelines" value={s.active + s.rerouted} tone="water" />
        <Stat label="Damaged / unavailable" value={s.leaking + s.blocked + s.maintenance} tone={s.leaking + s.blocked + s.maintenance ? "leak" : "ok"} />
        <Stat label="Connectivity" value={analysis ? `${analysis.reachable.size}/${nodes.length}` : "—"} hint="locations reachable" />
        <Stat label="Network health" value={`${s.health}%`} tone={s.health >= 90 ? "ok" : "leak"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Pipeline status chart">
          <PipeStatusChart />
        </Panel>
        <Panel title="Neighbourhood supply">
          <div className="flex flex-col gap-2">
            <HBar label="Unaffected" value={s.unaffected} max={s.residential} color="var(--ok)" />
            <HBar label="Affected" value={s.affected} max={s.residential} color="var(--leak)" />
            <HBar label="Route available" value={s.routesAvailable} max={s.residential} color="var(--reroute)" />
          </div>
        </Panel>
        <Panel title="Population receiving water">
          <PopulationBar />
        </Panel>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Neighbourhood report" bodyClassName="p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Neighbourhood</th>
                <th className="px-3 py-2 text-right font-medium">Population</th>
                <th className="px-3 py-2 text-left font-medium">Supply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {nodes
                .filter((n) => n.type === "residential")
                .map((n) => (
                  <tr key={n.id}>
                    <td className="px-3 py-1.5">{n.name}</td>
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums">{formatNumber(n.population)}</td>
                    <td className={`px-3 py-1.5 ${analysis?.supplyState[n.id] === "no-supply" ? "text-leak" : "text-ok"}`}>
                      {analysis ? SUPPLY_LABEL[analysis.supplyState[n.id]] : ""}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Activity log">
          <ActivityLog limit={20} />
        </Panel>
      </div>
    </div>
  )
}
