-- 住民與醫囑管理系統 MVP（PostgreSQL 1:N Schema）
-- 由於單一住民可新增多筆醫囑，以標準一對多（1:N）外鍵關聯實作

CREATE TABLE IF NOT EXISTS patients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  message TEXT NOT NULL CHECK (
    btrim(message, E' \t\r\n') <> ''
    AND char_length(btrim(message, E' \t\r\n')) <= 2000
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 複合索引（不另建單一 patient_id 索引）：
-- 1. 依最左前綴原則，涵蓋 WHERE patient_id = $1 查詢，避免重複索引拖慢寫入
-- 2. 配合 ORDER BY created_at DESC 免去記憶體排序；B-Tree 支援雙向掃描，未來改 ASC 亦可反向掃描
CREATE INDEX IF NOT EXISTS idx_orders_patient_created_at
  ON orders (patient_id, created_at DESC);

-- Seed Data（僅供全新空資料庫初始化使用，假設 ID 自 1 遞增，不可重複執行）
-- 5 位固定住民
INSERT INTO patients (name) VALUES
  ('小民'),
  ('阿花'),
  ('王伯伯'),
  ('李奶奶'),
  ('陳先生');

-- Seed Data：範例醫囑
INSERT INTO orders (patient_id, message) VALUES
  (1, '超過120請施打8u'),
  (2, '每日早晚量測血壓並記錄'),
  (3, '飯後30分鐘服用降血壓藥一顆'),
  (4, '睡前協助翻身並檢查皮膚狀況'),
  (5, '每日飲水量維持1500ml以上');
