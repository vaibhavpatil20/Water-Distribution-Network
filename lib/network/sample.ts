import type { NetNode, Pipe } from "./types"

export const SAMPLE_NODES: NetNode[] = [
  { id: 0, name: "Central Reservoir", type: "reservoir", x: 90, y: 360, population: 0, capacity: 120 },
  { id: 1, name: "North Treatment Plant", type: "treatment", x: 300, y: 210, population: 0, capacity: 60 },
  { id: 2, name: "South Treatment Plant", type: "treatment", x: 300, y: 510, population: 0, capacity: 60 },
  { id: 3, name: "Tank A", type: "tank", x: 560, y: 120, population: 0, capacity: 8 },
  { id: 4, name: "Tank B", type: "tank", x: 560, y: 360, population: 0, capacity: 8 },
  { id: 5, name: "Tank C", type: "tank", x: 560, y: 600, population: 0, capacity: 8 },
  { id: 6, name: "Green Park", type: "residential", x: 880, y: 50, population: 18400, capacity: 0 },
  { id: 7, name: "Lake View", type: "residential", x: 880, y: 140, population: 12750, capacity: 0 },
  { id: 8, name: "Rose Garden", type: "residential", x: 880, y: 230, population: 15200, capacity: 0 },
  { id: 9, name: "Indiranagar", type: "residential", x: 880, y: 320, population: 24600, capacity: 0 },
  { id: 10, name: "Vijayanagar", type: "residential", x: 880, y: 410, population: 21300, capacity: 0 },
  { id: 11, name: "Shivaji Nagar", type: "residential", x: 880, y: 500, population: 16900, capacity: 0 },
  { id: 12, name: "Rajaji Nagar", type: "residential", x: 880, y: 590, population: 19800, capacity: 0 },
  { id: 13, name: "Basavanagudi", type: "residential", x: 880, y: 680, population: 22450, capacity: 0 },
]

const p = (id: number, source: number, target: number, capacity: number, standby = false): Pipe => ({
  id,
  code: `P${String(id).padStart(2, "0")}`,
  source,
  target,
  capacity,
  status: standby ? "standby" : "active",
})

/* 13 primary supply mains + 4 standby bypass mains (valves normally closed). */
export const SAMPLE_PIPES: Pipe[] = [
  p(1, 0, 1, 900),
  p(2, 0, 2, 900),
  p(3, 1, 3, 450),
  p(4, 1, 4, 450),
  p(5, 2, 5, 450),
  p(6, 3, 6, 150),
  p(7, 3, 7, 150),
  p(8, 3, 8, 150),
  p(9, 4, 9, 180),
  p(10, 4, 10, 180),
  p(11, 5, 11, 150),
  p(12, 5, 12, 150),
  p(13, 5, 13, 160),
  p(14, 2, 4, 300, true),
  p(15, 4, 8, 120, true),
  p(16, 5, 10, 120, true),
  p(17, 1, 5, 300, true),
]
