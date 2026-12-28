#!/usr/bin/env bash
# Run the test kit; the suites run side by side. Usage: bash run.sh [engine.js] [full-selector.html] [previous-selector.html for the byte compare]
H=$(dirname "$(realpath "$0")")
E=$(realpath "${1:-$H/../src/engine.js}"); S=$(realpath "${2:-$H/../src/selector-full.html}"); P=${3:+$(realpath "$3")}
M="${PLUGIN_MAIN:-$H/../src/plugin/main.py}"; O=$(mktemp -d); cd "$H"; names=()
r() { local n=$1; shift; names+=("$n"); ( "$@" > "$O/$n" 2>&1; echo "exit $?" >> "$O/$n" ) & while [ "$(jobs -rp | wc -l)" -ge "${JOBS:-6}" ]; do wait -n; done; }
for t in engine apppage allgames fixes322 fallback gamepage v326engine v326b hidden v330 v331video; do r $t timeout 300 node "$t.test.js" "$E"; done
for t in selector selfix v326selector v327scene v327wp v331selector; do r $t env ENG="$E" timeout 300 node "$t.test.js" "$S"; done
r mirror timeout 120 python3 -W ignore mirror_test.py "$M"; r frozen python3 frozen_test.py "$E" "$M"; r serve timeout 120 python3 -W ignore serve_test.py "$M"; r converter timeout 120 python3 -W ignore converter_test.py
[ -n "$P" ] && r compare timeout 300 node compare.test.js "$P" "$S"
wait; bad=0
for n in "${names[@]}"; do printf '%-12s ' "$n"; grep -E 'ALL PASS|FAILED|FAIL:|CRASH' "$O/$n" | tail -6 || true; grep -q 'ALL PASS' "$O/$n" || { bad=1; grep -qE 'FAILED|FAIL:|CRASH' "$O/$n" || { echo "NO RESULT"; tail -4 "$O/$n"; }; }; done
exit $bad
