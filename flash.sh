#!/bin/sh
# Builds the firmware and puts it on the connected Leonardo. To restore a backup: ./flash.sh backup/<name>-flash.hex
set -e
cd "$(dirname "$0")"
port=$(arduino-cli board list | awk '/arduino:avr:leonardo/ {print $1; exit}')
[ -n "$port" ] || { echo "No Leonardo found. Check the USB cable."; exit 1; }
if [ -n "$1" ]; then arduino-cli upload --fqbn arduino:avr:leonardo -p "$port" -i "$1"
else arduino-cli compile --clean --fqbn arduino:avr:leonardo --build-property 'build.usb_product="Adaptive Controller"' -u -p "$port" code/main; fi
echo "Done."
