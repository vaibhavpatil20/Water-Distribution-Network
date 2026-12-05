"use client"

import { useState } from "react"
import { Ban, Construction, Droplet, RotateCcw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNetwork } from "./network-provider"
import { EmptyState, NodeTypeIcon, Panel, PipeStatusPill, SupplyPill, formatNumber } from "./ui"
import { NODE_TYPE_LABEL, PIPE_STATUS_LABEL, isFailed, type NetNode, type Pipe, type PipeStatus } from "@/lib/network/types"

export const inputCls =
  "h-8 w-full rounded-sm border border-input bg-card px-2 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
export const labelCls = "flex flex-col gap-1 text-xs font-medium text-muted-foreground"

export function DisruptionButtons({ pipe, compact }: { pipe: Pipe; compact?: boolean }) {
  const { disrupt, restore } = useNetwork()
  const failed = isFailed(pipe.status)
  const size = compact ? "xs" : "sm"
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button size={size} variant="outline" className="text-leak" disabled={pipe.status === "leaking"} onClick={() => disrupt(pipe.id, "leaking")}>
        <Droplet /> Leak
      </Button>
      <Button size={size} variant="outline" className="text-block" disabled={pipe.status === "blocked"} onClick={() => disrupt(pipe.id, "blocked")}>
        <Ban /> Block
      </Button>
      <Button size={size} variant="outline" className="text-maint" disabled={pipe.status === "maintenance"} onClick={() => disrupt(pipe.id, "maintenance")}>
        <Construction /> Maintain
      </Button>
      <Button size={size} variant="outline" className="text-ok" disabled={!failed} onClick={() => restore(pipe.id)}>
        <RotateCcw /> Restore
      </Button>
    </div>
  )
}

function ConfirmRemove({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  if (!armed)
    return (
      <Button size="sm" variant="destructive" onClick={() => setArmed(true)}>
        <Trash2 /> {label}
      </Button>
    )
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-sm border border-leak/40 bg-leak-soft px-2 py-1.5 text-xs text-leak">
      <span>Confirm removal?</span>
      <Button size="xs" variant="destructive" onClick={onConfirm}>
        Yes, remove
      </Button>
      <Button size="xs" variant="outline" onClick={() => setArmed(false)}>
        Cancel
      </Button>
    </div>
  )
}

function NodeDetails({ node }: { node: NetNode }) {
  const { pipes, nodeById, analysis, updateNode, removeNode, select, log, notify } = useNetwork()
  const [name, setName] = useState(node.name)
  const [population, setPopulation] = useState(String(node.population))
  const [capacity, setCapacity] = useState(String(node.capacity))
  const state = analysis?.supplyState[node.id] ?? "supplied"
  const connected = pipes.filter((p) => p.source === node.id || p.target === node.id)

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    const pop = Number(population)
    const cap = Number(capacity)
    if (!trimmed) return notify("error", "Name cannot be empty")
    if (![...nodeById.values()].every((n) => n.id === node.id || n.name.toLowerCase() !== trimmed.toLowerCase()))
      return notify("error", "Another location already uses that name")
    if (!Number.isFinite(pop) || pop < 0 || !Number.isFinite(cap) || cap < 0) return notify("error", "Values must be non-negative numbers")
    updateNode(node.id, { name: trimmed, population: Math.round(pop), capacity: cap })
    log("info", `Location updated: ${trimmed}`)
    notify("success", `${trimmed} updated`)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="flex size-9 items-center justify-center rounded-sm border border-border bg-water-soft">
          <NodeTypeIcon type={node.type} className="size-5 text-navy" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-navy">{node.name}</p>
          <p className="text-xs text-muted-foreground">
            {NODE_TYPE_LABEL[node.type]} · vertex #{node.id}
          </p>
          <SupplyPill state={state} />
        </div>
      </div>

      <form onSubmit={save} className="flex flex-col gap-2.5">
        <label className={labelCls}>
          Name
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className={labelCls}>
            Population
            <input className={inputCls} type="number" min={0} value={population} onChange={(e) => setPopulation(e.target.value)} />
          </label>
          <label className={labelCls}>
            Capacity (ML)
            <input className={inputCls} type="number" min={0} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </label>
        </div>
        <Button type="submit" size="sm" className="self-start">
          Save changes
        </Button>
      </form>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium text-muted-foreground">Connected pipelines ({connected.length})</p>
        {connected.length === 0 && <p className="text-xs text-muted-foreground">No connections</p>}
        <ul className="flex flex-col divide-y divide-border rounded-sm border border-border">
          {connected.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs hover:bg-muted"
                onClick={() => select({ kind: "pipe", id: p.id })}
              >
                <span className="font-mono font-medium">{p.code}</span>
                <span className="flex-1 truncate text-muted-foreground">
                  {p.source === node.id ? `→ ${nodeById.get(p.target)?.name}` : `← ${nodeById.get(p.source)?.name}`}
                </span>
                <PipeStatusPill status={p.status} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <ConfirmRemove label="Remove location" onConfirm={() => removeNode(node.id)} />
    </div>
  )
}

