/*
 * graph_algorithms.c : BFS, DFS, reachability and pathfinding.
 */
#include "graph_algorithms.h"
#include "water_network.h"

static int result_buf[MAX_VERTICES];
static int visited[MAX_VERTICES];
static int path_vertices[MAX_VERTICES];
static int path_edges[MAX_VERTICES];
static int path_len = 0;

int ga_get_result(int index) {
    return (index >= 0 && index < MAX_VERTICES) ? result_buf[index] : -1;
}

int ga_is_visited(int vertex) {
    return (vertex >= 0 && vertex < MAX_VERTICES) ? visited[vertex] : 0;
}

int ga_get_path_vertex(int index) {
    return (index >= 0 && index < path_len) ? path_vertices[index] : -1;
}

int ga_get_path_edge(int index) {
    return (index >= 0 && index < path_len - 1) ? path_edges[index] : -1;
}

static void clear_visited(void) {
    for (int i = 0; i < MAX_VERTICES; i++) visited[i] = 0;
}

static int edge_allowed(int edge_id, int mode) {
    int status = wn_graph()->edges[edge_id].status;
    if (mode == 0) return wn_carries_flow(status);
    if (mode == 1) return wn_usable_for_route(status);
    /* mode 2: designed supply path, every non-bypass pipe regardless of faults */
    return status != PIPE_STANDBY;
}

/* Seed the queue with the source, or with every reservoir when source == -1. */
static int seed_sources(int source, int *queue) {
    Graph *g = wn_graph();
    int count = 0;
    if (source >= 0) {
        if (wn_vertex_exists(source)) {
            visited[source] = 1;
            queue[count++] = source;
        }
        return count;
    }
    for (int i = 0; i < MAX_VERTICES; i++) {
        if (g->vertices[i].in_use && g->vertices[i].type == NODE_RESERVOIR) {
            visited[i] = 1;
            queue[count++] = i;
        }
    }
    return count;
}

int ga_bfs(int source) {
    Graph *g = wn_graph();
    int queue[MAX_VERTICES];
    clear_visited();
    int tail = seed_sources(source, queue);
    int head = 0, order = 0;

    while (head < tail) {
        int u = queue[head++];
        result_buf[order++] = u;
        for (AdjNode *n = g->vertices[u].head; n; n = n->next) {
            if (!visited[n->dest] && edge_allowed(n->edge_id, 0)) {
                visited[n->dest] = 1;
                queue[tail++] = n->dest;
            }
        }
    }
    return order;
}

static void dfs_visit(int u, int *order) {
    Graph *g = wn_graph();
    result_buf[(*order)++] = u;
    for (AdjNode *n = g->vertices[u].head; n; n = n->next) {
        if (!visited[n->dest] && edge_allowed(n->edge_id, 0)) {
            visited[n->dest] = 1;
            dfs_visit(n->dest, order);
        }
    }
}

int ga_dfs(int source) {
    int roots[MAX_VERTICES];
    clear_visited();
    int root_count = seed_sources(source, roots);
    int order = 0;
    for (int r = 0; r < root_count; r++) dfs_visit(roots[r], &order);
    return order;
}

int ga_is_reachable(int source, int target) {
    if (!wn_vertex_exists(target)) return 0;
    ga_bfs(source);
    return visited[target];
}

int ga_find_disconnected(int source) {
    Graph *g = wn_graph();
    ga_bfs(source);
    int count = 0;
    for (int i = 0; i < MAX_VERTICES; i++) {
        if (g->vertices[i].in_use && !visited[i]) result_buf[count++] = i;
    }
    return count;
}

int ga_find_affected(int source) {
    Graph *g = wn_graph();
    ga_bfs(source);
    int count = 0;
    for (int i = 0; i < MAX_VERTICES; i++) {
        if (g->vertices[i].in_use && g->vertices[i].type == NODE_RESIDENTIAL && !visited[i]) {
            result_buf[count++] = i;
        }
    }
    return count;
}

int ga_find_path(int source, int target, int mode) {
    Graph *g = wn_graph();
    int queue[MAX_VERTICES];
    int parent[MAX_VERTICES];
    int parent_edge[MAX_VERTICES];
    path_len = 0;
    if (!wn_vertex_exists(target)) return 0;

    for (int i = 0; i < MAX_VERTICES; i++) {
        parent[i] = -1;
        parent_edge[i] = -1;
    }
    clear_visited();
    int tail = seed_sources(source, queue);
    int head = 0, found = visited[target];

    while (head < tail && !found) {
        int u = queue[head++];
        for (AdjNode *n = g->vertices[u].head; n; n = n->next) {
            if (!visited[n->dest] && edge_allowed(n->edge_id, mode)) {
                visited[n->dest] = 1;
                parent[n->dest] = u;
                parent_edge[n->dest] = n->edge_id;
                queue[tail++] = n->dest;
                if (n->dest == target) { found = 1; break; }
            }
        }
    }
    if (!found) return 0;

    /* Walk parents back from the target, then reverse into the path buffers. */
    int rev_v[MAX_VERTICES], rev_e[MAX_VERTICES], len = 0;
    for (int v = target; v != -1; v = parent[v]) {
        rev_v[len] = v;
        rev_e[len] = parent_edge[v];
        len++;
    }
    for (int i = 0; i < len; i++) path_vertices[i] = rev_v[len - 1 - i];
    for (int i = 0; i < len - 1; i++) path_edges[i] = rev_e[len - 2 - i];
    path_len = len;
    return len;
}

int ga_find_alternative_path(int source, int target) {
    return ga_find_path(source, target, 1);
}
