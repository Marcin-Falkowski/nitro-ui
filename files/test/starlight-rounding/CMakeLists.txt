cmake_minimum_required(VERSION 3.22.1)
project(starlight_rounding_harness LANGUAGES C CXX)

add_subdirectory(../../packages/nitro-ui-layout packages/nitro-ui-layout-build)
add_subdirectory(../../packages/nitro-ui-layout-starlight packages/nitro-ui-layout-starlight-build)

add_executable(starlight_rounding_harness main.cpp)
target_compile_features(starlight_rounding_harness PRIVATE cxx_std_20)
target_link_libraries(starlight_rounding_harness PRIVATE NitroLayoutStarlight NitroLayout)
target_include_directories(starlight_rounding_harness PRIVATE ../../packages/nitro-ui-layout/include)
