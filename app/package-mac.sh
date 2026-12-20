#!/bin/bash
set -euo pipefail
out=${1:-.zwork/packages}
patch=${APP_PATCH:-0}
[[ "$patch" =~ ^(0|[1-9][0-9]{0,7})$ ]]
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
app="$tmp/NewEffects.app"
mkdir -p "$app/Contents/Resources" "$tmp/Brand.iconset"
dotnet publish "$(dirname "$0")/Desktop/Desktop.csproj" -c Release -r osx-arm64 \
  --self-contained true -p:Version="1.0.$patch" -p:PublishSingleFile=true -p:DebugType=None -o "$app/Contents/MacOS"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>NewEffects.Desktop</string>
  <key>CFBundleIdentifier</key><string>com.goldshoot0720.neweffects</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleName</key><string>NewEffects</string>
  <key>CFBundleIconFile</key><string>Brand.icns</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
# Rasterize the theater mark at the pixel sizes required by iconutil.
cat > "$tmp/brand.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 36 36">
 <g transform="translate(2 2)">
  <rect width="32" height="32" rx="8" fill="#5944c6"/>
  <path d="M16 5c0 6.1 4.9 11 11 11-6.1 0-11 4.9-11 11 0-6.1-4.9-11-11-11 6.1 0 11-4.9 11-11Z" fill="white"/>
  <circle cx="16" cy="16" r="2.5" fill="#5944c6"/>
 </g>
</svg>
SVG
sips -s format png "$tmp/brand.svg" --out "$tmp/icon.png" >/dev/null
for n in 16 32 128 256 512; do
  sips -Z "$n" "$tmp/icon.png" --out "$tmp/Brand.iconset/icon_${n}x${n}.png" >/dev/null
  sips -Z "$((n*2))" "$tmp/icon.png" --out "$tmp/Brand.iconset/icon_${n}x${n}@2x.png" >/dev/null
done
iconutil -c icns "$tmp/Brand.iconset" -o "$app/Contents/Resources/Brand.icns"
plutil -replace CFBundleVersion -string "$((patch+1))" "$app/Contents/Info.plist"
plutil -replace CFBundleShortVersionString -string "1.0.$patch" "$app/Contents/Info.plist"
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict "$app"
ditto -c -k --keepParent --norsrc --noextattr "$app" "$out/NewEffects-osx-arm64.zip"
