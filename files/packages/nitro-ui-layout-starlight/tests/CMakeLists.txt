cmake_minimum_required(VERSION 3.22.1)
project(NitroLayoutStarlightRegression LANGUAGES C CXX)

add_subdirectory(.. starlight)

add_executable(rendered_frame_regression rendered_frame_regression.cpp)
target_compile_features(rendered_frame_regression PRIVATE cxx_std_20)
target_link_libraries(rendered_frame_regression PRIVATE NitroLayoutStarlight)
