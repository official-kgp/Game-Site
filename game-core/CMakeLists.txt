cmake_minimum_required(VERSION 3.20)
project(kgp_game_core LANGUAGES CXX)

add_executable(game_core src/game_core.cpp)
target_compile_features(game_core PRIVATE cxx_std_17)
target_compile_options(game_core PRIVATE -O3 -Wall -Wextra -Wpedantic)

set(WASM_OUTPUT_DIR "${CMAKE_CURRENT_LIST_DIR}/../client/public/wasm")
file(MAKE_DIRECTORY "${WASM_OUTPUT_DIR}")
set_target_properties(game_core PROPERTIES
  SUFFIX ".js"
  RUNTIME_OUTPUT_DIRECTORY "${WASM_OUTPUT_DIR}"
)

target_link_options(game_core PRIVATE
  "--bind"
  "-sMODULARIZE=1"
  "-sEXPORT_ES6=1"
  "-sEXPORT_NAME=createGameCore"
  "-sENVIRONMENT=web,node"
  "-sALLOW_MEMORY_GROWTH=1"
  "-sNO_EXIT_RUNTIME=1"
  "-sASSERTIONS=0"
)
