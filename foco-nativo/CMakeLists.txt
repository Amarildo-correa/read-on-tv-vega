#
# Copyright (c) 2025 Amazon.com, Inc. or its affiliates.  All rights reserved.
# PROPRIETARY/CONFIDENTIAL. USE IS SUBJECT TO LICENSE TERMS.
#
cmake_minimum_required(VERSION 3.22)

project(FocoNativo
        VERSION 1.0
        LANGUAGES CXX C)

set(CMAKE_MODULE_PATH ${CMAKE_BINARY_DIR} ${CMAKE_MODULE_PATH})
set(CMAKE_PREFIX_PATH ${CMAKE_BINARY_DIR} ${CMAKE_PREFIX_PATH})

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

set(HEADERS
  kepler/turbo-modules/FocoNativo.h
  kepler/turbo-modules/Focaveis.h
  kepler/turbo-modules/Sons.h
)
set(SOURCES
  kepler/turbo-modules/FocoNativo.cpp
  kepler/turbo-modules/Focaveis.cpp
  kepler/turbo-modules/Sons.cpp
  kepler/AutoLinkInit.cpp
)

find_package(Apmf REQUIRED)
find_package(Kepler REQUIRED)
find_package(turbomoduleAPI CONFIG REQUIRED)

kepler_add_idl_import_library(
  idl_pkg
  PACKAGES
  com.amazon.kepler.uitoolkit.react
  com.amazon.kepler.uitoolkit.view
  com.amazon.kepler.concurrency
  com.amazon.kepler.audio
  com.amazon.kepler.input.events
  com.amazon.kepler.runtime
)

kepler_add_turbo_module_library(FocoNativo SHARED ${HEADERS} ${SOURCES})

target_link_libraries(FocoNativo PRIVATE idl_pkg)

install(TARGETS FocoNativo)
