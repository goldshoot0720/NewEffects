#!/bin/bash
# Runs only on a disposable GitHub Actions runner. Check activity recreation at both sizes.
set -eu
name="neweffects-$GITHUB_RUN_ID"
image='system-images;android-35;google_apis;x86_64'
tools=$(find "$ANDROID_HOME/cmdline-tools" -type f -name sdkmanager | sort -V | tail -1)
export PATH="$(dirname "$tools"):$ANDROID_HOME/platform-tools:$PATH"
if [[ ! -x "$ANDROID_HOME/emulator/emulator" ]]; then sdkmanager "emulator"; fi
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
sdkmanager "$image" >/dev/null
echo no | avdmanager create avd -n "$name" -k "$image" -d pixel_6 -p "$ANDROID_AVD_HOME/$name.avd"
if [[ ! -f "$ANDROID_AVD_HOME/$name.ini" ]]; then
  # Newer command line tools may put the descriptor under the XDG config directory.
  descriptor=$(find "$HOME" -name "$name.ini" -print -quit)
  cp "$descriptor" "$ANDROID_AVD_HOME/$name.ini"
fi
"$ANDROID_HOME/emulator/emulator" -list-avds | grep -Fx "$name"
sudo chgrp "$(id -gn)" /dev/kvm
sudo chmod g+rw /dev/kvm
export ANDROID_SERIAL=emulator-5554
"$ANDROID_HOME/emulator/emulator" -avd "$name" -port 5554 -no-window -no-audio -gpu swiftshader -no-snapshot -no-boot-anim > "$RUNNER_TEMP/emulator.log" 2>&1 &
emulator=$!
trap 'kill "$emulator" 2>/dev/null || true' EXIT
for i in {1..80}; do
  kill -0 "$emulator" 2>/dev/null || break
  if [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]]; then break; fi
  sleep 3
done
if [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" != 1 ]]; then
  tail -50 "$RUNNER_TEMP/emulator.log"
  exit 1
fi
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
apk=packages/NewEffects-android.apk
aapt=$(find "$ANDROID_HOME/build-tools" -type f -name aapt | sort -V | tail -1)
"$aapt" dump badging "$apk" > "$RUNNER_TEMP/badging.txt"
grep -E "^(package|launchable-activity|native-code):" "$RUNNER_TEMP/badging.txt"
id=$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" "$RUNNER_TEMP/badging.txt")
activity=$(sed -n "s/^launchable-activity: name='\([^']*\)'.*/\1/p" "$RUNNER_TEMP/badging.txt")
test -n "$id" && test -n "$activity"
adb install -r -t "$apk"
adb shell pm path "$id"
adb shell wm density 320
adb shell wm size 780x1688
adb shell am start -W -n "$id/$activity"
mkdir -p "$RUNNER_TEMP/screens"
for layout in phone tablet; do
  if [[ "$layout" = tablet ]]; then adb shell wm size 1536x2048; fi
  sleep 10
  adb exec-out screencap -p > "$RUNNER_TEMP/screens/$layout.png"
  adb shell pidof "$id" || { adb logcat -d -b crash | tail -80; exit 1; }
  adb shell dumpsys activity activities | grep -iE '(resumedactivity|mresumed|topResumed)' | grep -F "$id"
done
if [[ "$id" = com.goldshoot0720.neweffects.nativeapp ]]; then
  python3 app/native/android/smoke.py
fi
