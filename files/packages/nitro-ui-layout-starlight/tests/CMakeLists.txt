cmake_minimum_required(VERSION 3.22.1)
project(StarlightRoundingHarness LANGUAGES C CXX)

add_subdirectory(.. starlight)

add_executable(rounding_harness rounding_harness.cpp)
target_compile_features(rounding_harness PRIVATE cxx_std_20)
target_link_libraries(rounding_harness PRIVATE NitroLayoutStarlight)
target_include_directories(rounding_harness PRIVATE ../../nitro-ui-layout/include)
