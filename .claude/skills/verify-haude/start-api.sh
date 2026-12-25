#!/usr/bin/env bash
# Start the API with a local database, no email and no image storage, whatever apps/api/.env contains.
# Variables set here win over .env.
# Usage: bash .claude/skills/verify-haude/start-api.sh [webOrigin] [--seed]
# --seed deletes and recreates the LOCAL sample data (products, tours, locations).
set -euo pipefail
cd "$(dirname "$0")/../../.."

# An API already on 3001 may use the real .env; checks would silently hit that one
if curl -s -m 3 -o /dev/null http://localhost:3001/health; then
  echo "REFUSED: something already answers on port 3001. Stop it first." >&2
  exit 1
fi

export DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/haude_dev?schema=public"
export FRONTEND_URL="${1:-http://localhost:5173}"
export PORT=3001 NODE_ENV=development ENABLE_DEV_LOGIN=true
# Local-only secret, so a fresh worktree without .env can start too
export JWT_SECRET=verify-haude-local-only-secret-0123456789 JWT_EXPIRES_IN=7d
# Creating or cancelling orders sends real email when a valid key is present
export RESEND_API_KEY=disabled-for-verify
# Image uploads would otherwise land in the production bucket
export SUPABASE_URL=http://127.0.0.1:9 SUPABASE_SERVICE_ROLE_KEY=disabled-for-verify

# postinstall skips client generation when DATABASE_URL is unset (fresh worktree)
(cd apps/api && npx prisma generate && npx prisma migrate deploy)
if [ "${2:-}" = "--seed" ]; then (cd apps/api && npx ts-node prisma/seed.ts); fi
[ -d packages/types/dist ] || pnpm --filter @haude/types build
exec pnpm --filter @haude/api dev
