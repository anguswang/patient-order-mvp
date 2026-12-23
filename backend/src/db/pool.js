const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('缺少環境變數 DATABASE_URL，請確認 backend/.env 設定。');
}

// 環境無關 SSL 判斷：
// 當連線字串包含 sslmode=require 或雲端資料庫網域（如 neon.tech）時自動啟用 SSL，
// 未來切換至 Neon / GCP Cloud SQL / AWS RDS 無須修改程式碼。
const shouldUseSsl =
  connectionString.includes('sslmode=require') ||
  connectionString.includes('neon.tech');

const pool = new Pool({
  connectionString,
  ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('[DB Pool] Unexpected error on idle client:', err);
});

module.exports = pool;
