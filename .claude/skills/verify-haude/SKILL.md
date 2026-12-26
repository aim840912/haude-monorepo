---
name: verify-haude
description: 在本機實際跑起來驗證 haude-monorepo 的改動（型別、測試、API、訂單流程、瀏覽器畫面），不碰正式資料庫。Use when 改完 apps/web、apps/admin、apps/api 或 packages/types 要確認真的能用、宣稱完成之前、push 之前，或使用者說「驗證」「測一下」「確認沒壞」。正式站的登入 cookie 檢查用 apps/web 的 `pnpm test:smoke`。
---

# 驗證 haude

目標：看到改動在真的跑起來的網站上生效，而且沒弄壞別的。依改動範圍選下面的檢查，不必每次全跑。

## 選哪些檢查

| 改了什麼 | 要跑 |
|---|---|
| 任何程式碼 | `pnpm type-check`、`pnpm test` |
| `packages/types` | 先 `pnpm --filter @haude/types build`，再加上 `pnpm build` |
| `apps/api` | 加上 `pnpm --filter @haude/api test:e2e`（Prisma 是 mock，不需要 DB） |
| 訂單、庫存、付款、登入 | 加上「訂單流程」 |
| `apps/web` | 加上瀏覽器 e2e，並親眼看改到的頁面 |
| `apps/admin` | 沒有瀏覽器 e2e：開 5174，用 Dev Login 進去看改到的頁面 |
| 依賴、`Dockerfile.api` | 上面的測試都測不出映像問題，照 `CLAUDE.md`「API 卻一直是舊版」那列用 `docker build` 驗收 |

## 啟動

在 repo 根目錄執行；兩個服務都放背景。

```bash
docker compose -f docker-compose.dev.yml up -d
bash .claude/skills/verify-haude/start-api.sh http://localhost:5173
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001 pnpm --filter @haude/web exec next dev -p 5173
pnpm dev:admin   # 只有改 admin 才需要
```

就緒的樣子：`curl -s localhost:3001/health/ready` 回 `"database":"connected"`，而且 `start-api.sh` 沒有印 `REFUSED`（3001 已有別的 API，後面的檢查會打到那一個）。

- **API 用 `start-api.sh` 起，不要用 `pnpm dev`**：腳本把資料庫、寄信、圖片儲存換成本機或假的值，不管 `.env` 寫什麼都不會碰到正式的這三樣（綠界金流沒有隔離，不要在這裡測付款）；也會先補套本機缺的 migration。沒有 `.env` 的新 worktree 也能用，先 `pnpm install`。
- **本機資料庫是空的** → 起 API 時加 `--seed`。不要自己跑 `prisma db seed`：它讀 `.env` 的連線字串，而且會先刪光商品、門市、行程。
- **畫面正常不代表 API 正常**：開發模式下商品 API 失敗時，網頁會悄悄改用假資料。看畫面前先確認 API 就緒。
- **5173 已經有回應，先確認是不是 haude**（`curl -sL localhost:5173 | grep -o '豪德' | head -1`）。別的專案也用這個 port，而 Playwright 會沿用已在跑的伺服器，於是測到別的網站。不是 haude 就別關它，改用 5183：`start-api.sh` 的參數、`next dev -p`、下面的網址三處一起換。API 只收這個來源的寫入請求，不一致會回 403。

## 訂單流程

```bash
node .claude/skills/verify-haude/order-flow.mjs http://localhost:5173
```

真的下一張單再取消，檢查扣庫存、補庫存、重複取消不會補兩次。7 行都要是 `PASS`。

## 瀏覽器 e2e

```bash
cd apps/web && E2E_BASE_URL=http://localhost:5173 npx playwright test --reporter=list --workers=2
```

- 基準（2026-12-26）：47 passed、1 skipped。跳過的是手動除錯用的 `debug-auth`。
- 出現 `Executable doesn't exist` → `npx playwright install chromium webkit`。
- 失敗時先重跑那一支加 `--repeat-each=3`：每次都失敗是真的壞，偶爾失敗要找出不穩定的原因，不要只重跑到過。
- e2e 只涵蓋既有流程。新功能要自己開頁面操作一次並截圖，或補一支測試。

## 收尾

- 停掉自己起的服務，**不要用 `pnpm kill:servers`**：它依 port 清，會連別的專案一起關。
- 回報寫跑了哪些指令和關鍵輸出；沒跑的也要說。
