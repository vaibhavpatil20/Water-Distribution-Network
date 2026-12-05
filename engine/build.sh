#!/usr/bin/env bash
# Compiles the C graph engine to WebAssembly with Emscripten.
# Output: public/wasm/water_engine.js (WASM embedded as base64, single file).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../public/wasm

EXPORTS='["_malloc","_free","_wn_create_graph","_wn_destroy_graph","_wn_add_vertex","_wn_remove_vertex","_wn_vertex_exists","_wn_vertex_type","_wn_vertex_count","_wn_out_degree","_wn_add_edge","_wn_remove_edge","_wn_set_edge_status","_wn_get_edge_status","_wn_set_edge_capacity","_wn_edge_count","_ga_bfs","_ga_dfs","_ga_get_result","_ga_is_visited","_ga_is_reachable","_ga_find_disconnected","_ga_find_affected","_ga_find_path","_ga_find_alternative_path","_ga_get_path_vertex","_ga_get_path_edge"]'

emcc water_network.c graph_algorithms.c -O2 \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createWaterEngine \
  -s ENVIRONMENT=web \
  -s SINGLE_FILE=1 \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s "EXPORTED_FUNCTIONS=${EXPORTS}" \
  -o ../public/wasm/water_engine.js

echo "Built public/wasm/water_engine.js"
