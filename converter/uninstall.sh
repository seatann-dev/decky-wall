#!/bin/sh
# Removes the converter, its private copy of Wallpaper Engine and its Proton folder. Your converted videos stay.
set -eu
data="${XDG_DATA_HOME:-$HOME/.local/share}"
rm -f "$data/applications/decky-wall-scene-converter.desktop"
rm -rf "$HOME/.local/share/decky-wall-converter"
echo "Removed. Your videos are still in $HOME/Videos/Decky.wall scenes"
