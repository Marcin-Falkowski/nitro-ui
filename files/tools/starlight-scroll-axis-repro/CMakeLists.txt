cmake_minimum_required(VERSION 3.22.1)
project(starlight_scroll_axis_repro LANGUAGES C CXX)

add_subdirectory(${CMAKE_CURRENT_LIST_DIR}/../../packages/nitro-ui-layout packages/nitro-ui-layout-build)
add_subdirectory(${CMAKE_CURRENT_LIST_DIR}/../../packages/nitro-ui-layout-starlight packages/nitro-ui-layout-starlight-build)

add_executable(starlight_scroll_axis_repro main.cpp)
target_compile_features(starlight_scroll_axis_repro PRIVATE cxx_std_20)
target_link_libraries(starlight_scroll_axis_repro PRIVATE NitroLayoutStarlight)
