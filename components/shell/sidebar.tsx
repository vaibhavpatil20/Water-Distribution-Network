"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ChartColumn,
  Cpu,
  LayoutDashboard,
  MapPinOff,
  Network,
  Play,
  Route,
  TriangleAlert,
  Wrench,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useNetwork } from "@/components/network/network-provider"

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/network", label: "Network Visualization", icon: Network },
  { href: "/pipelines", label: "Pipeline Management", icon: Wrench },
  { href: "/disruptions", label: "Disruption Simulation", icon: TriangleAlert },
  { href: "/affected", label: "Affected Area Analysis", icon: MapPinOff },
  { href: "/routes", label: "Alternative Routes", icon: Route },
  { href: "/reports", label: "Reports and Analytics", icon: ChartColumn },
]

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname()
  const { analysis } = useNetwork()

  const link = (href: string, label: string, Icon: typeof Network, badge?: number) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href)
    return (
      <li key={href}>
        <Link
          href={href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-2.5 border-l-2 px-3 py-2 text-sm transition-colors",
            active
              ? "border-water bg-accent font-medium text-navy"
              : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden />
          <span className="flex-1">{label}</span>
          {badge ? (
            <span className="rounded-sm bg-leak-soft px-1.5 font-mono text-xs font-medium text-leak">{badge}</span>
          ) : null}
        </Link>
      </li>
    )
  }

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 top-14 z-30 w-64 shrink-0 border-r border-border bg-card md:sticky md:top-14 md:block md:h-[calc(100dvh-3.5rem)]",
        open ? "block" : "hidden",
      )}
    >
      <nav aria-label="Main" className="flex h-full flex-col justify-between py-3">
        <div className="flex flex-col gap-4">
          <ul className="flex flex-col">
            {NAV_ITEMS.map((item) =>
              link(item.href, item.label, item.icon, item.href === "/affected" ? analysis?.affected.length : undefined),
            )}
          </ul>
          <div className="flex flex-col gap-1">
            <p className="px-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">Demonstration</p>
            <ul className="flex flex-col">{link("/demo", "Demo Mode", Play)}</ul>
          </div>
        </div>
        <div className="mx-3 flex items-start gap-2 rounded-sm border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
          <Cpu className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="leading-relaxed">
            Graph engine:{" "}
            <span className="font-medium text-foreground">
              {!analysis ? "loading…" : analysis.engine === "wasm" ? "C → WebAssembly" : "JS fallback (C unavailable)"}
            </span>
            {analysis && <span className="block font-mono">last run {analysis.computeMs.toFixed(2)} ms</span>}
          </span>
        </div>
      </nav>
    </aside>
  )
}
