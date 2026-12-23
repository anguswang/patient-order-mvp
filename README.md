# patient-order-mvp（住民與醫囑管理系統 MVP）

前後端分離、環境無關（Environment-Agnostic）的住民與醫囑管理系統 MVP，採用 Monorepo 結構：`database/`、`backend/`、`frontend/`。

---

## 1. 快速啟動步驟

### 前置需求
- Node.js 18+ 與 npm
- Docker Desktop（僅用於啟動本機 PostgreSQL）

### Step 1：安裝前後端依賴並確認環境變數
```bash
# 安裝後端依賴
cd backend && npm install && cp -n .env.example .env && cd ..

# 安裝前端依賴
cd frontend && npm install && cp -n .env.example .env && cd ..
```

### Step 2：啟動本機 PostgreSQL（首次啟動會自動建表與寫入 5 位住民與範例醫囑）
```bash
docker compose up -d
```

### Step 3：一鍵啟動前後端開發伺服器
```bash
./start.sh
```
- Backend API：`http://localhost:3000`
- Frontend UI：`http://localhost:5173`
- 按 `Ctrl + C` 時，`start.sh` 會透過 `trap` 捕捉 `EXIT INT TERM` 訊號並一併停止前後端程序。

> 如需重置本機測試資料，可執行 `docker compose down -v && docker compose up -d`。

---

## 2. RESTful API 契約

| Method | Endpoint | 預留權限 | 說明 |
| --- | --- | --- | --- |
| `GET` | `/api/patients` | `patient:read` | 取得所有住民列表 |
| `GET` | `/api/patients/:patientId/orders` | `order:read` | 取得指定住民的所有醫囑（`created_at DESC`） |
| `POST` | `/api/patients/:patientId/orders` | `order:create` | 為指定住民新增醫囑（驗證 `message` 非空與 `patientId` 存在） |
| `PUT` | `/api/orders/:orderId` | `order:edit` | 編輯指定醫囑內容並更新 `updated_at` |

---

## 3. 架構決策理由

### 3.1 為何選擇 PostgreSQL 而非 MongoDB
- **強一致性與外鍵約束**：醫療照護場景中的「住民」與「醫囑」屬於高度結構化關聯資料，不允許出現孤兒醫囑（指向不存在的住民）或部分寫入失敗的髒資料。PostgreSQL 原生支援 ACID 交易與 `FOREIGN KEY` 約束，能在資料庫層級直接守住資料完整性。
- **查詢與報表擴充性**：未來若需串接交班紀錄、用藥統計或時間區間稽核，關聯式 SQL 與 B-Tree 索引具備更穩定的執行計畫與可預測效能。

### 3.2 為何將 `OrderId` 改為 `1:N`，並建立 `(patient_id, created_at DESC)` 複合索引
- **1:N 正規化關聯**：原題將 `OrderId` 放在 `patients` 表上會限制每位住民只能關聯單筆醫囑（或被迫存成陣列失去外鍵保護）。改由 `orders.patient_id REFERENCES patients(id)` 建立標準一對多關聯，一位住民可自然擁有多筆歷史與現行醫囑。
- **單一複合索引設計（不另建單一 `patient_id` 索引）**：
  ```sql
  CREATE INDEX idx_orders_patient_created_at ON orders (patient_id, created_at DESC);
  ```
  1. **最左前綴原則（Leftmost Prefix）**：索引以 `patient_id` 為最左欄位，已同時涵蓋單純的 `WHERE patient_id = $1` 查詢，避免重複建立單欄索引而拖慢 `INSERT` / `UPDATE` 寫入效能。
  2. **免記憶體排序與雙向掃描**：列表查詢使用 `WHERE patient_id = $1 ORDER BY created_at DESC`，可直接沿索引順序讀取而免去 Sort 步驟；此外 PostgreSQL B-Tree 支援雙向掃描，未來若需改為 `ORDER BY created_at ASC` 亦可反向掃描不觸發排序。

### 3.3 環境無關設計（Environment-Agnostic）
- **配置與程式解耦**：後端透過 `backend/.env` 管理 `PORT`、`DATABASE_URL`、`CORS_ORIGIN`；前端透過 `frontend/.env` 管理 `VITE_API_URL`。程式碼本身不寫死任何本機或雲端位址。
- **雲端 SSL 自動判斷**：`backend/src/db/pool.js` 檢查 `DATABASE_URL` 是否包含 `sslmode=require` 或 `neon.tech`，自動啟用 SSL 連線，未來切換至 Neon、GCP Cloud SQL 或 AWS RDS 時無須修改程式碼。
- **Docker 單純化**：`docker-compose.yml` 僅管理本機 PostgreSQL，前後端在本機直接以 `npm run dev` 開發，保持最快熱重載與最直白除錯體驗。

### 3.4 第二層預留的 Auth / RBAC 雙關卡規劃
- **第一關：`backend/src/middlewares/authMiddleware.js`（Authentication，401）**
  掛載於 `/api` 前綴，負責驗證 Token/Session 並解析掛載 `req.user`（失敗回 401）。MVP 階段暫不阻擋測試，並注入一致的模擬使用者物件。
- **第二關：`backend/src/middlewares/rbacMiddleware.js`（Authorization，403）**
  提供宣告式 `requirePermission(permission)` 掛載於各支路由（如 `patient:read`、`order:read`、`order:create`、`order:edit`），未來啟用正式權限比對時，權限不足即回傳 403，且不需改動任何 Controller 或 Service。
