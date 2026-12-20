#!/usr/bin/env bash
set -euo pipefail
device=$(xcrun simctl list devices available -j | jq -er '[.devices | to_entries[] | select(.key | contains("iOS")) | .value[] | select(.name | startswith("iPhone"))][0].udid')
xcrun simctl bootstatus "$device" -b
ditto -x -k packages/NewEffects-ios-simulator-arm64.zip "$RUNNER_TEMP/test"
xcrun simctl install "$device" "$RUNNER_TEMP/test/NewEffects.app"
id=com.goldshoot0720.neweffects.nativeapp
log="$RUNNER_TEMP/launch.log"
xcrun simctl launch --console "$device" "$id" > "$log" 2>&1 &
process=$!
for attempt in {1..50}; do
  grep -q 'NewEffects native library ready' "$log" && break
  kill -0 "$process" 2>/dev/null || break
  sleep 3
done
sleep 4
tail -50 "$log"
xcrun simctl io "$device" screenshot "$RUNNER_TEMP/home.png"
kill -0 "$process"
grep -q 'NewEffects native library ready' "$log"
xcrun simctl terminate "$device" "$id"