function PipeDetails({ pipe }: { pipe: Pipe }) {
  const { nodeById, analysis, updatePipe, removePipe, closeBypass, select, notify } = useNetwork()
  const [capacity, setCapacity] = useState(String(pipe.capacity))
  const source = nodeById.get(pipe.source)
  const target = nodeById.get(pipe.target)
  const flowing = analysis?.flowingPipes.has(pipe.id)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <p className="font-mono text-base font-semibold text-navy">{pipe.code}</p>
          <PipeStatusPill status={pipe.status} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Source</dt>
          <dd>
            <button type="button" className="text-left font-medium text-water hover:underline" onClick={() => select({ kind: "node", id: pipe.source })}>
              {source?.name}
            </button>
          </dd>
          <dt className="text-muted-foreground">Destination</dt>
          <dd>
            <button type="button" className="text-left font-medium text-water hover:underline" onClick={() => select({ kind: "node", id: pipe.target })}>
              {target?.name}
            </button>
          </dd>
          <dt className="text-muted-foreground">Capacity</dt>
          <dd className="font-mono">{formatNumber(pipe.capacity)} L/s</dd>
          <dt className="text-muted-foreground">Water flow</dt>
          <dd className={flowing ? "text-ok" : "text-muted-foreground"}>{flowing ? "Flowing" : "No flow"}</dd>
        </dl>
        {pipe.note && <p className="rounded-sm bg-muted px-2 py-1.5 text-xs text-muted-foreground">Reason: {pipe.note}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium text-muted-foreground">Simulate disruption</p>
        <DisruptionButtons pipe={pipe} />
        {pipe.status === "rerouted" && (
          <Button size="sm" variant="outline" className="self-start" onClick={() => closeBypass(pipe.id)}>
            Close bypass valve
          </Button>
        )}
      </div>

      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          const cap = Number(capacity)
          if (!Number.isFinite(cap) || cap <= 0) return notify("error", "Capacity must be a positive number")
          updatePipe(pipe.id, { capacity: cap })
          notify("success", `${pipe.code} capacity saved`)
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          <label className={labelCls}>
            Capacity (L/s)
            <input className={inputCls} type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </label>
          <label className={labelCls}>
            Status
            <select
              className={inputCls}
              value={pipe.status}
              onChange={(e) => updatePipe(pipe.id, { status: e.target.value as PipeStatus })}
            >
              {(Object.keys(PIPE_STATUS_LABEL) as PipeStatus[]).map((s) => (
                <option key={s} value={s}>
                  {PIPE_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Button type="submit" size="sm" className="self-start">
          Save capacity
        </Button>
      </form>
      <ConfirmRemove label="Remove pipeline" onConfirm={() => removePipe(pipe.id)} />
    </div>
  )
}

export function DetailsPanel() {
  const { selection, nodeById, pipeById } = useNetwork()
  const node = selection?.kind === "node" ? nodeById.get(selection.id) : undefined
  const pipe = selection?.kind === "pipe" ? pipeById.get(selection.id) : undefined
  return (
    <Panel title="Selection details" description="Click a location or pipeline on the graph">
      {node ? (
        <NodeDetails key={`n${node.id}-${node.name}`} node={node} />
      ) : pipe ? (
        <PipeDetails key={`p${pipe.id}-${pipe.capacity}`} pipe={pipe} />
      ) : (
        <EmptyState>Nothing selected</EmptyState>
      )}
    </Panel>
  )
}
