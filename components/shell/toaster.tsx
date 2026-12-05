"use client"

import { CircleAlert, CircleCheck, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import { useNetwork } from "@/components/network/network-provider"

export function Toaster() {
  const { toasts } = useNetwork()
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2">
      {toasts.map((t) => {
        const Icon = t.tone === "success" ? CircleCheck : t.tone === "error" ? CircleAlert : Info
        return (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-2 rounded-sm border bg-card px-3 py-2 text-sm",
              t.tone === "success" && "border-ok/40",
              t.tone === "error" && "border-leak/40",
              t.tone === "info" && "border-water/40",
            )}
          >
            <Icon
              className={cn(
                "mt-0.5 size-4 shrink-0",
                t.tone === "success" ? "text-ok" : t.tone === "error" ? "text-leak" : "text-water",
              )}
            />
            <span>{t.message}</span>
          </div>
        )
      })}
    </div>
  )
}
