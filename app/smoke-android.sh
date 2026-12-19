#!/bin/bash
# Runs only on a disposable GitHub Actions runner. Check activity recreation at both sizes.
set -eu
name="neweffects-$GITHUB_RUN_ID"
image='system-images;android-35;google_apis;x86_64'
tools=$(find "$ANDROID_HOME/cmdline-tools" -type f -name sdkmanager | sort -V | tail -1)
export PATH="$(dirname "$tools"):$ANDROID_HOME/platform-tools:$PATH"
if [[ ! -x "$ANDROID_HOME/emulator/emulator" ]]; then sdkmanager "emulator"; fi
sdkmanager "$image" >/dev/null
echo no | avdmanager create avd -n "$name" -k "$image" -d pixel_6
sudo chgrp "$(id -gn)" /dev/kvm
sudo chmod g+rw /dev/kvm
export ANDROID_SERIAL=emulator-5554
"$ANDROID_HOME/emulator/emulator" -avd "$name" -port 5554 -no-window -no-audio -gpu swiftshader_indirect -no-snapshot -no-boot-anim > "$RUNNER_TEMP/emulator.log" 2>&1 &
emulator=$!
trap 'kill "$emulator" 2>/dev/null || true' EXIT
timeout 220 bash -c 'until [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]]; do sleep 3; done' || {
  tail -50 "$RUNNER_TEMP/emulator.log"
  exit 1
}
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb install packages/NewEffects-android.apk
id=com.goldshoot0720.neweffects
adb shell wm density 320
adb shell wm size 780x1688
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$id"
mkdir -p "$RUNNER_TEMP/screens"
for layout in phone tablet; do
  if [[ "$layout" = tablet ]]; then adb shell wm size 1536x2048; fi
  sleep 10
  adb exec-out screencap -p > "$RUNNER_TEMP/screens/$layout.png"
  adb shell pidof "$id" || { adb logcat -d -b crash | tail -80; exit 1; }
  adb shell dumpsys activity activities | grep -iE '(resumedactivity|mresumed|topResumed).*com[.]goldshoot0720[.]neweffects'
done
