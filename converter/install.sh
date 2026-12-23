#!/bin/sh
# Installs the Decky.wall Scene Converter for this user: no sudo, no download. Run it again to update.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
data="${XDG_DATA_HOME:-$HOME/.local/share}"
app="$HOME/.local/share/decky-wall-converter/app"
mkdir -p "$app" "$data/applications"
for f in scene_converter.py we_tex.py uninstall.sh; do cp "$here/$f" "$app/$f"; done
cat > "$data/applications/decky-wall-scene-converter.desktop" <<END
[Desktop Entry]
Type=Application
Name=Decky.wall Scene Converter (experimental)
Comment=Turn your Wallpaper Engine scenes into videos for Live Wallpaper
Exec=python3 -B "$app/scene_converter.py" --pause
Terminal=true
Icon=video-x-generic
Categories=Utility;
Keywords=wallpaper;scene;steam;decky;
END
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$data/applications" >/dev/null 2>&1 || true
echo "Installed. In Desktop Mode, open \"Decky.wall Scene Converter (experimental)\" from the app menu."
