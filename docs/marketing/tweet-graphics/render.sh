#!/bin/zsh
# Renders every card in index.html to out/<name>.png at 3200x1800.
cd "${0:A:h}"
C=~/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell
names=(${(f)"$(grep -o 'data-name="[^"]*"' index.html | cut -d'"' -f2)"})
i=1
for n in $names; do
  "$C" --headless --hide-scrollbars --force-device-scale-factor=2 --window-size=1600,900 --virtual-time-budget=6000 --screenshot="out/$n.png" "file://$PWD/index.html?only=$i" >/dev/null 2>&1
  i=$((i+1))
done
ls out
