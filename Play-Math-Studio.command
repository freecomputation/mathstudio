#!/bin/zsh
# Finder may start Terminal outside the checkout with a minimal PATH.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

fail() {
  print -ru2 -- "$1"
  if [[ -t 0 ]]; then read -r "?Press Return to close this window."; fi
  exit 1
}

cd -- "${0:A:h}" || fail "Could not open the Math Studio folder."
[[ -f tools/offline.cjs && -f package-lock.json ]] ||
  fail "Keep this launcher inside the Math Studio project folder."
if ! command -v npm >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)' 2>/dev/null; then
  fail "Install Node.js 24 or newer with npm from https://nodejs.org/ and reopen this launcher."
fi

if [[ ! -e node_modules ]]; then
  print "Installing Math Studio dependencies for the first time…"
  npm ci --include=dev --no-audit --no-fund ||
    fail "Installation failed. Check your connection and the npm message above."
elif [[ ! -x node_modules/.bin/vite || ! -x node_modules/.bin/tsc ]]; then
  fail "Some dependencies are missing. Run npm install --include=dev in this folder, then try again."
fi

print "Building Math Studio and opening it in Safari…"
npm run play:mac ||
  fail "Check the message above. If the build finished, open Math-Studio-Local.html in Safari."
print "You can close Terminal. Reopen Math-Studio-Local.html in Safari to play offline."
