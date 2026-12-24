# patient-order-mvp（住民與醫囑管理系統 MVP）

前後端分離、環境無關（Environment-Agnostic）的住民與醫囑管理系統 MVP，採用 Monorepo 結構：`database/`、`backend/`、`frontend/`。

> **安全提醒**：本專案為單機無登入展示環境，所有服務預設僅綁定本機回環位址（`127.0.0.1`），**僅限使用假資料（Mock Data）測試，請勿輸入真實病患個資或暴露於公開網路**。

---

## 1. 快速啟動步驟

### 前置需求
- Node.js 18+ 與 npm
- Docker Desktop（僅用於啟動本機 PostgreSQL）

### Step 1：複製環境變數並安裝前後端依賴（首次執行）
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### Step 2：啟動本機 PostgreSQL 並等待就緒
```bash
docker compose up -d --wait
```
首次啟動會自動執行 `database/init.sql` 建立資料表、複合索引與 5 位住民及範例醫囑。

### Step 3：啟動前後端開發伺服器

#### macOS / Linux（一鍵啟動）
```bash
./start.sh
```
按 `Ctrl + C` 時，`start.sh` 會透過 `trap` 一併停止前後端程序。

#### Windows（手動啟動）
請開啟兩個終端機視窗，分別執行：
```powershell
# 終端機 1（後端）
cd backend
npm run dev
```
```powershell
# 終端機 2（前端）
cd frontend
npm run dev
```

- Backend API：`http://127.0.0.1:3000`
- Frontend UI：`http://127.0.0.1:5173`（Vite 已啟用 `strictPort: true`，若埠被占用將直接提示而非自動換埠）

### 執行後端單元驗證（`node:test`）
```bash
cd backend && npm test
```

> 如需重置本機測試資料，可執行 `docker compose down -v && docker compose up -d --wait`。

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

### 3.1 PostgreSQL 選型
- 主打標準 `1:N` 關聯與 **Foreign Key 約束**（`orders.patient_id REFERENCES patients(id)`），從資料庫層級確保每筆醫囑必定隸屬於某位存在的住民，避免孤兒資料。
- 搭配欄位約束（`NOT NULL`、`CHECK (btrim(message) <> '')`），讓資料完整性不只依賴應用層防呆。

### 3.2 `1:N` Schema 設計與 `(patient_id, created_at DESC)` 複合索引
- **為何採用 `1:N` 關聯**：因需求「可新增 Order」代表單一住民會擁有多筆醫囑，故以 `orders.patient_id` 參照 `patients.id` 建立標準一對多關聯。
- **複合索引設計（不另建單一 `patient_id` 索引）**：
  ```sql
  CREATE INDEX idx_orders_patient_created_at ON orders (patient_id, created_at DESC);
  ```
  - 依最左前綴原則，已涵蓋 `WHERE patient_id = $1` 查詢，避免重複建索引增加寫入成本。
  - 此複合索引是**為資料量成長後預作準備**；在 MVP 僅數筆測試資料的情況下，PostgreSQL 查詢規劃器（`EXPLAIN`）多半仍會選擇成本更低的 `Seq Scan + Sort`。待資料量擴大後，配合 `ORDER BY created_at DESC` 即可走索引免去記憶體排序，且 B-Tree 支援雙向掃描，未來改為 `ASC` 亦可反向掃描。

### 3.3 環境切換與解耦說明
- **後端**：透過 `DATABASE_URL` 以連線設定切換環境（本機 Docker、Neon、GCP Cloud SQL、AWS RDS 等；如 AWS RDS 等雲端服務可能另需指定 CA 憑證），不需修改業務程式碼。
- **前端**：透過 `VITE_API_URL` 指定後端位址。需注意 Vite 的 `VITE_*` 環境變數是在 **build time** 注入靜態檔案中，因此切換不同部署環境時需要重新執行 `npm run build`。

### 3.4 第二層預留的 Auth / RBAC 雙關卡規劃
- `backend/src/middlewares/authMiddleware.js`（第一關，未來負責驗證 Token/Session 並回傳 `401`）與 `backend/src/middlewares/rbacMiddleware.js`（第二關，宣告式 `requirePermission`，未來負責檢查權限並回傳 `403`）。
- **目前僅保留約 10 行的極簡骨架，MVP 階段一律放行 `next()`**，尚未啟用真實身份驗證與權限保護。

### 3.5 資料存取層解耦（Database Layer Encapsulation）
我將資料庫 Driver、連線池、Transaction 與 SQL 操作集中封裝在 Database Layer（`backend/src/db/`，包含 `pool.js`、`database.js`、`patientRepository.js`、`orderRepository.js`），避免 Service 直接依賴特定資料庫實作，並統一回傳純 JavaScript 物件／陣列而非 `pg` 原生查詢結構。未來若需要從 PostgreSQL 切換至 MySQL，可以將主要修改範圍限制在資料存取層及 Schema，降低對商業邏輯的影響。
