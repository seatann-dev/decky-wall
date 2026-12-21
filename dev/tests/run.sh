#!/usr/bin/env bash
# Run the test kit. Usage: bash run.sh [engine.js] [full-selector.html] [previous-selector.html for the byte compare]
H=$(dirname "$(realpath "$0")")
E=$(realpath "${1:-$H/../src/engine.js}"); S=$(realpath "${2:-$H/../src/selector-full.html}"); P=${3:+$(realpath "$3")}
cd "$H"
for t in engine apppage allgames fixes322 fallback gamepage v326engine v326b hidden; do
  printf '%-10s ' "$t"; timeout 300 node "$t.test.js" "$E" 2>&1 | grep -E 'ALL PASS|FAILED|CRASH|FAIL:' | tail -4
done
printf '%-10s ' selector; ENG="$E" timeout 300 node selector.test.js "$S" 2>&1 | grep -E 'ALL PASS|FAILED|FAIL:' | tail -4
for t in selfix v326selector v327scene v327wp; do printf '%-10s ' $t; ENG="$E" timeout 300 node $t.test.js "$S" 2>&1 | grep -E 'ALL PASS|FAILED|FAIL:' | tail -4; done
printf '%-10s ' mirror; timeout 120 python3 -W ignore mirror_test.py "${PLUGIN_MAIN:-$H/../src/plugin/main.py}" 2>&1 | grep -E 'ALL PASS|FAILED' | tail -2
[ -n "$P" ] && { printf '%-10s ' compare; timeout 300 node compare.test.js "$P" "$S" 2>&1 | grep -E 'ALL PASS|FAILED|FAIL:|CRASH' | tail -6; }
exit 0
