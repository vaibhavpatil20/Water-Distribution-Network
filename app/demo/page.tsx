"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useNetwork } from "@/components/network/network-provider"
import { NetworkGraph } from "@/components/network/network-graph"
import { PageHeader, Panel, Stat } from "@/components/network/ui"
import { RouteView, useStats } from "@/components/network/widgets"
import { SCENARIOS, type ScenarioApi } from "@/lib/network/scenarios"

export default function DemoPage() {
  const net = useNetwork()
  const s = useStats()
  const apiRef = useRef<ScenarioApi>(net)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const [running, setRunning] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(-1)
  const [completed, setCompleted] = useState<string | null>(null)

  useEffect(() => {
    apiRef.current = net
  })
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const run = (id: string) => {
    const scenario = SCENARIOS.find((x) => x.id === id)
    if (!scenario) return
    timers.current.forEach(clearTimeout)
    timers.current = []
    setRunning(id)
    setCompleted(null)
    setStepIndex(-1)
    net.log("info", `Demo scenario started: ${scenario.title}`)
    let at = 0
    scenario.steps.forEach((step, i) => {
      at += step.delay
      timers.current.push(
        setTimeout(() => {
          step.run(apiRef.current)
          setStepIndex(i)
          if (i === scenario.steps.length - 1) {
            setRunning(null)
            setCompleted(id)
          }
        }, at),
      )
    })
  }

  const active = SCENARIOS.find((x) => x.id === (running ?? completed))

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Demo Mode"
        description="Seven scripted situations that drive the real simulation. Each one resets the network, applies disruptions through the same actions as the UI, and lets the graph engine compute the outcome."
      />
      <div className="grid gap-4 xl:grid-cols-[22rem_1fr]">
        <Panel title="Scenarios" bodyClassName="p-0">
          <ol className="divide-y divide-border">
            {SCENARIOS.map((sc, i) => {
              const isActive = active?.id === sc.id
              return (
                <li key={sc.id} className={cn("flex flex-col gap-2 px-3 py-3", isActive && "bg-accent")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-navy">
                        {i + 1}. {sc.title}
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">{sc.summary}</span>
                    </div>
                    <Button size="xs" variant={isActive ? "default" : "outline"} disabled={running !== null} onClick={() => run(sc.id)}>
                      {completed === sc.id ? <Check /> : <Play />} {running === sc.id ? "Running" : "Run"}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ol>
        </Panel>

        <div className="flex flex-col gap-4">
          {active && (
            <Panel title={active.title} description={`Expected: ${active.expected}`}>
              <ol className="flex flex-wrap gap-2 text-xs">
                {active.steps.map((st, i) => (
                  <li
                    key={st.label}
                    className={cn(
                      "rounded-sm border px-2 py-1",
                      i <= stepIndex ? "border-ok/40 bg-ok-soft text-ok" : "border-border text-muted-foreground",
                    )}
                  >
                    {i + 1}. {st.label}
                  </li>
                ))}
              </ol>
            </Panel>
          )}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Stat label="Active pipelines" value={s.active + s.rerouted} tone="water" />
            <Stat label="Failed pipelines" value={s.leaking + s.blocked + s.maintenance} tone={s.leaking + s.blocked + s.maintenance ? "leak" : "ok"} />
            <Stat label="Affected areas" value={s.affected} tone={s.affected ? "leak" : "ok"} />
            <Stat label="Routes available" value={s.routesAvailable} tone="reroute" />
            <Stat label="Bypasses open" value={s.rerouted} tone="reroute" />
          </div>
          <NetworkGraph className="aspect-[1120/740] min-h-72" />
          {net.analysis && net.analysis.affectedDetails.length > 0 && (
            <Panel title="Affected neighbourhoods and routes">
              <div className="grid gap-3 lg:grid-cols-2">
                {net.analysis.affectedDetails.map((d) => (
                  <RouteView key={d.nodeId} detail={d} />
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
