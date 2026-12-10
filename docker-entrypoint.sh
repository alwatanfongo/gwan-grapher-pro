#!/bin/sh
# Writes the public Supabase configuration from Coolify environment variables.
# Leaves config.js unchanged when the variables are not set.
# Never reads or writes a service-role key.
set -eu
CONFIG=/usr/share/nginx/html/config.js
if [ -n "${SUPABASE_URL:-}" ] && [ -n "${SUPABASE_ANON_KEY:-}" ]; then
  esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
  URL=$(esc "$SUPABASE_URL")
  KEY=$(esc "$SUPABASE_ANON_KEY")
  cat > "$CONFIG" << EOF
window.GWAN_CONFIG = {
  supabaseUrl: "$URL",
  supabaseAnonKey: "$KEY"
};
EOF
  chmod 644 "$CONFIG"
fi
exec nginx -g 'daemon off;'
