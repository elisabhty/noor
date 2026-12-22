#!/bin/bash
# Contrôle de la partie iPhone, sur un Mac avec Xcode. Les images arrivent dans sortie/.
#   ./scripts/ios-check.sh app        compile l'app et les widgets
#   ./scripts/ios-check.sh galerie    dessine tous les widgets, à des dates et des lieux choisis
#   ./scripts/ios-check.sh essai      fait l'accueil dans l'app, pose de vrais widgets, photographie
set -u
mkdir -p sortie/widgets sortie/captures
sign=(ARCHS=arm64 ONLY_ACTIVE_ARCH=YES CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO DEVELOPMENT_TEAM=)
errors() { grep -E "error:|BUILD (SUCCEEDED|FAILED)|TEST (SUCCEEDED|FAILED)" "$1" | sed "s|$PWD/||" | sort -u | head -60; }
limit() { perl -e 'alarm shift; exec @ARGV' "$@"; }

simulator() {
  which xcodegen > /dev/null || brew install --quiet xcodegen
  (cd ios/Checks && xcodegen generate --quiet)
  sim=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
print([x['udid'] for k in sorted(d) for x in d[k] if 'iOS-27-0' in k and x['name']=='iPhone 17'][0])")
  if ! xcrun simctl list devices booted | grep -q "$sim"; then
    # Langue et pays écrits avant le premier démarrage, qui prend plusieurs minutes.
    prefs="$HOME/Library/Developer/CoreSimulator/Devices/$sim/data/Library/Preferences"; mkdir -p "$prefs"
    plutil -create xml1 "$prefs/.GlobalPreferences.plist" 2>/dev/null
    plutil -replace AppleLanguages -json '["fr-FR","en-US"]' "$prefs/.GlobalPreferences.plist"; plutil -replace AppleLocale -string fr_FR "$prefs/.GlobalPreferences.plist"
    xcrun simctl boot "$sim"; limit 900 xcrun simctl bootstatus "$sim" -b | tail -1
    xcrun simctl ui "$sim" appearance dark
  fi
  echo "simulateur $sim prêt à $(date +%H:%M:%S)"
}

case "$1" in
app)
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build "${sign[@]}" build > sortie/app.log 2>&1; ok=$?
  errors sortie/app.log
  grep "warning:" sortie/app.log | grep -E "ios/App/(App|Common|Shared|NoorWidgets)" | sed "s|$PWD/||" | sort -u | head -30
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
essai)
  simulator
  xcrun simctl install "$sim" build/Build/Products/Debug-iphonesimulator/App.app; echo "app installée à $(date +%H:%M:%S)"
  limit 1500 xcodebuild test -project ios/Checks/NoorChecks.xcodeproj -scheme NoorUITests -destination "id=$sim" -derivedDataPath build-checks -resultBundlePath sortie/essai.xcresult -test-timeouts-enabled YES -maximum-test-execution-time-allowance 600 "${sign[@]}" > sortie/essai.log 2>&1
  errors sortie/essai.log; grep -E "CAPTURE|ABSENT|XCTAssert|failed|passed" sortie/essai.log | head -80
  xcrun simctl io "$sim" screenshot sortie/captures/fin.png > /dev/null 2>&1
  xcrun xcresulttool export attachments --path sortie/essai.xcresult --output-path sortie/pieces > /dev/null 2>&1
  python3 - <<'PY'
import json,shutil,os,re
m='sortie/pieces/manifest.json'
if os.path.exists(m):
    for t in json.load(open(m)):
        for a in t.get('attachments',[]):
            n=re.sub(r'_\d+_[0-9A-F-]+(?=\.)','',a.get('suggestedHumanReadableName') or a['exportedFileName'])
            shutil.copy('sortie/pieces/'+a['exportedFileName'],'sortie/captures/'+n)
print('CAPTURE',sorted(os.listdir('sortie/captures')))
PY
  rm -rf sortie/essai.xcresult sortie/pieces
  xcrun simctl spawn "$sim" log show --last 15m --style compact --predicate 'process == "NoorWidgets" OR process == "App"' 2>/dev/null | grep -iE "error|fault|crash" | grep -v "nw_\|boringssl\|WebKit" | head -60 > sortie/journal.txt
  exit 0 ;;
esac
