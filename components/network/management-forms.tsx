"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNetwork } from "./network-provider"
import { Panel } from "./ui"
import { inputCls, labelCls } from "./details-panel"
import { NODE_TYPE_LABEL, type NodeType, type PipeStatus } from "@/lib/network/types"

export function AddNodeForm() {
  const { addNode } = useNetwork()
  const [type, setType] = useState<NodeType>("residential")
  const [name, setName] = useState("")
  const [population, setPopulation] = useState("10000")
  const [capacity, setCapacity] = useState("10")

  return (
    <Panel title="Add location" description="Reservoir, treatment facility, tank or neighbourhood">
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          const ok = addNode({
            name,
            type,
            population: type === "residential" ? Math.max(0, Math.round(Number(population) || 0)) : 0,
            capacity: type === "residential" ? 0 : Math.max(0, Number(capacity) || 0),
          })
          if (ok) setName("")
        }}
      >
        <label className={labelCls}>
          Type
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value as NodeType)}>
            {(Object.keys(NODE_TYPE_LABEL) as NodeType[]).map((t) => (
              <option key={t} value={t}>
                {NODE_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Name
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jayanagar" required />
        </label>
        {type === "residential" ? (
          <label className={labelCls}>
            Population
            <input className={inputCls} type="number" min={0} value={population} onChange={(e) => setPopulation(e.target.value)} />
          </label>
        ) : (
          <label className={labelCls}>
            Capacity (ML)
            <input className={inputCls} type="number" min={0} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </label>
        )}
        <Button type="submit" size="sm" className="self-start">
          <Plus /> Add location
        </Button>
      </form>
    </Panel>
  )
}

export function AddPipeForm() {
  const { nodes, addPipe } = useNetwork()
  const [source, setSource] = useState("")
  const [target, setTarget] = useState("")
  const [capacity, setCapacity] = useState("150")
  const [status, setStatus] = useState<PipeStatus>("active")

  return (
    <Panel title="Create pipeline" description="Directed connection: water flows source → destination">
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (source === "" || target === "") return
          const ok = addPipe({ source: Number(source), target: Number(target), capacity: Number(capacity), status })
          if (ok) setTarget("")
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          <label className={labelCls}>
            Source
            <select className={inputCls} value={source} onChange={(e) => setSource(e.target.value)} required>
              <option value="">Select…</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Destination
            <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} required>
              <option value="">Select…</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Capacity (L/s)
            <input className={inputCls} type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </label>
          <label className={labelCls}>
            Initial status
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PipeStatus)}>
              <option value="active">Active</option>
              <option value="standby">Standby bypass</option>
            </select>
          </label>
        </div>
        <Button type="submit" size="sm" className="self-start">
          <Plus /> Create pipeline
        </Button>
      </form>
    </Panel>
  )
}
