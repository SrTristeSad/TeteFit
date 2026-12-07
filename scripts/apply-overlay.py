#!/usr/bin/env python3
"""Apply the TeteFit overlay to the pinned upstream checkout, without changing the training engine."""
from pathlib import Path
import json
import shutil
import subprocess
from overlay_patch import migrate_text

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

def restore_original(path, previous, original):
    p = up / path
    src = edits.get(p, p.read_text(encoding="utf-8"))
    if src.count(previous) == 1:
        edits[p] = src.replace(previous, original, 1)
    elif original not in src:
        raise SystemExit(f"Cannot restore original media code: {path}")

def migrate(path, original, target, *legacy):
    p = up / path
    src = edits.get(p, p.read_text(encoding="utf-8"))
    try:
        edits[p] = migrate_text(src, original, target, *legacy)
    except ValueError as exc:
        raise SystemExit(f"Migration failed: {path}: {exc}") from exc

replace("frontend/src/App.jsx", "import Home from './views/Home.jsx'", "import Home from './views/Home.jsx'\nimport { TeteWeek, TeteHome } from './views/TeteFit.jsx'")
replace("frontend/src/App.jsx", '<Route path="/plan" element={<Plan />} />', '<Route path="/tetefit-week" element={<TeteWeek />} />\n      <Route path="/tetefit-alarms" element={<Navigate to="/tetefit-week" replace />} />\n      <Route path="/plan" element={<Plan />} />')
replace("frontend/src/components/TabBar.jsx", "trainer: 'home' }", "trainer: 'home', 'tetefit-week': 'plan', 'tetefit-alarms': 'plan', overview: 'home' }")
replace("frontend/src/components/TabBar.jsx", "label={t('Plan')} onClick={() => switchTab('/plan')}", "label=\"Agenda\" onClick={() => switchTab('/tetefit-week')}")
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
replace("frontend/android/app/src/main/res/values/styles.xml", "<item name=\"android:background\">@drawable/splash</item>", "<item name=\"android:background\">@drawable/tetefit_splash</item>")
replace("frontend/android/app/src/main/res/values/styles.xml", "<item name=\"windowSplashScreenBackground\">#FF0C0E12</item>", "<item name=\"windowSplashScreenBackground\">#FFFFF7FA</item>\n        <item name=\"windowSplashScreenAnimatedIcon\">@drawable/tetefit_icon</item>")
replace("frontend/index.html", "<meta name=\"theme-color\" content=\"#0c0e12\">", "<meta name=\"theme-color\" content=\"#fff7fa\">")
replace("frontend/index.html", "#boot{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#0c0e12;transition:opacity .22s ease-out}", "#boot{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#fff7fa;transition:opacity .22s ease-out}")
replace("frontend/index.html", "#boot.fail div{max-width:340px;font:15px/1.4 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#e6e8ec;text-align:center}", "#boot.fail div{max-width:340px;font:15px/1.4 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#42283b;text-align:center}")
replace("frontend/index.html", "color:#0c0e12;background:#a3e635;border:0", "color:#ffffff;background:#963c65;border:0")
replace("frontend/index.html", "  <svg viewBox=\"80 140 352 250\">\n    <ellipse cx=\"256\" cy=\"372\" rx=\"150\" ry=\"9\"/>\n    <g class=\"db\" fill=\"#a3e635\">\n      <rect class=\"bar\" x=\"80\" y=\"242\" width=\"352\" height=\"28\"/>\n      <rect class=\"pl in\" x=\"131\" y=\"169\" width=\"47\" height=\"174\"/>\n      <rect class=\"pr in\" x=\"334\" y=\"169\" width=\"47\" height=\"174\"/>\n      <rect class=\"pl outer\" x=\"80\" y=\"199\" width=\"36\" height=\"114\"/>\n      <rect class=\"pr outer\" x=\"396\" y=\"199\" width=\"36\" height=\"114\"/>\n    </g>\n  </svg>", "  <svg viewBox=\"0 0 48 48\" aria-hidden=\"true\">\n    <g fill=\"none\" stroke=\"#963c65\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n      <path d=\"M24 40 7 23C-1 14 10 3 19 12l5 5 5-5c9-9 20 2 12 11Z\"/>\n      <path d=\"M9 25h9l4-7 5 13 4-6h8\"/>\n    </g>\n  </svg>")
replace("frontend/src/App.jsx", "<Route path=\"/home\" element={<Home />} />", "<Route path=\"/home\" element={<TeteHome />} />\n      <Route path=\"/overview\" element={<Home />} />")
restore_original("frontend/src/lib/anim-quality.js", "export const DEFAULT_CHOICE = 1080", "export const DEFAULT_CHOICE = 'auto'")
replace("frontend/src/App.jsx", "useTourOffer(setupDone, loadTour)", "useTourOffer(false, loadTour)")
replace("frontend/android/app/src/main/java/ch/duartesantos/opengym/MainActivity.java", "registerPlugin(ReminderSoundPlugin.class);", "registerPlugin(ReminderSoundPlugin.class);\n        registerPlugin(TeteAlarmPlugin.class);")
replace("frontend/android/app/src/main/AndroidManifest.xml", "    </application>", "        <receiver android:name=\".TeteAlarmPlugin$AlarmReceiver\" android:exported=\"false\">\n            <intent-filter>\n                <action android:name=\"android.intent.action.BOOT_COMPLETED\" />\n                <action android:name=\"android.intent.action.MY_PACKAGE_REPLACED\" />\n                <action android:name=\"android.intent.action.TIME_SET\" />\n                <action android:name=\"android.intent.action.TIMEZONE_CHANGED\" />\n                <action android:name=\"android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED\" />\n            </intent-filter>\n        </receiver>\n        <service android:name=\".TeteAlarmPlugin$RingService\" android:exported=\"false\" android:foregroundServiceType=\"mediaPlayback\" />\n    </application>")
replace("frontend/android/app/src/main/AndroidManifest.xml", "<uses-permission android:name=\"android.permission.FOREGROUND_SERVICE\" />", "<uses-permission android:name=\"android.permission.FOREGROUND_SERVICE\" />\n    <uses-permission android:name=\"android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK\" />")
replace("frontend/src/views/Settings.jsx", "        <Row icon=\"image\" iconTint=\"var(--teal)\" title={t('Exercise animations')}>\n          <Segmented className=\"seg-inline\"\n            options={[{ value: 'full', label: t('Full') }, { value: 'mini', label: t('Small') }, { value: 'off', label: t('Hidden') }]}\n            value={S.gifSize === 'mini' || S.gifSize === 'off' ? S.gifSize : 'full'}\n            onChange={v => update(s => { s.gifSize = v })} />\n        </Row>\n        {/* Store apps: how sharp the animations are, from packs this device downloads. Per device,\n            never synced: the profile is not touched (components/Animations.jsx). */}\n        <AnimationQualityRow />", "        <TeteExerciseMediaRow />")
replace("frontend/src/views/Settings.jsx", "        <Row icon=\"figureStrength\" iconTint=\"var(--teal)\" title={t('Exercise drawings')}\n          subtitle={t('Where an exercise is drawn on both figures. Your workouts stay exactly as they are.')}>\n          <Segmented\n            className=\"seg-inline\"\n            options={[{ value: 'male', label: t('Male') }, { value: 'female', label: t('Female') }]}\n            value={figureOf(S)}\n            onChange={v => update(s => { s.exFigure = v })}\n          />\n        </Row>", "        <Row icon=\"image\" iconTint=\"var(--teal)\" title=\"Demonstração dos exercícios\" accessory=\"chevron\" onClick={() => open('workout')} />")
replace("frontend/src/views/Settings.jsx", "import { AnimationQualityRow } from '../components/Animations.jsx'", "import TeteExerciseMediaRow from '../components/TeteExerciseMediaRow.jsx'")
replace("frontend/src/components/Animations.jsx", "const choice = packs.available ? packs.prefs.choice : (packs.prefs.choice === 'still' ? 'still' : 'builtin')", "const choice = packs.available ? 1080 : 'builtin'")
replace("frontend/src/store/useStore.js", "s.gifSize = 'mini'", "s.gifSize = 'full'\n  s.teteFitMediaVersion = 1")
replace("frontend/src/store/useStore.js", "if (!saved.lang) s.lang = detectedLang()\n      return s", "if (!saved.lang) s.lang = detectedLang()\n      if (saved.teteFitMediaVersion !== 1) {\n        s.gifSize = 'full'\n        s.teteFitMediaVersion = 1\n      }\n      return s")
restore_original("frontend/src/lib/anim-packs.js", "choice: 1080, wifiOnly: v?.wifiOnly !== false, offer", "choice: readChoice(v?.choice ?? DEFAULT_CHOICE), wifiOnly: v?.wifiOnly !== false, offer")
restore_original("frontend/src/components/Animations.jsx", "import { tourState } from '../lib/tour.js'\nimport teteVideos from '../lib/tetefit-video-index.json'", "import { tourState } from '../lib/tour.js'")
restore_original("frontend/src/components/Animations.jsx", "  const packs = useAnimPacks()\n  const mode = useStore(s => s.S.exFigure)\n  const builtin = ex?.gif ? gifSrc(ex, figure) : null\n  const video = (mode === 'male' || mode === 'female') ? teteVideos.entries?.[ex?.id]?.[mode] : null\n  if (video) return { still: false, sources: [video, ...(builtin ? [builtin] : [])] }", "  const packs = useAnimPacks()\n  const builtin = ex?.gif ? gifSrc(ex, figure) : null")
restore_original("frontend/src/components/Media.jsx", "  // HD clips are local APK assets. Avoid loading hundreds of MB into the small-clip blob cache.\n  const teteHD = typeof clip === 'string' && clip.startsWith('tetefit-videos/')\n  const clipSrc = useClipInMemory(clip, MOBILE && !teteHD)", "  const clipSrc = useClipInMemory(clip)")
replace("frontend/src/components/Media.jsx", "  const [tried, setTried] = useState({ key: sourcesKey, i: 0 })", "  useEffect(() => { setFailed(null) }, [sourcesKey])\n  const [tried, setTried] = useState({ key: sourcesKey, i: 0 })")
restore_original("frontend/src/components/Media.jsx", "className={'exmedia' + (teteHD ? ' tf-hd-media' : '') + (compact ? ' compact' : '')", "className={'exmedia' + (compact ? ' compact' : '')")
replace("frontend/src/components/Media.jsx", "<video ref={videoRef} className=\"catvid\" src={clipSrc}", "<video key={gif} ref={videoRef} className=\"catvid\" src={clipSrc}")
replace("frontend/src/components/TabBar.jsx", "settings: 'home', checkin: 'home', muscles: 'library'", "settings: 'profile', checkin: 'home', muscles: 'profile'")
replace("frontend/src/components/TabBar.jsx", "label={t('Home')}", "label=\"Início\"")
replace("frontend/src/components/TabBar.jsx", "<span className=\"cir\"><Icon name=\"play\" /></span>", "<span className=\"cir\"><Icon name=\"dumbbell\" /></span>")
replace("frontend/src/components/TabBar.jsx", " : t('Start')}</span>}", " : 'Treino'}</span>}")
replace("frontend/src/components/TabBar.jsx", "label={t('Stats')}", "label=\"Progresso\"")
replace("frontend/src/components/TabBar.jsx", "<Tab active={on('library')} icon=\"dumbbell\" label={t('Exercises')} onClick={() => switchTab('/library')} tour=\"tab-library\" />", "<Tab active={on('profile') || cur === 'library'} icon=\"person\" label=\"Perfil\" onClick={() => switchTab('/settings')} />")
replace("frontend/src/views/Workout.jsx", "      <div style={{ height: 8 }} />\n      {wc.setShortcuts ?", "      {!editing && !cardio && !timed && !compact && !dense && !listed && !working && !busy && (() => {\n        const i = entry.sets.findIndex(s => !s.done)\n        return i >= 0 && !isSideSet(entry.sets[i]) && !entry.sets[i].side ? <Button className=\"tf-finish-set\" variant=\"primary\" icon=\"check\" onClick={() => onToggle(i)}>Concluir série {i + 1}</Button> : null\n      })()}\n      <div style={{ height: 8 }} />\n      {wc.setShortcuts ?")
replace("frontend/src/views/Workout.jsx", "    {/* Kept out of progression: by hand for this session (the ⋯ menu, with its undo right here),", "    {!compact && !dense && !listed && !cardio && !timed && !isPerSide(cfg) && (() => {\n      const sets = entry.sets.filter(s => !isWarmupRow(s) && !isSideSet(s) && !s.side)\n      if (!sets.length || entry.sets.some(s => isSideSet(s) || s.side)) return null\n      const next = sets.find(s => !s.done) || sets.at(-1)\n      const reps = Number.isFinite(next?.r) && next.r > 0 ? next.r : null\n      return <div className=\"tf-set-summary\" aria-label=\"Resumo de séries\">\n        <span><Icon name=\"check\"/><b>{sets.length}</b> {sets.length === 1 ? 'série' : 'séries'}</span>\n        {reps !== null && <span><Icon name=\"dumbbell\"/><b>{reps}</b> {reps === 1 ? 'repetição' : 'repetições'}{sets.some(s => s.r !== reps) ? ' · próxima série' : ''}</span>}\n      </div>\n    })()}\n    {/* Kept out of progression: by hand for this session (the ⋯ menu, with its undo right here),")
replace("frontend/src/views/Settings.jsx", "return <div className=\"narrow\" ref={body}>", "return <div className=\"narrow tf-settings-page\" ref={body}>")
replace("frontend/src/views/Settings.jsx", "return <div className=\"narrow\">\n    <div className=\"sp-nav\">", "return <div className=\"narrow tf-profile\">\n    <div className=\"sp-nav\">")
replace("frontend/src/views/Settings.jsx", "<h1 className=\"sp-root-title\">{t('Settings')}</h1>", "<header className=\"tf-profile-heading\"><div><h1 className=\"sp-root-title\">Meu perfil</h1><p>Seu treino, do seu jeito.</p></div><span className=\"tf-profile-mark\" aria-hidden=\"true\"><Icon name=\"heart\"/></span></header>")
replace("frontend/src/views/Settings.jsx", "      {ROOT_GROUPS.map(g =>", "      <div className=\"tf-profile-shortcuts\" aria-label=\"Acesso rápido\">\n        <button type=\"button\" onClick={() => nav('/library')}><Icon name=\"dumbbell\"/><span>Exercícios</span></button>\n        <button type=\"button\" onClick={() => nav('/history')}><Icon name=\"history\"/><span>Histórico</span></button>\n        <button type=\"button\" onClick={() => nav('/tetefit-week')}><Icon name=\"calendar\"/><span>Agenda</span></button>\n      </div>\n      {ROOT_GROUPS.map(g =>")
replace("frontend/src/views/Settings.jsx", "<div className=\"dim small sp-version\">openGym v{__APP_VERSION__}</div>", "<div className=\"dim small sp-version\">TeteFit · Base openGym v{__APP_VERSION__}</div>")
replace("frontend/src/views/Stats.jsx", "<div className=\"hdr\"><SeasonDeco spot=\"stats-hdr\" /><div><h1>{t('Stats')}</h1><div className=\"sub\">{t('Progress & history')}</div></div>", "<div className=\"hdr tf-progress-heading\"><SeasonDeco spot=\"stats-hdr\" /><div><h1>Meu progresso</h1><div className=\"sub\">Acompanhe sua evolução.</div></div>")
replace("frontend/src/App.jsx", "<Route path=\"/stats\" element={<Stats />} />", "<Route path=\"/stats\" element={<div className=\"tf-progress\"><Stats /></div>} />")
replace("frontend/android/app/src/main/java/ch/duartesantos/opengym/MainActivity.java", "        super.onCreate(savedInstanceState);", "        super.onCreate(savedInstanceState);\n        TeteAlarmPlugin.restore(this);")
replace("frontend/src/components/Media.jsx", "import Icon from './Icon.jsx'", "import Icon from './Icon.jsx'\nimport TeteClipEnhancer from './TeteClipEnhancer.jsx'\nimport { BUILTIN_PX } from '../lib/anim-quality.js'")
migrate("frontend/src/components/Media.jsx", "      {minimizable && (\n        //", "      {teteEnhance && minimizable && !compact && !mini && hasClip && BUILTIN_PX <= 240 && <TeteClipEnhancer key={'filter-' + gif} videoRef={videoRef} source={clipSrc} />}\n      {minimizable && (\n        //", "      {minimizable && !compact && !mini && hasClip && BUILTIN_PX <= 240 && <TeteClipEnhancer key={gif} videoRef={videoRef} source={clipSrc} />}\n      {minimizable && (\n        //", "      {teteEnhance && minimizable && !compact && !mini && hasClip && BUILTIN_PX <= 240 && <TeteClipEnhancer key={gif} videoRef={videoRef} source={clipSrc} />}\n      {minimizable && (\n        //")
replace("frontend/src/components/Media.jsx", "function BuiltinMedia({ ex, id, compact, minimizable, sayAs })", "function BuiltinMedia({ ex, id, compact, minimizable, sayAs, teteEnhance })")
migrate("frontend/src/views/Workout.jsx", "<Media ex={ex} notes={entry.target?.notes} key={entry.id} compact={compact} minimizable sayAs={exSay} />", "<Media ex={ex} notes={entry.target?.notes} key={entry.id} compact={compact} minimizable sayAs={exSay} teteEnhance={!listed && !dense && !compact && !tetePreview} />", "<Media ex={ex} notes={entry.target?.notes} key={entry.id} compact={compact} minimizable sayAs={exSay} teteEnhance={!listed && !dense && !compact} />")
replace("frontend/src/components/Media.jsx", "export function useClipInMemory(src, inApp = MOBILE) {\n  const [url, setUrl] = useState(() => (src && inApp ? clipCache.get(src) || null : src))\n  useEffect(() => {\n    if (!src || !inApp) { setUrl(src); return }\n    let alive = true\n    setUrl(clipCache.get(src) || null)\n    // A read that fails falls back to the URL itself: playing slowly beats not playing.\n    loadClip(src).then(u => { if (alive) setUrl(u) }, () => { if (alive) setUrl(src) })\n    return () => { alive = false }\n  }, [src, inApp])\n  return url\n}", "export function useClipInMemory(src, inApp = MOBILE) {\n  const [entry, setEntry] = useState(() => ({ src, url: src && inApp ? clipCache.get(src) || null : src }))\n  useEffect(() => {\n    if (!src || !inApp) return\n    let alive = true\n    setEntry({ src, url: clipCache.get(src) || null })\n    // A read that fails falls back to the URL itself.\n    loadClip(src).then(u => { if (alive) setEntry({ src, url: u }) }, () => { if (alive) setEntry({ src, url: src }) })\n    return () => { alive = false }\n  }, [src, inApp])\n  // A new exercise must never display the previous exercise while its clip loads.\n  return !src || !inApp ? src : entry.src === src ? entry.url : clipCache.get(src) || null\n}")
replace("frontend/src/views/Workout.jsx", "function ExerciseBlock({ entryIdx, compact, listed, dense, editing,", "function ExerciseBlock({ entryIdx, compact, listed, dense, editing, tetePreview,")
replace("frontend/src/views/Workout.jsx", ") : <ExerciseBlock entryIdx={adjacent[0]}", ") : <ExerciseBlock entryIdx={adjacent[0]} tetePreview")
replace("frontend/src/views/Settings.jsx", "import { confirmBackupImport } from '../components/backup-restore.js'", "import { confirmBackupImport } from '../components/backup-restore.js'\nimport { withWeeklyAlarms } from '../lib/tetefit-alarm-bridge.js'")
replace("frontend/src/views/Settings.jsx", "    const json = JSON.stringify(useStore.getState().S, null, 2)", "    let json\n    try { json = JSON.stringify(await withWeeklyAlarms(useStore.getState().S), null, 2) }\n    catch { toast('Não foi possível incluir os alarmes. Tente exportar novamente.'); return }")
replace("frontend/src/views/Settings.jsx", "try { out = await exportBackupZip(st.S, { fetchOne: signedIn ? fetchToStore : null }) }", "try { out = await exportBackupZip(await withWeeklyAlarms(st.S), { fetchOne: signedIn ? fetchToStore : null }) }")
replace("frontend/src/lib/mobile.js", "import { stateJson } from './state-json.js'", "import { stateJson } from './state-json.js'\nimport { withWeeklyAlarms } from './tetefit-alarm-bridge.js'")
replace("frontend/src/lib/mobile.js", "export async function writeAutoBackup(state) {\n  const day = todayISO()", "export async function writeAutoBackup(state) {\n  try { state = await withWeeklyAlarms(state) } catch (e) { console.warn('Weekly alarms omitted from automatic backup', e) }\n  const day = todayISO()")
replace("frontend/src/components/backup-restore.js", "import { limitsFrom } from '../lib/media-limits.js'", "import { limitsFrom } from '../lib/media-limits.js'\nimport { splitAlarmBackup } from '../lib/tetefit-alarm-backup.mjs'\nimport { restoreWeeklyAlarms } from '../lib/tetefit-alarm-bridge.js'")
replace("frontend/src/components/backup-restore.js", "  const { importConflict, importBackup } = useStore.getState()", "  const { importConflict, importBackup } = useStore.getState()\n  const alarmBackup = splitAlarmBackup(read.state)\n  const alarmNotice = alarmBackup.kind === 'valid' ? '\\nOs alarmes semanais serão substituídos pelos horários do backup.' : ''")
replace("frontend/src/components/backup-restore.js", "    importBackup(read.state, { mergeWith })", "    importBackup(alarmBackup.profile, { mergeWith })")
replace("frontend/src/components/backup-restore.js", "    toast(t('Backup imported'))\n    onDone?.()", "    let message = t('Backup imported')\n    if (alarmBackup.kind === 'invalid') message = 'Treinos importados. Alarmes inválidos no backup; os atuais foram preservados.'\n    if (alarmBackup.kind === 'valid') {\n      try {\n        const outcome = await restoreWeeklyAlarms(alarmBackup.alarms)\n        if (outcome === 'pending') message = 'Backup importado. Autorize os alarmes e notificações na agenda.'\n        else if (outcome === 'unsupported') message = 'Treinos importados. Alarmes semanais disponíveis apenas no Android.'\n        else message = 'Backup e alarmes semanais importados.'\n      } catch { message = 'Treinos importados, mas os alarmes não foram restaurados. Confira a agenda.' }\n    }\n    toast(message)\n    onDone?.()")
replace("frontend/src/components/backup-restore.js", "const conflict = await importConflict(read.state)", "const conflict = await importConflict(alarmBackup.profile)")
replace("frontend/src/components/backup-restore.js", "subtitle: conflict.device\n        ?", "subtitle: (conflict.device\n        ?")
replace("frontend/src/components/backup-restore.js", "          : 'The server has {0} workouts that are not in this backup, logged since it was made or on another device. Replacing deletes them.', n),", "          : 'The server has {0} workouts that are not in this backup, logged since it was made or on another device. Replacing deletes them.', n)) + alarmNotice,")
replace("frontend/src/components/backup-restore.js", "message: t('This replaces all current data with the backup file.'),", "message: t('This replaces all current data with the backup file.') + alarmNotice,")
replace("frontend/android/settings.gradle", "if (file('wear/build.gradle').exists() || file('wear/build.gradle.kts').exists()) {", "if (!providers.gradleProperty('tetefitPhoneOnly').isPresent() && (file('wear/build.gradle').exists() || file('wear/build.gradle.kts').exists())) {")
replace("frontend/android/app/src/main/java/ch/duartesantos/opengym/MainActivity.java", "    @Override\n    protected void onNewIntent(Intent intent) {", "    @Override\n    public void onResume() {\n        super.onResume();\n        TeteAlarmPlugin.resumeIfPending(this);\n    }\n\n    @Override\n    protected void onNewIntent(Intent intent) {")
# Keep Java namespace and custom plugin classes intact. Change only the installable app ID.
replace("frontend/android/app/build.gradle", 'applicationId "ch.duartesantos.opengym"', 'applicationId "com.srtristesad.tetefit"')
migrate("frontend/android/app/build.gradle", "        versionCode 57", "        versionCode 57\n        if (project.hasProperty(\"tetefitVersionCode\")) {\n            versionCode = project.property(\"tetefitVersionCode\").toString().toInteger()\n        }", "        versionCode = project.providers.gradleProperty(\"tetefitVersionCode\").getOrElse(\"57\").toInteger()", "        versionCode (project.findProperty(\"tetefitVersionCode\") ?: \"57\").toInteger()")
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
# Keep original alias classes but give each launcher entry the TeteFit mark.
p = up / "frontend/android/app/src/main/AndroidManifest.xml"
import re
src = edits.get(p, p.read_text(encoding="utf-8"))
src = re.sub(r'android:(icon|roundIcon)="@mipmap/ic_launcher[^"]*"', r'android:\1="@drawable/tetefit_icon"', src)
edits[p] = src
for p, src in edits.items():
    p.write_text(src, encoding="utf-8")
for src in (root / "overlay").rglob("*"):
    if src.is_file():
        dest = up / src.relative_to(root / "overlay")
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
print("TeteFit overlay applied.")
