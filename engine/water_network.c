/*
 * water_network.c : adjacency-list graph operations.
 */
#include <stdlib.h>
#include "water_network.h"

static Graph g_graph;

Graph *wn_graph(void) { return &g_graph; }

static void free_adjacency(int id) {
    AdjNode *node = g_graph.vertices[id].head;
    while (node) {
        AdjNode *next = node->next;
        free(node);
        node = next;
    }
    g_graph.vertices[id].head = NULL;
}

void wn_destroy_graph(void) {
    for (int i = 0; i < MAX_VERTICES; i++) {
        free_adjacency(i);
        g_graph.vertices[i].in_use = 0;
    }
    for (int e = 0; e < MAX_EDGES; e++) g_graph.edges[e].in_use = 0;
    g_graph.vertex_count = 0;
    g_graph.edge_count = 0;
}

void wn_create_graph(void) { wn_destroy_graph(); }

int wn_vertex_exists(int id) {
    return id >= 0 && id < MAX_VERTICES && g_graph.vertices[id].in_use;
}

int wn_vertex_type(int id) {
    return wn_vertex_exists(id) ? g_graph.vertices[id].type : -1;
}

int wn_vertex_count(void) { return g_graph.vertex_count; }
int wn_edge_count(void) { return g_graph.edge_count; }

int wn_add_vertex(int id, int type) {
    if (id < 0 || id >= MAX_VERTICES || g_graph.vertices[id].in_use) return 0;
    if (type < NODE_RESERVOIR || type > NODE_RESIDENTIAL) return 0;
    g_graph.vertices[id].in_use = 1;
    g_graph.vertices[id].type = type;
    g_graph.vertices[id].head = NULL;
    g_graph.vertex_count++;
    return 1;
}

/* Unlink an edge from its source vertex's adjacency list. */
static void unlink_edge(int edge_id) {
    int src = g_graph.edges[edge_id].src;
    AdjNode **cursor = &g_graph.vertices[src].head;
    while (*cursor) {
        if ((*cursor)->edge_id == edge_id) {
            AdjNode *dead = *cursor;
            *cursor = dead->next;
            free(dead);
            return;
        }
        cursor = &(*cursor)->next;
    }
}

int wn_remove_edge(int edge_id) {
    if (edge_id < 0 || edge_id >= MAX_EDGES || !g_graph.edges[edge_id].in_use) return 0;
    unlink_edge(edge_id);
    g_graph.edges[edge_id].in_use = 0;
    g_graph.edge_count--;
    return 1;
}

int wn_remove_vertex(int id) {
    if (!wn_vertex_exists(id)) return 0;
    /* Remove every pipeline that starts or ends at this vertex. */
    for (int e = 0; e < MAX_EDGES; e++) {
        if (g_graph.edges[e].in_use &&
            (g_graph.edges[e].src == id || g_graph.edges[e].dest == id)) {
            wn_remove_edge(e);
        }
    }
    free_adjacency(id);
    g_graph.vertices[id].in_use = 0;
    g_graph.vertex_count--;
    return 1;
}

int wn_add_edge(int edge_id, int src, int dest, int capacity, int status) {
    if (edge_id < 0 || edge_id >= MAX_EDGES || g_graph.edges[edge_id].in_use) return 0;
    if (!wn_vertex_exists(src) || !wn_vertex_exists(dest) || src == dest) return 0;
    if (status < PIPE_ACTIVE || status > PIPE_REROUTED) return 0;

    AdjNode *node = (AdjNode *)malloc(sizeof(AdjNode));
    if (!node) return 0;
    node->edge_id = edge_id;
    node->dest = dest;
    node->next = g_graph.vertices[src].head;
    g_graph.vertices[src].head = node;

    g_graph.edges[edge_id].in_use = 1;
    g_graph.edges[edge_id].src = src;
    g_graph.edges[edge_id].dest = dest;
    g_graph.edges[edge_id].capacity = capacity;
    g_graph.edges[edge_id].status = status;
    g_graph.edge_count++;
    return 1;
}

int wn_set_edge_status(int edge_id, int status) {
    if (edge_id < 0 || edge_id >= MAX_EDGES || !g_graph.edges[edge_id].in_use) return 0;
    if (status < PIPE_ACTIVE || status > PIPE_REROUTED) return 0;
    g_graph.edges[edge_id].status = status;
    return 1;
}

int wn_get_edge_status(int edge_id) {
    if (edge_id < 0 || edge_id >= MAX_EDGES || !g_graph.edges[edge_id].in_use) return -1;
    return g_graph.edges[edge_id].status;
}

int wn_set_edge_capacity(int edge_id, int capacity) {
    if (edge_id < 0 || edge_id >= MAX_EDGES || !g_graph.edges[edge_id].in_use) return 0;
    g_graph.edges[edge_id].capacity = capacity;
    return 1;
}

int wn_out_degree(int id) {
    if (!wn_vertex_exists(id)) return 0;
    int degree = 0;
    for (AdjNode *n = g_graph.vertices[id].head; n; n = n->next) degree++;
    return degree;
}

int wn_carries_flow(int status) {
    return status == PIPE_ACTIVE || status == PIPE_REROUTED;
}

int wn_usable_for_route(int status) {
    return status == PIPE_ACTIVE || status == PIPE_REROUTED || status == PIPE_STANDBY;
}
