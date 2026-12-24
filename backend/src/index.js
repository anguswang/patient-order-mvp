require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./db/database');
const authMiddleware = require('./middlewares/authMiddleware');
const errorHandler = require('./middlewares/errorHandler');
const patientRoutes = require('./routes/patientRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_ORIGINS = (
  process.env.CORS_ORIGIN || 'http://127.0.0.1:5173,http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: ALLOWED_ORIGINS.length === 1 ? ALLOWED_ORIGINS[0] : ALLOWED_ORIGINS,
  })
);
app.use(express.json());

// 健康檢查端點（僅代表 HTTP 程序存活）
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 所有業務 API 皆先經過第一關 Auth Middleware，再由各路由掛載第二關 RBAC Middleware
app.use('/api', authMiddleware);
app.use('/api/patients', patientRoutes);
app.use('/api/orders', orderRoutes);

// 未匹配的路由回傳 404
app.use((req, res) => {
  res.status(404).json({ error: { message: '找不到對應的 API 路徑' } });
});

// 統一錯誤處理
app.use(errorHandler);

const server = app.listen(PORT, HOST, () => {
  console.log(`Backend server running on http://${HOST}:${PORT}`);
});

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`收到 ${signal}，正在優雅關閉伺服器與資料庫連線池...`);

  const forceTimer = setTimeout(() => {
    console.error('關閉逾時，強制結束程序');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  server.close(async (closeErr) => {
    if (closeErr) {
      console.error('關閉 HTTP 伺服器失敗:', closeErr.message);
    }
    try {
      await db.close();
      process.exit(closeErr ? 1 : 0);
    } catch (poolErr) {
      console.error('關閉資料庫連線池失敗:', poolErr.message);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
