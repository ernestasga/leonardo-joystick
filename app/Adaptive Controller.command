#!/bin/sh
# Mac: double-click to open the app in Chrome.
cd "$(dirname "$0")" && open -na "Google Chrome" --args --app="file://$(pwd | sed 's/ /%20/g')/index.html"
