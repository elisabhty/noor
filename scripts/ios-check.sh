#!/bin/bash
# Contrôle de la partie iPhone, sur un Mac avec Xcode. Les images arrivent dans sortie/.
#   ./scripts/ios-check.sh app        compile l'app et les widgets
#   ./scripts/ios-check.sh galerie    dessine tous les widgets, à des dates et des lieux choisis
#   ./scripts/ios-check.sh simulateur démarre un iPhone, en français (NOOR_IOS=18, 26 ou 27)
#   ./scripts/ios-check.sh lancement  y installe l'app (déjà compilée), la lance, garde une photo et ses données
#   ./scripts/ios-check.sh essai      fait l'accueil dans l'app, pose de vrais widgets, photographie (NOOR_COURT=1 : deux widgets au lieu de huit)
set -u
mkdir -p sortie/widgets sortie/captures
sign=(ARCHS=arm64 ONLY_ACTIVE_ARCH=YES CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO DEVELOPMENT_TEAM=)
errors() { grep -E "error:|BUILD (SUCCEEDED|FAILED)|TEST (SUCCEEDED|FAILED)" "$1" | sed "s|$PWD/||" | sort -u | head -60; }
# limit SECONDES commande… : coupe net une commande bloquée.
limit() {
  local max=$1; shift; "$@" & local pid=$!
  ( sleep "$max"; kill -9 $pid ) > /dev/null 2>&1 & local guard=$!
  wait $pid; local r=$?; { kill $guard; wait $guard; } 2> /dev/null; return $r
}
say() { echo "$(date +%H:%M:%S) $*"; }
# Ce que l'app et les widgets partagent. Tout passe par des fichiers : un tuyau resterait ouvert si on coupe la commande.
shared() {
  local t; t=$(mktemp); limit 60 xcrun simctl get_app_container "$1" com.hormend.noor groups > "$t"; cat "$t"
  plutil -p "$(cut -f2 "$t")/Library/Preferences/group.com.hormend.noor.plist"
}
journal() {
  local t; t=$(mktemp); limit 180 xcrun simctl spawn "$1" log show --last "$2" --style compact --predicate 'process == "App" OR process == "NoorWidgets"' > "$t" 2>&1
  grep -iE "error|fault|crash|noor|capacitor" "$t" | grep -v "nw_\|boringssl\|WebKit" | tail -400 > "$3"
}
SIM="$PWD/sortie/.simulateur"

case "$1" in
app)
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build "${sign[@]}" build > sortie/app.log 2>&1; ok=$?
  errors sortie/app.log
  grep "warning:" sortie/app.log | grep -E "ios/App/(App|Common|Shared|NoorWidgets)" | sed "s|$PWD/||" | sort -u | head -30
  # Les cadres récents doivent être liés en option : sinon l'app planterait au lancement sur un iPhone plus ancien.
  for b in build/Build/Products/Debug-iphonesimulator/App.app/{App,App.debug.dylib,PlugIns/NoorWidgets.appex/NoorWidgets,PlugIns/NoorWidgets.appex/NoorWidgets.debug.dylib}; do
    [ -f "$b" ] && otool -l "$b" | awk -v b="${b##*/}" '/cmd LC_LOAD_(WEAK_)?DYLIB/{c=$2} /name .*(AlarmKit|FoundationModels|ActivityKit|WidgetKit|AppIntents)/{print b, (c ~ /WEAK/ ? "en option" : "obligatoire"), $2}'
  done
  exit $ok ;;
galerie)
  which xcodegen > /dev/null || brew install --quiet xcodegen
  (cd ios/Checks && xcodegen generate --quiet)
  xcodebuild -project ios/Checks/NoorChecks.xcodeproj -scheme NoorGallery -configuration Debug -destination 'platform=macOS,variant=Mac Catalyst' -derivedDataPath build-checks "${sign[@]}" build > sortie/galerie.log 2>&1
  errors sortie/galerie.log
  out="$PWD/sortie/widgets"; app=build-checks/Build/Products/Debug-maccatalyst/NoorGallery.app
  open -n --env NOOR_GALERIE="$out" --stdout "$PWD/sortie/galerie-app.log" --stderr "$PWD/sortie/galerie-err.log" "$app" || echo "open a échoué"
  for i in $(seq 1 60); do [ -f "$out/fini.txt" ] && break; sleep 2; done
  echo "CAPTURE galerie : $(ls "$out" | wc -l) fichiers"; tail -5 sortie/galerie-app.log sortie/galerie-err.log
  if [ ! -f "$out/fini.txt" ]; then
    pid=$(pgrep -x NoorGallery | head -1); echo "processus : ${pid:-aucun}"; [ -n "$pid" ] && sample "$pid" 2 -file sortie/galerie-pile.txt > /dev/null 2>&1
    log show --last 4m --style compact --predicate 'process == "NoorGallery" OR eventMessage CONTAINS "NoorGallery"' 2>/dev/null | tail -60 > sortie/galerie-journal.txt; screencapture -x sortie/ecran.png 2>/dev/null; exit 1
  fi
  pkill -x NoorGallery; exit 0 ;;
