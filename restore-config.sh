#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
for old in "${1:-../CloudWiseAI16}" ../CloudWiseAI15 "../CloudWiseAI 14"; do
  [ -f "$old/.env" ] || continue
  tmp=$(mktemp ./.settings.XXXXXX)
  awk -F= 'NR==FNR {seen[$1]=1;print;next} /^(GROQ_API_KEY|GROQ_MODEL|SMTP_HOST|SMTP_PORT|SMTP_USER|SMTP_PASS|SMTP_FROM)=/ && !seen[$1]++ {print}' .env "$old/.env" > "$tmp"
  mv "$tmp" .env
  if [ -f "$old/backend/.env" ] && [ ! -e backend/.env ]; then cat "$old/backend/.env" > backend/.env; fi
  break
done
