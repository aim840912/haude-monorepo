# 管理後台開發指南（Vite + React）

## 📑 目錄

- [快速開始](#-快速開始)
- [專案結構](#-專案結構)
- [開發規範](#-開發規範)
- [API 整合](#-api-整合)
- [品質標準](#-品質標準)

---

## 快速開始

### 5 秒速查

```bash
# 開發前必做
pnpm build  # TypeScript 檢查 + 建置

# 常用指令
pnpm dev    # 啟動開發伺服器 (Vite)
pnpm lint   # ESLint 檢查
```

### 常用指令

```bash
pnpm dev       # 啟動開發伺服器 http://localhost:5174
pnpm build     # TypeScript 檢查 + 生產建置
pnpm lint      # ESLint 程式碼檢查
pnpm preview   # 預覽生產版本
```

### 技術棧

版本以 `package.json` 為準。

| 技術 | 用途 |
|------|------|
| Vite | 建置工具 |
| React | UI 框架 |
| TypeScript | 類型系統 |
| React Router | 路由管理 |
| Tailwind CSS | 樣式框架 |
| Axios | HTTP 客戶端 |
| lucide-react | 圖示庫 |

---

## 專案結構

```
src/
├── components/          # React 元件
│   └── Layout.tsx      # 管理後台布局
├── pages/               # 頁面元件（*Page.tsx）
│   ├── DashboardPage.tsx   # 儀表板
│   ├── ProductsPage.tsx    # 產品管理
│   └── OrdersPage.tsx      # 訂單管理
├── services/            # API 服務層
│   └── api/client.ts   # 共用 Axios 實例（網址與版本見 api-url.ts）
├── hooks/               # 自訂 Hooks
│   ├── useProducts.ts  # 產品資料 Hook
│   └── useOrders.ts    # 訂單資料 Hook
├── utils/               # 工具函數
├── App.tsx              # 應用根元件
├── main.tsx             # 應用入口
└── index.css            # 全域樣式
```

---

## 開發規範

### 新增管理頁

一頁 = 一個資料 hook + `ListPage` + 一個編輯視窗。⛔ 不要複製現有頁面整份來改，照下表組：

| 需要 | 用 | 範例 |
|------|----|------|
| 標題、重新整理、新增鈕、搜尋、表格、載入與錯誤畫面 | `components/ListPage.tsx`（單獨要載入／錯誤畫面：`PageLoading`、`PageError`） | `pages/SchedulesPage.tsx` |
| 編輯視窗的外框與按鈕 | `components/edit/EditModal.tsx`，儲存中會自動停用裡面所有欄位 | `components/ScheduleEditModal.tsx` |
| 欄位 | `components/edit/fields.tsx` + `useFormFields` 的 `bind('欄位名')` | 同上 |
| 有圖片的資料（先建草稿、取消時清理圖片） | `useDraftEditor` + `useEntityEditor` + `EntityImages` | `components/ProductEditModal.tsx` |
| 狀態標籤 | `@haude/client/status-display` | `pages/OrdersPage.tsx` |

- 編輯視窗用 `{editing && <XxxEditModal … />}` 掛載：表單只在掛載時讀一次初始值
- 表單裡的按鈕一律寫 `type="button"`，沒寫的話按下去會送出整張表單

### 路由配置

路由定義在 `src/App.tsx`：React Router 7（`BrowserRouter` + `Routes`），少用的頁面以 `lazyPage()`（`lib/lazy-page.ts`）載入 `pages/*Page.tsx`，
需登入的頁面包在 `ProtectedRoute` 裡。新增頁面照既有的 `lazyPage()` 寫法加一行。⛔ 不要直接用 React 的 `lazy()`：部署後舊分頁會找不到檔案，`lazyPage` 會自動重新載入一次換成新版。

---

## API 整合

### 環境變數

Vite 使用 `import.meta.env.VITE_*`：

```typescript
// ✅ 正確：Vite 環境變數
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'

// ❌ 錯誤：Next.js 語法
const API_URL = process.env.NEXT_PUBLIC_API_URL  // 不支援
```

### .env 檔案

```env
# .env.development
VITE_API_BASE_URL=http://localhost:3001
```

### API 服務

共用 Axios 實例在 `services/api/client.ts`（`services/api.ts` 只是向後相容的 re-export）：

- API 網址由 `services/api/api-url.ts` 決定：正式環境打同網域 `/api/v1`（`vercel.json` 代理到 Render，讓登入 cookie 是第一方）；開發環境讀 `VITE_API_BASE_URL` 直連。⛔ 不要讓正式環境改回直接打 onrender.com，Safari／無痕會登入失敗
- 認證走 **httpOnly cookie**（`withCredentials: true`）；CSRF 由 API 檢查 `Origin` 白名單（`apps/api/src/common/middleware/origin-check.middleware.ts`），前端不送 token
- 401 時自動呼叫 `/auth/refresh`，並重送排隊中的請求
- ⛔ 不要在 admin 用 `localStorage` 存 token 或手動加 `Authorization` header —— 會繞過 httpOnly cookie 機制

### 自訂 Hooks

讀寫 API 一律用 `lib/use-api.ts` 的 `useApiQuery`／`useApiMutation`（底層是 TanStack Query），照 `hooks/useSchedules.ts` 的寫法。
⛔ 不要再用 `useState` + `useEffect` 自己抓資料。型別從 `@haude/types` 匯入。

- 儲存後要更新的列表寫在 `refresh`；`submit()` 不丟例外，回傳 `{ ok, data | error }`，`error` 是可以直接顯示的中文原因
- 儲存失敗**不**重新讀取列表：列表若也失敗，整頁錯誤會蓋掉編輯視窗和輸入內容
- 離開頁面就丟掉快取（`gcTime: 0`，見 `lib/query-client.ts`）：編輯視窗會把整列資料送回去，用舊資料開啟會蓋掉新的
- 搜尋框要先用 `useDebouncedValue` 再放進 `queryKey`：API 每個路由每秒只收 3 次

## 品質標準

### 與 Web 專案的差異

| 項目 | Web (Next.js) | Admin (Vite) |
|------|---------------|--------------|
| 環境變數 | `process.env.NEXT_PUBLIC_*` | `import.meta.env.VITE_*` |
| 路由 | App Router | React Router |
| SSR | 支援 | 不支援（純 SPA） |
| Port | 5173 | 5174 |

### 完成定義

- [ ] TypeScript 類型檢查通過（`pnpm build`）
- [ ] ESLint 無錯誤（`pnpm lint`）
- [ ] API 整合使用 Axios 攔截器
- [ ] 表格元件有 Loading 狀態
- [ ] 錯誤處理有使用者友善的提示

---

## 相關文件

- **專案總覽**：`../../CLAUDE.md`
- **全域規範**：`~/.claude/CLAUDE.md`
- **Web 規範**：`../web/CLAUDE.md`
- **API 規範**：`../api/CLAUDE.md`
