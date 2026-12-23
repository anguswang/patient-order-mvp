require('dotenv').config();

const express = require('express');
const cors = require('cors');
const authMiddleware = require('./middlewares/authMiddleware');
const errorHandler = require('./middlewares/errorHandler');
const patientRoutes = require('./routes/patientRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

// 健康檢查端點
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

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
