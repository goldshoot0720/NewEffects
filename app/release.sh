#!/usr/bin/env bash
# Orchestrate the release on the signing Mac. The workflow receives only a patch number.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=goldshoot0720/NewEffects
export GH_REPO="$repo"
sha=${1:-$(git rev-parse HEAD)}
[[ "$sha" =~ ^[a-f0-9]{40}$ ]]
check_main() {
  [[ "$(gh api "repos/$repo/git/ref/heads/main" --jq .object.sha)" == "$sha" ]] ||
    { echo 'The main branch changed. Skipping this release.' >&2; exit 1; }
}
check_main
refs=$(gh api "repos/$repo/git/matching-refs/tags/apps-v1.0." --jq '.[].ref')
last=$(echo "$refs" | sed -n 's@^refs/tags/apps-v1\.0\.\([0-9][0-9]*\)$@\1@p' | sort -n | tail -1)
if [[ -n "$last" ]]; then
  if [[ "$(gh api "repos/$repo/commits/apps-v1.0.$last" --jq .sha)" == "$sha" ]]; then
    echo "Already released apps-v1.0.$last"
    exit 0
  fi
  patch=$((last+1))
else
  patch=0
fi
export APP_PATCH="$patch"
version=1.0.$patch
tag=apps-v$version
echo "Preparing $tag from $sha"
keydir="$HOME/.config/neweffects"
test -s "$keydir/android-release.p12" && test -s "$keydir/password" ||
  { echo "Missing signing key or password in $keydir" >&2; exit 1; }
if [[ -x /opt/homebrew/opt/openjdk@17/bin/java ]]; then
  export PATH="/opt/homebrew/opt/openjdk@17/bin:$PATH"
fi
for tool in dotnet java node gh; do command -v "$tool" >/dev/null; done
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out="$work/packages"
mkdir -p "$out" "$work/source"
# Archive subtrees separately so a sparse signing checkout never fetches the unrelated PV media.
git archive "$sha:app" --prefix=app/ | tar -xf - -C "$work/source"
git archive "$sha:theater" --prefix=theater/ -- '*.js' 'exam/*.webp' 'engagement/*.webp' | tar -xf - -C "$work/source"
# Sign only artifacts built by the release workflow at the exact pushed revision.
run_url=$(gh workflow run native.yml --ref main -f platform=all -f patch="$patch")
echo "$run_url"
run=${run_url##*/}
[[ "$run" =~ ^[0-9]+$ ]]
(
  cd "$work/source"
  node app/library.cjs --native
  node app/native/check.cjs
  dotnet run --project app/Checks/Checks.csproj -c Release
  bash app/package-mac.sh "$out"
  for rid in linux-x64 win-x64; do
    dotnet publish app/Desktop/Desktop.csproj -c Release -r "$rid" --self-contained true \
      -p:DebugType=None -p:Version="$version" -o "$work/$rid"
  done
  COPYFILE_DISABLE=1 tar -C "$work/linux-x64" -czf "$out/NewEffects-linux-x64.tar.gz" .
  (cd "$work/win-x64" && zip -qr "$out/NewEffects-win-x64.zip" . -x '*.pdb')
)
ditto -x -k "$out/NewEffects-osx-arm64.zip" "$work/mac"
codesign --verify --deep --strict "$work/mac/NewEffects.app"
tar -tzf "$out/NewEffects-linux-x64.tar.gz" | grep -Fx './NewEffects.Desktop'
unzip -tq "$out/NewEffects-win-x64.zip"
gh run watch "$run" --interval 20 --exit-status --compact
[[ "$(gh run view "$run" --json headSha --jq .headSha)" == "$sha" ]]
for platform in ios android; do
  gh run download "$run" -n "$platform-native" -D "$work/$platform"
done
cp "$work"/ios/NewEffects-ios-{arm64-unsigned.ipa,simulator-arm64.zip,Xcode.zip} "$out/"
for f in "$out"/NewEffects-ios-*; do unzip -tq "$f"; done
unsigned="$work/android/NewEffects-android-unsigned.apk"
signed="$out/NewEffects-android.apk"
library="$work/source/app/native/Library/library.json"
unzip -p "$unsigned" assets/library.json | cmp - "$library"
unzip -p "$out/NewEffects-ios-arm64-unsigned.ipa" Payload/NewEffects.app/Library/library.json | cmp - "$library"
unzip -p "$out/NewEffects-ios-simulator-arm64.zip" NewEffects.app/Library/library.json | cmp - "$library"
unzip -p "$out/NewEffects-ios-Xcode.zip" native/Library/library.json | cmp - "$library"
# Pin the same Google signing library used by the Gradle plugin.
jar="$HOME/.gradle/caches/modules-2/files-2.1/com.android.tools.build/apksig/8.10.1/f005788487574c7d6ba23dea63bf8cb3a4f164a6/apksig-8.10.1.jar"
if [[ ! -f "$jar" ]]; then
  jar="$work/apksig.jar"
  curl -fsSL --retry 3 https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/8.10.1/apksig-8.10.1.jar -o "$jar"
fi
[[ "$(shasum -a 256 "$jar" | cut -c 1-64)" == c070ed1394629d74641aa0906f60b2ffa1ee77e6366a1f93437f59717b1aeb89 ]]
java -cp "$jar" "$work/source/app/native/android/tools/Sign.java" "$unsigned" "$signed"
unzip -tq "$signed"
(cd "$out" && shasum -a 256 NewEffects-* > SHA256SUMS.txt)
check_main
if gh release view "$tag" --json isDraft,targetCommitish > "$work/existing.json" 2>/dev/null; then
  # Resume our own interrupted draft without replacing an existing published version.
  node -e 'const r=require(process.argv[1]); if(!r.isDraft || r.targetCommitish!==process.argv[2])process.exit(1)' "$work/existing.json" "$sha"
else
  gh release create "$tag" --draft --target "$sha" --title "NewEffects $version · Avalonia 桌面版、原生 Android 與 iOS" \
    --notes-file "$work/source/app/release-notes.md"
fi
gh release upload "$tag" "$out"/* --clobber
gh release view "$tag" --json assets,isDraft,targetCommitish > "$work/remote.json"
node - "$work/remote.json" "$out" "$sha" <<'NODE'
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const [file, dir, commit] = process.argv.slice(2)
const {assets, isDraft, targetCommitish} = require(file)
assert.ok(isDraft)
assert.equal(targetCommitish, commit)
assert.equal(assets.length, 8)
assert.deepEqual(assets.map(a => a.name).sort(), fs.readdirSync(dir).sort())
for (const asset of assets) {
  const bytes = fs.readFileSync(path.join(dir, asset.name))
  assert.equal(asset.size, bytes.length)
  assert.equal(asset.digest, 'sha256:' + require('node:crypto').createHash('sha256').update(bytes).digest('hex'))
  console.log('Verified', asset.name)
}
NODE
check_main
gh release edit "$tag" --draft=false --latest
[[ "$(gh api "repos/$repo/commits/$tag" --jq .sha)" == "$sha" ]]
mkdir -p .zwork/app-build
ditto "$out" ".zwork/app-build/$tag"
gh release view "$tag" --json url --jq .url
