"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { Droplet, Menu, Play, RotateCcw, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useNetwork } from "@/components/network/network-provider"
import { NodeTypeIcon } from "@/components/network/ui"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { NODE_TYPE_LABEL, PIPE_STATUS_LABEL, isFailed } from "@/lib/network/types"

export function Topbar({ onToggleNav }: { onToggleNav: () => void }) {
  const router = useRouter()
  const { nodes, pipes, nodeById, analysis, select, resetNetwork } = useNetwork()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)

  const failed = pipes.filter((p) => isFailed(p.status)).length
  const affected = analysis?.affected.length ?? 0
  const status =
    !analysis ? { label: "Initialising", cls: "text-muted-foreground", dot: "bg-maint" }
    : affected > 0 ? { label: `Disrupted · ${affected} area${affected > 1 ? "s" : ""} without water`, cls: "text-leak", dot: "bg-leak" }
    : failed > 0 ? { label: `Degraded · ${failed} pipeline${failed > 1 ? "s" : ""} down, supply maintained`, cls: "text-block", dot: "bg-block" }
    : { label: "Operational", cls: "text-ok", dot: "bg-ok" }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const n = nodes
      .filter((x) => x.name.toLowerCase().includes(q) || NODE_TYPE_LABEL[x.type].toLowerCase().includes(q))
      .map((x) => ({ key: `n${x.id}`, kind: "node" as const, id: x.id, title: x.name, sub: NODE_TYPE_LABEL[x.type], type: x.type }))
    const p = pipes
      .filter((x) => {
        const s = nodeById.get(x.source)?.name.toLowerCase() ?? ""
        const t = nodeById.get(x.target)?.name.toLowerCase() ?? ""
        return x.code.toLowerCase().includes(q) || s.includes(q) || t.includes(q)
      })
      .map((x) => ({
        key: `p${x.id}`,
        kind: "pipe" as const,
        id: x.id,
        title: x.code,
        sub: `${nodeById.get(x.source)?.name} → ${nodeById.get(x.target)?.name} · ${PIPE_STATUS_LABEL[x.status]}`,
        type: null,
      }))
    return [...n, ...p].slice(0, 8)
  }, [query, nodes, pipes, nodeById])

  const choose = (r: (typeof results)[number]) => {
    select({ kind: r.kind, id: r.id })
    setQuery("")
    setOpen(false)
    router.push("/network")
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-header px-3 text-header-foreground md:px-4">
      <button
        type="button"
        onClick={onToggleNav}
        className="rounded-sm p-1.5 hover:bg-header-foreground/10 md:hidden"
        aria-label="Toggle navigation"
      >
        <Menu className="size-5" />
      </button>
      <Link href="/" className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-sm bg-water">
          <Droplet className="size-4" aria-hidden />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-sm font-semibold">Every Drop Matters</span>
          <span className="hidden text-xs text-header-foreground/70 sm:block">Smart Water Distribution Network · SDG 6</span>
        </span>
      </Link>

      <div className="ml-2 hidden items-center gap-2 rounded-sm bg-card px-2 py-1 text-xs lg:flex" role="status">
        <span aria-hidden className={cn("size-2 rounded-full", status.dot)} />
        <span className={cn("font-medium", status.cls)}>{status.label}</span>
      </div>

      <div className="relative ml-auto w-full max-w-xs">
        <label htmlFor="global-search" className="sr-only">
          Search locations and pipelines
        </label>
        <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="global-search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229 && results[0]) choose(results[0])
            if (e.key === "Escape") setOpen(false)
          }}
          placeholder="Search location or pipe ID…"
          className="h-8 w-full rounded-sm border border-transparent bg-card pl-8 pr-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
          autoComplete="off"
        />
        {open && query && (
          <ul className="absolute right-0 top-9 w-full overflow-hidden rounded-sm border border-border bg-popover text-popover-foreground shadow-sm">
            {results.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No matches</li>}
            {results.map((r) => (
              <li key={r.key}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(r)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  {r.type ? (
                    <NodeTypeIcon type={r.type} className="size-4 text-navy" />
                  ) : (
                    <span className="font-mono text-xs text-water">PIPE</span>
                  )}
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{r.title}</span>
                    <span className="truncate text-xs text-muted-foreground">{r.sub}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button
        size="sm"
        variant="outline"
        className="hidden border-header-foreground/30 bg-transparent text-header-foreground hover:bg-header-foreground/10 hover:text-header-foreground sm:inline-flex"
        render={<Link href="/demo" />}
        nativeButton={false}
      >
        <Play /> Demo Mode
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="border-header-foreground/30 bg-transparent text-header-foreground hover:bg-header-foreground/10 hover:text-header-foreground"
        onClick={() => resetNetwork()}
      >
        <RotateCcw /> <span className="hidden sm:inline">Reset Simulation</span>
      </Button>
      <ThemeToggle />
    </header>
  )
}
