/*
 * Every Drop Matters - Smart Water Distribution Network
 * water_network.h : adjacency-list graph of the distribution network.
 *
 * Vertices are network locations (reservoirs, treatment plants, overhead
 * tanks, neighbourhoods). Directed edges are pipelines; water flows from
 * edge->src to edge->dest.
 */
#ifndef WATER_NETWORK_H
#define WATER_NETWORK_H

#define MAX_VERTICES 128
#define MAX_EDGES 512

typedef enum {
    NODE_RESERVOIR = 0,
    NODE_TREATMENT = 1,
    NODE_TANK = 2,
    NODE_RESIDENTIAL = 3
} NodeType;

typedef enum {
    PIPE_ACTIVE = 0,      /* operational, carrying water            */
    PIPE_LEAKING = 1,     /* damaged, isolated                      */
    PIPE_BLOCKED = 2,     /* obstruction, no flow                   */
    PIPE_MAINTENANCE = 3, /* deliberately taken out of service      */
    PIPE_STANDBY = 4,     /* operational bypass, valve closed       */
    PIPE_REROUTED = 5     /* bypass opened to restore supply        */
} PipeStatus;

/* One entry in a vertex's adjacency list. */
typedef struct AdjNode {
    int edge_id;
    int dest;
    struct AdjNode *next;
} AdjNode;

typedef struct {
    int in_use;
    int type;
    AdjNode *head;
} Vertex;

typedef struct {
    int in_use;
    int src;
    int dest;
    int capacity;
    int status;
} Edge;

typedef struct {
    Vertex vertices[MAX_VERTICES];
    Edge edges[MAX_EDGES];
    int vertex_count;
    int edge_count;
} Graph;

/* Graph lifecycle */
Graph *wn_graph(void);
void wn_create_graph(void);
void wn_destroy_graph(void);

/* Vertices */
int wn_add_vertex(int id, int type);
int wn_remove_vertex(int id);
int wn_vertex_exists(int id);
int wn_vertex_type(int id);
int wn_vertex_count(void);
int wn_out_degree(int id);

/* Edges */
int wn_add_edge(int edge_id, int src, int dest, int capacity, int status);
int wn_remove_edge(int edge_id);
int wn_set_edge_status(int edge_id, int status);
int wn_get_edge_status(int edge_id);
int wn_set_edge_capacity(int edge_id, int capacity);
int wn_edge_count(void);

/* Status helpers */
int wn_carries_flow(int status);    /* ACTIVE or REROUTED               */
int wn_usable_for_route(int status); /* ACTIVE, REROUTED or STANDBY      */

#endif