simulateur)
  # NOOR_IOS : la version d'iOS voulue (18, 26 ou 27).
  limit 120 xcrun simctl list runtimes | tail -n +2
  sim=$(xcrun simctl list devices available -j | NOOR_IOS="${NOOR_IOS:-27}" python3 -c "
import json,os,sys
d=json.load(sys.stdin)['devices']; v=os.environ['NOOR_IOS']; n='iPhone 16' if v=='18' else 'iPhone 17'
print([x['udid'] for k in sorted(d,reverse=True) for x in d[k] if 'iOS-'+v in k and x['name']==n][0])")
  echo "$sim" > "$SIM"; say "simulateur $sim, iOS ${NOOR_IOS:-27}"
  # Langue, pays et animations réduites, écrits avant le premier démarrage, qui prend plusieurs minutes.
  prefs="$HOME/Library/Developer/CoreSimulator/Devices/$sim/data/Library/Preferences"; mkdir -p "$prefs"
  plutil -create xml1 "$prefs/.GlobalPreferences.plist" 2>/dev/null
  plutil -replace AppleLanguages -json '["fr-FR","en-US"]' "$prefs/.GlobalPreferences.plist"; plutil -replace AppleLocale -string fr_FR "$prefs/.GlobalPreferences.plist"
  plutil -create xml1 "$prefs/com.apple.Accessibility.plist" 2>/dev/null; plutil -replace ReduceMotionEnabled -bool true "$prefs/com.apple.Accessibility.plist"
  limit 300 xcrun simctl boot "$sim"; say "démarrage demandé"
  limit 900 xcrun simctl bootstatus "$sim" -b > sortie/demarrage.txt 2>&1; say "simulateur prêt"
  limit 60 xcrun simctl ui "$sim" appearance dark
  # Le premier démarrage continue en coulisses : on attend que la machine se calme, cinq minutes au plus.
  for i in $(seq 1 20); do load=$(sysctl -n vm.loadavg | awk '{print $2}'); say "charge $load : $(ps -Aceo pcpu,comm -r | sed -n '2,6p' | awk '{printf "%s %s, ", $1, $2}')"; awk "BEGIN{exit !(${load/,/.} < 5)}" && break; sleep 15; done; exit 0 ;;
lancement)
  sim=$(cat "$SIM")
  limit 300 xcrun simctl install "$sim" build/Build/Products/Debug-iphonesimulator/App.app; say "installée ($?)"
  limit 120 xcrun simctl launch "$sim" com.hormend.noor; say "lancée ($?)"
  sleep 30; limit 60 xcrun simctl io "$sim" screenshot sortie/lancement.png; say "photo ($?)"
  shared "$sim" > sortie/lancement.txt 2>&1; say "données"
  journal "$sim" 4m sortie/lancement-journal.txt; say "journal"
  cp ~/Library/Logs/DiagnosticReports/{App,Noor}*.ips sortie/ 2>/dev/null; ls sortie; exit 0 ;;
essai)
  sim=$(cat "$SIM")
  which xcodegen > /dev/null || brew install --quiet xcodegen
  (cd ios/Checks && xcodegen generate --quiet)
  # Les variables TEST_RUNNER_… arrivent à l'essai sans leur préfixe.
  [ -n "${NOOR_COURT:-}" ] && export TEST_RUNNER_NOOR_COURT=1
  limit 2400 xcodebuild test -project ios/Checks/NoorChecks.xcodeproj -scheme NoorUITests -destination "id=$sim" -derivedDataPath build-checks -resultBundlePath sortie/essai.xcresult \
    -collect-test-diagnostics never -parallel-testing-enabled NO -test-timeouts-enabled YES -default-test-execution-time-allowance 1200 -maximum-test-execution-time-allowance 1200 "${sign[@]}" > sortie/essai.log 2>&1; say "essai fini ($?)"
  errors sortie/essai.log; grep -E "ETAPE|XCTAssert|failed|passed" sortie/essai.log | head -120
  limit 60 xcrun simctl io "$sim" screenshot sortie/captures/fin.png > /dev/null 2>&1
  limit 200 xcrun xcresulttool export attachments --path sortie/essai.xcresult --output-path sortie/pieces > /dev/null 2>&1
  python3 - <<'PY'
import json,shutil,os,re
m='sortie/pieces/manifest.json'
if os.path.exists(m):
    for t in json.load(open(m)):
        for a in t.get('attachments',[]):
            n=re.sub(r'_\d+_[0-9A-F-]+(?=\.)','',a.get('suggestedHumanReadableName') or a['exportedFileName'])
            n=re.sub(r'["<>|*?:`\\/\r\n]','',n) # GitHub refuse ces signes dans un nom de fichier
            shutil.copy('sortie/pieces/'+a['exportedFileName'],'sortie/captures/'+n)
print('CAPTURES',len(os.listdir('sortie/captures')))
PY
  rm -rf sortie/essai.xcresult sortie/pieces
  { echo "données partagées :"; shared "$sim"
    echo "rappels programmés :"; find "$HOME/Library/Developer/CoreSimulator/Devices/$sim/data/Library/UserNotifications" -name "*.plist" | while read -r f; do echo "$f"; plutil -p "$f" | head -400; done; } > sortie/donnees.txt 2>&1
  journal "$sim" 30m sortie/journal.txt
  cp ~/Library/Logs/DiagnosticReports/{App,Noor}*.ips sortie/ 2>/dev/null; exit 0 ;;
esac
