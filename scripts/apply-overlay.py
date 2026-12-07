#!/usr/bin/env python3
"""Apply the TeteFit overlay to the pinned upstream checkout, without changing the training engine."""
from pathlib import Path
import json
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
up = root / "upstream"
pin = "97f0c91925106f505838e22e7cdc9ce49a323deb"
if not (up / ".git").exists():
    raise SystemExit("Run bash scripts/import-upstream.sh first.")
if subprocess.check_output(["git", "-C", str(up), "rev-parse", "HEAD"], text=True).strip() != pin:
    raise SystemExit("Unexpected upstream revision; review the overlay first.")
edits = {}
def replace(path, old, new):
    p = up / path
    src = edits.get(p, p.read_text(encoding="utf-8"))
    if new in src:
        return
    if src.count(old) != 1:
        raise SystemExit(f"Patch anchor missing or ambiguous: {path}: {old!r}")
    edits[p] = src.replace(old, new, 1)

replace("frontend/src/App.jsx", "import Home from './views/Home.jsx'", "import Home from './views/Home.jsx'\nimport { TeteWeek, TeteAlarms } from './views/TeteFit.jsx'")
replace("frontend/src/App.jsx", '<Route path="/plan" element={<Plan />} />', '<Route path="/tetefit-week" element={<TeteWeek />} />\n      <Route path="/tetefit-alarms" element={<TeteAlarms />} />\n      <Route path="/plan" element={<Plan />} />')
replace("frontend/src/components/TabBar.jsx", "trainer: 'home' }", "trainer: 'home', 'tetefit-week': 'plan', 'tetefit-alarms': 'alarms' }")
replace("frontend/src/components/TabBar.jsx", "label={t('Plan')} onClick={() => switchTab('/plan')}", "label=\"Agenda\" onClick={() => switchTab('/tetefit-week')}")
replace("frontend/src/components/TabBar.jsx", '<Tab active={on(\'library\')} icon="dumbbell" label={t(\'Exercises\')} onClick={() => switchTab(\'/library\')} tour="tab-library" />', '<Tab active={on(\'alarms\')} icon="bell" label="Alarmes" onClick={() => switchTab(\'/tetefit-alarms\')} tour="tab-library" />')
replace("frontend/src/store/useStore.js", "s.lang = detectedLang()\n  s.langAuto = true", "s.lang = 'pt-BR'\n  s.langAuto = false\n  s.theme = 'light'\n  s.body = 'female'")
replace("frontend/src/lib/accent.js", "export const NEW_ACCENT = 'brand'", "export const NEW_ACCENT = 'custom'")
replace("frontend/src/store/useStore.js", "s.accent = NEW_ACCENT\n  return s", "s.accent = NEW_ACCENT\n  s.accentCustom = '#963c65'\n  return s")
replace("frontend/src/views/Home.jsx", "import Icon from '../components/Icon.jsx'", "import Icon from '../components/Icon.jsx'\nimport TeteHomeBanner from '../components/TeteHomeBanner.jsx'")
replace("frontend/src/views/Home.jsx", "{user ? t('Hi {0}', user.name) : 'openGym'}", "{user ? t('Hi {0}', user.name) : 'TeteFit'}")
replace("frontend/src/views/Home.jsx", "    <TrainerNotice />", "    <TeteHomeBanner S={S} routines={todayRoutines} done={!!doneToday} splitDay={splitDay} onToday={onToday} />\n    <TrainerNotice />")
replace("frontend/src/views/Workout.jsx", "return active ? <ActiveWorkout /> : <StartChooser />", "return <div className=\"tf-workout\">{active ? <ActiveWorkout /> : <StartChooser />}</div>")
replace("frontend/src/views/MobileOnboarding.jsx", "{t('openGym Offline has no internet permission. Your training stays on this phone, full stop.')}", "Seus treinos, agenda e histórico ficam somente neste celular. Não é necessário criar uma conta.")
replace("frontend/index.html", "<title>openGym</title>", "<title>TeteFit</title>")
replace("frontend/index.html", "<meta name=\"apple-mobile-web-app-title\" content=\"openGym\">", "<meta name=\"apple-mobile-web-app-title\" content=\"TeteFit\">")
replace("frontend/src/App.jsx", "de.dataset.theme === 'light' ? '#f2f2f7' : '#000000'", "de.dataset.theme === 'light' ? '#fff7fa' : '#000000'")
# Keep Java namespace and custom plugin classes intact. Change only the installable app ID.
replace("frontend/android/app/build.gradle", 'applicationId "ch.duartesantos.opengym"', 'applicationId "com.srtristesad.tetefit"')
for name in ("main", "offline", "debug"):
    p = up / f"frontend/android/app/src/{name}/res/values/strings.xml"
    src = p.read_text(encoding="utf-8")
    edits[p] = src.replace(">openGym Offline<", ">TeteFit<").replace(">openGym Test<", ">TeteFit Teste<").replace(">openGym<", ">TeteFit<")
p = up / "frontend/capacitor.config.json"
cfg = json.loads(p.read_text(encoding="utf-8"))
cfg["appId"] = "com.srtristesad.tetefit"
cfg["appName"] = "TeteFit"
cfg["backgroundColor"] = "#fff7fa"
cfg["android"]["allowMixedContent"] = False
cfg["plugins"]["SplashScreen"]["backgroundColor"] = "#fff7fa"
edits[p] = json.dumps(cfg, indent=2) + "\n"
for p, src in edits.items():
    p.write_text(src, encoding="utf-8")
for src in (root / "overlay").rglob("*"):
    if src.is_file():
        dest = up / src.relative_to(root / "overlay")
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
print("TeteFit overlay applied.")
