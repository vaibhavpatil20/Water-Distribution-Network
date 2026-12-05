import { Cylinder, Droplets, Factory, House, type LucideProps } from "lucide-react"
import { cn } from "@/lib/utils"
import type { NodeType, PipeStatus, SupplyState } from "@/lib/network/types"
import { PIPE_STATUS_LABEL } from "@/lib/network/types"

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn("flex flex-col rounded-sm border border-border bg-card", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <div className="flex flex-col">
            {title && <h2 className="text-sm font-semibold text-navy">{title}</h2>}
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-navy text-balance">{title}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export const PIPE_STATUS_STYLE: Record<PipeStatus, { stroke: string; pill: string }> = {
  active: { stroke: "var(--water)", pill: "bg-water-soft text-water" },
  leaking: { stroke: "var(--leak)", pill: "bg-leak-soft text-leak" },
  blocked: { stroke: "var(--block)", pill: "bg-block-soft text-block" },
  maintenance: { stroke: "var(--maint)", pill: "bg-muted text-maint" },
  standby: { stroke: "var(--standby)", pill: "bg-muted text-muted-foreground" },
  rerouted: { stroke: "var(--reroute)", pill: "bg-reroute-soft text-reroute" },
}

export function PipeStatusPill({ status }: { status: PipeStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 text-xs font-medium", PIPE_STATUS_STYLE[status].pill)}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: PIPE_STATUS_STYLE[status].stroke }} />
      {PIPE_STATUS_LABEL[status]}
    </span>
  )
}

export const SUPPLY_LABEL: Record<SupplyState, string> = {
  supplied: "Supplied",
  rerouted: "Supplied via bypass",
  "no-supply": "No supply",
}

export const SUPPLY_COLOR: Record<SupplyState, string> = {
  supplied: "var(--ok)",
  rerouted: "var(--reroute)",
  "no-supply": "var(--leak)",
}

export function SupplyPill({ state }: { state: SupplyState }) {
  const cls =
    state === "no-supply" ? "bg-leak-soft text-leak" : state === "rerouted" ? "bg-reroute-soft text-reroute" : "bg-ok-soft text-ok"
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 text-xs font-medium", cls)}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: SUPPLY_COLOR[state] }} />
      {SUPPLY_LABEL[state]}
    </span>
  )
}

const ICONS: Record<NodeType, React.ComponentType<LucideProps>> = {
  reservoir: Droplets,
  treatment: Factory,
  tank: Cylinder,
  residential: House,
}

export function NodeTypeIcon({ type, ...props }: { type: NodeType } & LucideProps) {
  const Icon = ICONS[type]
  return <Icon aria-hidden {...props} />
}

export function Stat({
  label,
  value,
  tone = "default",
  hint,
}: {
  label: string
  value: React.ReactNode
  tone?: "default" | "ok" | "leak" | "block" | "maint" | "water" | "reroute"
  hint?: string
}) {
  const color = {
    default: "text-foreground",
    ok: "text-ok",
    leak: "text-leak",
    block: "text-block",
    maint: "text-maint",
    water: "text-water",
    reroute: "text-reroute",
  }[tone]
  return (
    <div className="flex flex-col gap-1 rounded-sm border border-border bg-card px-3 py-2.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("font-mono text-xl font-semibold tabular-nums", color)}>{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="rounded-sm border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">{children}</p>
}

export const formatNumber = (n: number) => n.toLocaleString("en-IN")

export const formatTime = (t: number) =>
  new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
