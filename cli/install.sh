#!/bin/sh
set -eu
version=1.0.5
package="neweffects-cli-$version.tgz"
source="https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/$package"
if [ "${1:-}" = --local ]; then source="$(cd "$(dirname "$0")" && pwd)/$package"; fi
if ! command -v npm >/dev/null || ! node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20 || (a===20 && b>=3) ? 0 : 1)"; then
  echo "Install Node.js 20.3 or later with npm." >&2
  exit 1
fi
prefix=${NPM_CONFIG_PREFIX:-"$HOME/.local"}
npm install -g --prefix "$prefix" --allow-remote=root --ignore-scripts "$source"
if [ "$("$prefix/bin/neweffects" --version)" != "$version" ]; then
  echo "NewEffects version check failed." >&2
  exit 1
fi
if [ "$(command -v neweffects || true)" = "$prefix/bin/neweffects" ]; then
  echo "NewEffects $version installed. Run neweffects to start."
else
  echo "NewEffects $version installed. Run $prefix/bin/neweffects to start."
  echo "To use neweffects in this terminal, run the line below. For future terminals add it to ~/.zshrc or ~/.bashrc."
  printf 'export PATH="%s/bin:$PATH"\n' "$prefix"
fi
command -v ffplay >/dev/null || echo "Install FFmpeg with ffplay before playing audio."
