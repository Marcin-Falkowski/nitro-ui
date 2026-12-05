cmake_minimum_required(VERSION 3.22)
project(StarlightRoundingHarness LANGUAGES C CXX)

add_executable(rounding_harness rounding_harness.cpp)
target_compile_features(rounding_harness PRIVATE cxx_std_20)

target_include_directories(rounding_harness PRIVATE
  ../../packages/nitro-ui-layout/include
  ../../packages/nitro-ui-layout-starlight/Sources
)

target_sources(rounding_harness PRIVATE
  ../../packages/nitro-ui-layout-starlight/Sources/Node.cpp
  ../../packages/nitro-ui-layout-starlight/Sources/Style.cpp
)
