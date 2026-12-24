#!/bin/sh
# Checks the input maths, then compiles the firmware.
set -e
cd "$(dirname "$0")/.."
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
c++ -std=c++11 -Wall -Wextra -Werror tests/logic_test.cpp -o "$t/logic" && "$t/logic"
arduino-cli compile --fqbn arduino:avr:leonardo --warnings all code/main 2>&1 | grep -E 'code/main/|error|Sketch|Global' | grep -v '^In file'
node cli/test.mjs | tail -1
