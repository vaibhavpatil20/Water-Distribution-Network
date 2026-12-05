"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useNetwork } from "@/components/network/network-provider"
import { AddNodeForm, AddPipeForm } from "@/components/network/management-forms"
import { NodeTypeIcon, PageHeader, Panel, PipeStatusPill, SupplyPill, formatNumber } from "@/components/network/ui"
import { NODE_TYPE_LABEL, PIPE_STATUS_LABEL, type PipeStatus } from "@/lib/network/types"

export default function PipelinesPage() {
  const router = useRouter()
  const { pipes, nodes, nodeById, analysis, updatePipe, removePipe, removeNode, restoreAll, select, notify } = useNetwork()
  const [filter, setFilter] = useState<PipeStatus | "all">("all")
  const [pendingRemove, setPendingRemove] = useState<string | null>(null)
  const shown = pipes.filter((p) => filter === "all" || p.status === filter)

  const inspect = (kind: "node" | "pipe", id: number) => {
    select({ kind, id })
    router.push("/network")
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Pipeline Management"
        description="Add, edit and remove locations and pipelines. Every change is pushed to the C graph (adjacency list) and connectivity is recalculated immediately."
        actions={
          <Button size="sm" variant="outline" onClick={restoreAll}>
            Restore all damaged
          </Button>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-4">
          <Panel
            title={`Pipelines (${pipes.length})`}
            bodyClassName="p-0 overflow-x-auto"
            actions={
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Filter
                <select value={filter} onChange={(e) => setFilter(e.target.value as PipeStatus | "all")} className="h-7 rounded-sm border border-input bg-card px-1.5 text-xs text-foreground">
                  <option value="all">All statuses</option>
                  {(Object.keys(PIPE_STATUS_LABEL) as PipeStatus[]).map((s) => (
                    <option key={s} value={s}>{PIPE_STATUS_LABEL[s]}</option>
                  ))}
                </select>
              </label>
            }
          >
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">ID</th>
                  <th className="px-3 py-2 text-left font-medium">Source → Destination</th>
                  <th className="px-3 py-2 text-left font-medium">Capacity (L/s)</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="px-3 py-2 text-left font-medium">Flow</th>
                  <th className="px-3 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-mono font-medium">{p.code}</td>
                    <td className="px-3 py-2">
                      {nodeById.get(p.source)?.name} <span className="text-muted-foreground">→</span> {nodeById.get(p.target)?.name}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        key={p.capacity}
                        aria-label={`Capacity of ${p.code}`}
                        type="number"
                        min={1}
                        defaultValue={p.capacity}
                        onBlur={(e) => {
                          const v = Number(e.target.value)
                          if (!Number.isFinite(v) || v <= 0) {
                            notify("error", "Capacity must be a positive number")
                            e.target.value = String(p.capacity)
                            return
                          }
                          if (v !== p.capacity) {
                            updatePipe(p.id, { capacity: v })
                            notify("success", `${p.code} capacity updated`)
                          }
                        }}
                        className="h-7 w-20 rounded-sm border border-input bg-card px-1.5 font-mono text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <PipeStatusPill status={p.status} />
                        <select
                          aria-label={`Change status of ${p.code}`}
                          value={p.status}
                          onChange={(e) => updatePipe(p.id, { status: e.target.value as PipeStatus })}
                          className="h-7 rounded-sm border border-input bg-card px-1 text-xs"
                        >
                          {(Object.keys(PIPE_STATUS_LABEL) as PipeStatus[]).map((s) => (
                            <option key={s} value={s}>{PIPE_STATUS_LABEL[s]}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {analysis?.flowingPipes.has(p.id) ? <span className="text-ok">Flowing</span> : <span className="text-muted-foreground">None</span>}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1.5">
                        <Button size="xs" variant="outline" onClick={() => inspect("pipe", p.id)}>View</Button>
                        {pendingRemove === `p${p.id}` ? (
                          <>
                            <Button size="xs" variant="destructive" onClick={() => { removePipe(p.id); setPendingRemove(null) }}>Confirm</Button>
                            <Button size="xs" variant="ghost" onClick={() => setPendingRemove(null)}>Cancel</Button>
                          </>
                        ) : (
                          <Button size="xs" variant="ghost" className="text-leak" onClick={() => setPendingRemove(`p${p.id}`)}>Remove</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title={`Locations (${nodes.length})`} bodyClassName="p-0 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Name</th>
                  <th className="px-3 py-2 text-left font-medium">Type</th>
                  <th className="px-3 py-2 text-right font-medium">Population</th>
                  <th className="px-3 py-2 text-left font-medium">Supply</th>
                  <th className="px-3 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {nodes.map((n) => (
                  <tr key={n.id}>
                    <td className="px-3 py-2 font-medium">{n.name}</td>
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <NodeTypeIcon type={n.type} className="size-3.5 text-navy" /> {NODE_TYPE_LABEL[n.type]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{n.type === "residential" ? formatNumber(n.population) : "—"}</td>
                    <td className="px-3 py-2">{analysis && <SupplyPill state={analysis.supplyState[n.id]} />}</td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1.5">
                        <Button size="xs" variant="outline" onClick={() => inspect("node", n.id)}>Edit</Button>
                        {pendingRemove === `n${n.id}` ? (
                          <>
                            <Button size="xs" variant="destructive" onClick={() => { removeNode(n.id); setPendingRemove(null) }}>Confirm</Button>
                            <Button size="xs" variant="ghost" onClick={() => setPendingRemove(null)}>Cancel</Button>
                          </>
                        ) : (
                          <Button size="xs" variant="ghost" className="text-leak" onClick={() => setPendingRemove(`n${n.id}`)}>Remove</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
        <div className="flex flex-col gap-4">
          <AddNodeForm />
          <AddPipeForm />
        </div>
      </div>
    </div>
  )
}
