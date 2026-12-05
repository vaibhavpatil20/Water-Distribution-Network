/*
 * graph_algorithms.h : traversal and pathfinding over the water network.
 *
 * A source of -1 means "every reservoir in the network" (multi-source).
 * Results are written to internal buffers read with the ga_get_* accessors.
 */
#ifndef GRAPH_ALGORITHMS_H
#define GRAPH_ALGORITHMS_H

/* Traversal over pipelines that currently carry water. Returns visit count. */
int ga_bfs(int source);
int ga_dfs(int source);
int ga_get_result(int index);
int ga_is_visited(int vertex);

/* Reachability */
int ga_is_reachable(int source, int target);
int ga_find_disconnected(int source);   /* every location without supply  */
int ga_find_affected(int source);       /* neighbourhoods without supply  */

/*
 * Shortest path (fewest pipelines) from a source to target.
 * mode 0 = pipelines carrying flow only (current supply path)
 * mode 1 = any operational pipeline incl. standby bypasses (alternative route)
 * mode 2 = designed supply path, all non-bypass pipes even if faulty
 *          (used to attribute a disruption to the failed pipelines upstream)
 * Returns the number of vertices in the path, or 0 when none exists.
 */
int ga_find_path(int source, int target, int mode);
int ga_find_alternative_path(int source, int target);
int ga_get_path_vertex(int index);
int ga_get_path_edge(int index);

#endif
