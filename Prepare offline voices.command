#!/bin/zsh
set -e
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node tools/offline.mjs
/usr/bin/open "Maeve Offline.html"
