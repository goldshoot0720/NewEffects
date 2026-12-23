#!/usr/bin/env bash
# Run on a Mac with Xcode and XcodeGen. Keep the generated project and resources together.
set -euo pipefail
cd "$(dirname "$0")"
out="$(cd ../../.. && pwd)/packages"
mkdir -p "$out"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
patch=${APP_PATCH:-0}
[[ "$patch" =~ ^(0|[1-9][0-9]{0,7})$ ]]
# Use a copy for substituted settings so local builds leave tracked files unchanged.
spec="release-$$.yml"
trap 'rm -rf "$work"; rm -f "$spec"' EXIT
sed -e "s/MARKETING_VERSION:.*/MARKETING_VERSION: \"1.0.$patch\"/" \
    -e "s/CURRENT_PROJECT_VERSION:.*/CURRENT_PROJECT_VERSION: \"$((patch+1))\"/" project.yml > "$spec"
xcodegen generate --spec "$spec"
rm -f "$spec"
trap 'rm -rf "$work"' EXIT
for sdk in iphonesimulator iphoneos; do
  destination="generic/platform=iOS"
  archs=arm64
  if [[ "$sdk" = iphonesimulator ]]; then
    destination+=" Simulator"
    archs="arm64 x86_64"
  fi
  xcodebuild -quiet -project NewEffects.xcodeproj -scheme NewEffects \
    -configuration Release -derivedDataPath "$work" -sdk "$sdk" -destination "$destination" \
    ARCHS="$archs" ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build
  bundle="$work/Build/Products/Release-$sdk/NewEffects.app"
  test -s "$bundle/Library/library.json"
  test -s "$bundle/PrivacyInfo.xcprivacy"
  xcrun vtool -show-build "$bundle/NewEffects"
  if [[ "$sdk" = iphonesimulator ]]; then
    xcrun lipo -verify_arch arm64 x86_64 "$bundle/NewEffects"
    codesign --force --sign - "$bundle"
    codesign --verify --strict "$bundle"
    ditto -c -k --keepParent --norsrc --noextattr "$bundle" "$out/NewEffects-ios-simulator-arm64.zip"
  else
    mkdir -p "$work/Payload"
    ditto "$bundle" "$work/Payload/NewEffects.app"
    ditto -c -k --keepParent --norsrc --noextattr "$work/Payload" "$out/NewEffects-ios-arm64-unsigned.ipa"
  fi
done
cd ../..
# Preserve relative paths in the Xcode project. Do not ship local workspace metadata.
zip -qr "$out/NewEffects-ios-Xcode.zip" native/ios/{NewEffects.swift,PrivacyInfo.xcprivacy,NewEffects.xcodeproj} \
  native/Library iOS/Assets.xcassets README.md -x '*/xcuserdata/*' '*/.DS_Store' '*/._*'
