cmake_minimum_required(VERSION 3.22.1)
project(StarlightHarness C CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(REPO "${CMAKE_CURRENT_SOURCE_DIR}/../..")
add_subdirectory(${REPO}/packages/nitro-ui-layout layout)
add_subdirectory(${REPO}/packages/nitro-ui-layout-starlight starlight)
add_executable(harness main.cpp)
target_include_directories(harness PRIVATE
  ${REPO}/packages/nitro-ui-layout-starlight/Sources
  ${REPO}/packages/nitro-ui-layout-starlight/Generated
  ${REPO}/packages/nitro-ui-layout-starlight/lynx)
target_link_libraries(harness PRIVATE NitroLayoutStarlight)
