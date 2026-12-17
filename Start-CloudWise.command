#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/miniconda3/bin:$HOME/anaconda3/bin:/opt/anaconda3/bin:/opt/miniconda3/bin:$PATH"
if ! command -v node >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then . "$HOME/.nvm/nvm.sh"; fi
if ! command -v node >/dev/null; then
  echo "Install Node.js LTS from https://nodejs.org/ and reopen this launcher."
  if [ "$(uname)" = Darwin ]; then open https://nodejs.org/; fi
  exit 1
fi
sh restore-config.sh || exit 1
if [ "$(uname)" = Darwin ]; then
 (sleep 2; open http://localhost:3000/login.html) &
fi
exec node server.js
