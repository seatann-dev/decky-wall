# v3.3.0: puts the chooser (v330_chooser.js) on top of v3.2.7's engine. The wallpaper code itself is not edited:
# tests/frozen_test.py checks that. Usage: python3 v330_engine.py ENGINE.js   (each edit must match exactly once)
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
rep("let settings = load();\n", open(__file__.replace("v330_engine.py", "v330_chooser.js"), encoding="utf-8").read() + "let settings = load();\n")
rep("lwHydrate();\n", "lwHydrate();\nlcBoot();\nlcRegister();\n")
# Quick Access panel: your library on top, instead of the old tile list further down
rep('''    const status = !t ? "No wallpaper baked yet — pick one in the Decky.wall gallery, then reload."''', '''    SP_REACT.useEffect(function () { lcUpdateCheck(); if (LW.state === "ok") lcLoad(); return lcSub(function () { setS({ ...settings }); }); }, []);
    const status = !t ? "No wallpaper yet: choose one from your library."''')
rep('const t = PAYLOAD.type ? _ap.type : "";', 'const t = _ap.type || "";')
rep('title: "Live Wallpaper", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Active wallpaper"', 'title: "Live Wallpaper", children: [...lcPanel(s, defMode, setDefMode), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Active wallpaper"')
i = s.index('SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Pick wallpaper (beta)"')
j = s.index('SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { try { injector.resetAssign(); }')
assert 0 < j - i < 4500; s = s[:i] + s[j:]
rep("onChange: (v) => sync({ pauseInGame: v }) }) })] }));", "onChange: (v) => sync({ pauseInGame: v }) }) }), ...lcMore()] }));")
rep("engine v3.2.7", "engine v3.3.0")
rep("    onDismount() { try {", "    onDismount() { lcUnregister(); try {")
open(p, "w", encoding="utf-8").write(s); print("patched", len(s))
