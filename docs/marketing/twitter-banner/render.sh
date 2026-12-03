#!/bin/zsh
# Renders index.html to banner.png (1500x500) and banner@2x.png (3000x1000).
# cheetah-lines-tinted.jpg is public/art/cheetah-lines.jpg printed orange on cream with the hero's levels [0.25, 0.9]:
#   ffmpeg -i ../../public/art/cheetah-lines.jpg -vf "format=gray,format=rgb24,lutrgb=r='243+(255-243)*A':g='240+(90-240)*A':b='232+(11-232)*A'" -q:v 2 cheetah-lines-tinted.jpg
#   where A is (1-clip((val/255-0.25)/0.65,0,1)).
cd "${0:A:h}"
C=~/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell
"$C" --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=1500,500 --virtual-time-budget=4000 --screenshot="$PWD/banner.png" "file://$PWD/index.html" >/dev/null 2>&1
"$C" --headless --hide-scrollbars --force-device-scale-factor=2 --window-size=1500,500 --virtual-time-budget=4000 --screenshot="$PWD/banner@2x.png" "file://$PWD/index.html" >/dev/null 2>&1
ls -la banner*.png
