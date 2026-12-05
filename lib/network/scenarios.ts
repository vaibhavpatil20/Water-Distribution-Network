import type { Analysis, DisruptionType, Path } from "./types"

export interface ScenarioApi {
  analysis: Analysis | null
  resetNetwork: (silent?: boolean) => void
  disrupt: (pipeId: number, type: DisruptionType, note?: string) => void
  restore: (pipeId: number) => void
  applyRoute: (path: Path, targetId: number) => void
  setHighlightPath: (p: Path | null) => void
  log: (level: "info" | "success" | "warning" | "critical", message: string) => void
}

export interface ScenarioStep {
  delay: number
  label: string
  run: (api: ScenarioApi) => void
}

export interface Scenario {
  id: string
  title: string
  summary: string
  expected: string
  steps: ScenarioStep[]
}

export const SCENARIOS: Scenario[] = [
  {
    id: "normal",
    title: "Normal water distribution",
    summary: "All 13 primary mains operational, bypass valves closed.",
    expected: "BFS from Central Reservoir reaches all 14 locations. 0 affected neighbourhoods.",
    steps: [{ delay: 0, label: "Reset network to initial state", run: (api) => api.resetNetwork(true) }],
  },
  {
    id: "leak",
    title: "Pipeline leakage",
    summary: "Main burst on P07 (Tank A → Lake View).",
    expected: "Lake View loses supply. No standby main serves Lake View, so no alternative route exists.",
    steps: [
      { delay: 0, label: "Reset network", run: (api) => api.resetNetwork(true) },
      { delay: 300, label: "Leak on P07", run: (api) => api.disrupt(7, "leaking", "Main burst near Lake View junction") },
    ],
  },
  {
    id: "block",
    title: "Pipeline blockage",
    summary: "Obstruction on P04 (North Treatment Plant → Tank B).",
    expected: "Tank B is disconnected, so Indiranagar and Vijayanagar lose water. Bypass P14 offers a route.",
    steps: [
      { delay: 0, label: "Reset network", run: (api) => api.resetNetwork(true) },
      { delay: 300, label: "Block P04", run: (api) => api.disrupt(4, "blocked", "Sediment obstruction in trunk main") },
    ],
  },
  {
    id: "maintenance",
    title: "Pipeline maintenance",
    summary: "Planned shutdown of P05 (South Treatment Plant → Tank C).",
    expected: "Tank C and its 3 neighbourhoods are disconnected until bypass P17 is opened.",
    steps: [
      { delay: 0, label: "Reset network", run: (api) => api.resetNetwork(true) },
      { delay: 300, label: "Maintenance on P05", run: (api) => api.disrupt(5, "maintenance", "Scheduled valve replacement") },
    ],
  },
  {
    id: "reroute",
    title: "Successful alternative route",
    summary: "P04 leaks, then the engine finds and applies a bypass for Indiranagar.",
    expected: "Pathfinding returns Central Reservoir → South Treatment Plant → Tank B → Indiranagar via P14. Supply restored.",
    steps: [
      { delay: 0, label: "Reset network", run: (api) => api.resetNetwork(true) },
      { delay: 300, label: "Leak on P04", run: (api) => api.disrupt(4, "leaking", "Main burst on trunk line") },
      {
        delay: 1400,
        label: "Find route for Indiranagar",
        run: (api) => {
          const detail = api.analysis?.affectedDetails.find((d) => d.nodeId === 9)
          if (detail?.alternative) api.setHighlightPath(detail.alternative)
          else api.log("warning", "Demo: engine reported no alternative route for Indiranagar")
        },
      },
      {
        delay: 1600,
        label: "Apply route",
        run: (api) => {
          const detail = api.analysis?.affectedDetails.find((d) => d.nodeId === 9)
          if (detail?.alternative) api.applyRoute(detail.alternative, 9)
        },
      },
    ],
  },
  {
    id: "disconnect",
    title: "Complete disconnection",
    summary: "Both reservoir outlets P01 and P02 fail at the same time.",
    expected: "Every location downstream of the reservoir is disconnected. No route exists for any neighbourhood.",
    steps: [
      { delay: 0, label: "Reset network", run: (api) => api.resetNetwork(true) },
      { delay: 300, label: "Leak on P01", run: (api) => api.disrupt(1, "leaking", "Reservoir outlet fracture") },
      { delay: 700, label: "Block on P02", run: (api) => api.disrupt(2, "blocked", "Intake screen clogged") },
    ],
  },
  {
    id: "restore",
    title: "Pipeline restoration",
    summary: "P09 (Tank B → Indiranagar) fails, then crews repair it.",
    expected: "Indiranagar goes from No supply back to Supplied once P09 is restored.",
    steps: [
      { delay: 0, label: "Reset network", run: (api) => api.resetNetwork(true) },
      { delay: 300, label: "Leak on P09", run: (api) => api.disrupt(9, "leaking", "Service main leak") },
      { delay: 2200, label: "Restore P09", run: (api) => api.restore(9) },
    ],
  },
]
