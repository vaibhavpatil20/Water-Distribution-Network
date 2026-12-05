"use client"

import { useState } from "react"
import { Sidebar } from "./sidebar"
import { Topbar } from "./topbar"
import { Toaster } from "./toaster"

export function AppShell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = useState(false)
  return (
    <div className="flex min-h-dvh flex-col">
      <Topbar onToggleNav={() => setNavOpen((o) => !o)} />
      <div className="flex flex-1">
        <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
        <main className="min-w-0 flex-1 px-4 py-5 md:px-6">{children}</main>
      </div>
      <Toaster />
    </div>
  )
}
