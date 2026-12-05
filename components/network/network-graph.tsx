"use client"

import { useMemo, useRef, useState } from "react"
import { Maximize, ZoomIn, ZoomOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useNetwork } from "./network-provider"
import { NodeTypeIcon, PIPE_STATUS_STYLE, SUPPLY_COLOR, SUPPLY_LABEL } from "./ui"
import { isFailed, type NetNode, type Pipe } from "@/lib/network/types"

const VIEW_W = 1120
const VIEW_H = 740
const NODE = 36

function endpoints(a: NetNode, b: NetNode) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const pad = NODE / 2 + 4
  return {
    x1: a.x + (dx / len) * pad,
    y1: a.y + (dy / len) * pad,
    x2: b.x - (dx / len) * (pad + 2),
    y2: b.y - (dy / len) * (pad + 2),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  }
}

export function NetworkGraph({ className, showLegend = true }: { className?: string; showLegend?: boolean }) {
  const { nodes, pipes, nodeById, analysis, selection, select, highlightPath } = useNetwork()
  const [view, setView] = useState({ k: 1, x: 0, y: 0 })
  const drag = useRef<{ px: number; py: number; vx: number; vy: number; moved: boolean } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const highlightEdges = useMemo(() => new Set(highlightPath?.edges ?? []), [highlightPath])
  const highlightNodes = useMemo(() => new Set(highlightPath?.vertices ?? []), [highlightPath])

  const zoomBy = (factor: number, cx = VIEW_W / 2, cy = VIEW_H / 2) =>
    setView((v) => {
      const k = Math.min(3, Math.max(0.5, v.k * factor))
      const r = k / v.k
      return { k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r }
    })

  const toViewBox = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0, scale: 1 }
    const scale = Math.max(VIEW_W / rect.width, VIEW_H / rect.height)
    const offX = (rect.width * scale - VIEW_W) / 2
    const offY = (rect.height * scale - VIEW_H) / 2
    return { x: (clientX - rect.left) * scale - offX, y: (clientY - rect.top) * scale - offY, scale }
  }

  const pipeTone = (p: Pipe) => {
    if (highlightEdges.has(p.id)) return "var(--reroute)"
    return PIPE_STATUS_STYLE[p.status].stroke
  }

  return (
    <div className={cn("relative overflow-hidden rounded-sm border border-border bg-card", className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block h-full w-full touch-none select-none"
        role="img"
        aria-label="Water distribution network graph"
        onWheel={(e) => {
          const pt = toViewBox(e.clientX, e.clientY)
          zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, pt.x, pt.y)
        }}
        onPointerDown={(e) => {
          drag.current = { px: e.clientX, py: e.clientY, vx: view.x, vy: view.y, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          const { scale } = toViewBox(e.clientX, e.clientY)
          const dx = (e.clientX - d.px) * scale
          const dy = (e.clientY - d.py) * scale
          if (Math.abs(dx) + Math.abs(dy) > 3) {
            if (!d.moved) (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId)
            d.moved = true
          }
          if (d.moved) setView((v) => ({ ...v, x: d.vx + dx, y: d.vy + dy }))
        }}
        onPointerUp={(e) => {
          const d = drag.current
          drag.current = null
          if (d && !d.moved && e.target === e.currentTarget) select(null)
        }}
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--graph-grid)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={VIEW_W} height={VIEW_H} fill="url(#grid)" pointerEvents="none" />

        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {pipes.map((p) => {
            const a = nodeById.get(p.source)
            const b = nodeById.get(p.target)
            if (!a || !b) return null
            const { x1, y1, x2, y2, angle } = endpoints(a, b)
            const mx = (x1 + x2) / 2
            const my = (y1 + y2) / 2
            const flowing = analysis?.flowingPipes.has(p.id) ?? false
            const selected = selection?.kind === "pipe" && selection.id === p.id
            const stroke = pipeTone(p)
            const failed = isFailed(p.status)
            const standby = p.status === "standby" && !highlightEdges.has(p.id)
            return (
              <g
                key={p.id}
                className="cursor-pointer"
                onPointerUp={(e) => {
                  if (drag.current?.moved) return
                  e.stopPropagation()
                  drag.current = null
                  select({ kind: "pipe", id: p.id })
                }}
              >
                <title>{`${p.code}: ${a.name} → ${b.name} (${p.status})`}</title>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
                {selected && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ring)" strokeOpacity={0.3} strokeWidth={10} />}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={stroke}
                  strokeWidth={standby ? 1.5 : 3}
                  strokeDasharray={standby ? "6 5" : failed && p.status === "maintenance" ? "8 4" : undefined}
                  strokeLinecap="round"
                />
                {flowing && (
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--graph-flow)" strokeWidth={1.6} strokeLinecap="round" className="flow-dash" opacity={0.9} />
                )}
                <polygon
                  points="-5,-4 4,0 -5,4"
                  fill={stroke}
                  transform={`translate(${(x2 - (x2 - x1) * 0.12).toFixed(2)} ${(y2 - (y2 - y1) * 0.12).toFixed(2)}) rotate(${angle.toFixed(2)})`}
                />
                {failed ? (
                  <g transform={`translate(${mx} ${my})`}>
                    <circle r={8} fill="var(--card)" stroke={stroke} strokeWidth={2} />
                    <path d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
                  </g>
                ) : null}
                <g transform={`translate(${failed ? mx + 12 : mx} ${my - 8})`}>
                  <rect x={-14} y={-8} width={28} height={13} rx={2} fill="var(--card)" stroke={selected ? "var(--ring)" : "var(--border)"} />
                  <text textAnchor="middle" y={2} fontSize={9} fontFamily="var(--font-plex-mono)" fill={stroke} fontWeight={600}>
                    {p.code}
                  </text>
                </g>
              </g>
            )
          })}

          {nodes.map((n) => {
            const state = analysis?.supplyState[n.id] ?? "supplied"
            const selected = selection?.kind === "node" && selection.id === n.id
            const onRoute = highlightNodes.has(n.id)
            const ring = onRoute ? "var(--reroute)" : SUPPLY_COLOR[state]
            const labelRight = n.type === "residential"
            return (
              <g
                key={n.id}
                transform={`translate(${n.x} ${n.y})`}
                className="cursor-pointer"
                onPointerUp={(e) => {
                  if (drag.current?.moved) return
                  e.stopPropagation()
                  drag.current = null
                  select({ kind: "node", id: n.id })
                }}
              >
                <title>{`${n.name}: ${SUPPLY_LABEL[state]}`}</title>
                {selected && <rect x={-NODE / 2 - 5} y={-NODE / 2 - 5} width={NODE + 10} height={NODE + 10} rx={4} fill="none" stroke="var(--ring)" strokeWidth={2} />}
                <rect
                  x={-NODE / 2}
                  y={-NODE / 2}
                  width={NODE}
                  height={NODE}
                  rx={n.type === "reservoir" ? NODE / 2 : 3}
                  fill={state === "no-supply" ? "var(--leak-soft)" : "var(--water-soft)"}
                  stroke={ring}
                  strokeWidth={2}
                />
                <NodeTypeIcon
                  type={n.type}
                  x={-9}
                  y={-9}
                  width={18}
                  height={18}
                  color={state === "no-supply" ? "var(--leak)" : "var(--navy)"}
                  strokeWidth={2}
                />
                <text
                  x={labelRight ? NODE / 2 + 8 : 0}
                  y={labelRight ? -2 : NODE / 2 + 14}
                  textAnchor={labelRight ? "start" : "middle"}
                  fontSize={12}
                  fontWeight={600}
                  fill="var(--navy)"
                >
                  {n.name}
                </text>
                <text
                  x={labelRight ? NODE / 2 + 8 : 0}
                  y={labelRight ? 12 : NODE / 2 + 27}
                  textAnchor={labelRight ? "start" : "middle"}
                  fontSize={10}
                  fill={ring}
                  fontWeight={500}
                >
                  {SUPPLY_LABEL[state]}
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      <div className="absolute right-2 top-2 flex flex-col gap-1">
        <Button size="icon-sm" variant="outline" onClick={() => zoomBy(1.2)} aria-label="Zoom in">
          <ZoomIn />
        </Button>
        <Button size="icon-sm" variant="outline" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out">
          <ZoomOut />
        </Button>
        <Button size="icon-sm" variant="outline" onClick={() => setView({ k: 1, x: 0, y: 0 })} aria-label="Fit to view">
          <Maximize />
        </Button>
      </div>
      {showLegend && <Legend />}
    </div>
  )
}

export function Legend() {
  const pipeItems: [string, string, boolean?][] = [
    ["Active", PIPE_STATUS_STYLE.active.stroke],
    ["Leaking", PIPE_STATUS_STYLE.leaking.stroke],
    ["Blocked", PIPE_STATUS_STYLE.blocked.stroke],
    ["Maintenance", PIPE_STATUS_STYLE.maintenance.stroke],
    ["Rerouted", PIPE_STATUS_STYLE.rerouted.stroke],
    ["Standby bypass", PIPE_STATUS_STYLE.standby.stroke, true],
  ]
  return (
    <div className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] flex-wrap gap-x-4 gap-y-1.5 rounded-sm border border-border bg-card/95 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {(["reservoir", "treatment", "tank", "residential"] as const).map((t) => (
          <span key={t} className="flex items-center gap-1 text-muted-foreground">
            <NodeTypeIcon type={t} className="size-3.5 text-navy" />
            {{ reservoir: "Reservoir", treatment: "Treatment", tank: "Tank", residential: "Neighbourhood" }[t]}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {pipeItems.map(([label, color, dashed]) => (
          <span key={label} className="flex items-center gap-1 text-muted-foreground">
            <svg width="18" height="6" aria-hidden>
              <line x1="0" y1="3" x2="18" y2="3" stroke={color} strokeWidth={dashed ? 1.5 : 3} strokeDasharray={dashed ? "4 3" : undefined} />
            </svg>
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1 text-muted-foreground">
          <span aria-hidden className="size-2.5 rounded-sm border-2 border-ok" /> Supplied
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <span aria-hidden className="size-2.5 rounded-sm border-2 border-leak" /> No supply
        </span>
      </div>
    </div>
  )
}
