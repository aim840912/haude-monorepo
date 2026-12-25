#!/usr/bin/env bash
# Start the API with a local database, no email and no image storage, whatever apps/api/.env contains.
# Variables set here win over .env.
# Usage: bash .claude/skills/verify-haude/start-api.sh [webOrigin]
set -euo pipefail
cd "$(dirname "$0")/../../.."

export DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/haude_dev?schema=public"
export FRONTEND_URL="${1:-http://localhost:5173}"
export NODE_ENV=development ENABLE_DEV_LOGIN=true
# Local-only secret, so a fresh worktree without .env can start too
export JWT_SECRET=verify-haude-local-only-secret-0123456789 JWT_EXPIRES_IN=7d
# Creating or cancelling orders sends real email when a valid key is present
export RESEND_API_KEY=disabled-for-verify
# Image uploads would otherwise land in the production bucket
export SUPABASE_URL=http://127.0.0.1:9 SUPABASE_SERVICE_ROLE_KEY=disabled-for-verify

(cd apps/api && npx prisma migrate deploy)
exec pnpm --filter @haude/api dev
