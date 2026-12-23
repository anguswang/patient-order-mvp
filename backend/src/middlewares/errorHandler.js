/**
 * 統一錯誤處理 Middleware
 * 將各層拋出的錯誤標準化為一致的 JSON 回應格式：{ error: { message } }
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Express JSON body 解析錯誤
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { message: '無效的 JSON 請求格式' },
    });
  }

  // PostgreSQL Foreign Key 違反（保險防護）
  if (err.code === '23503') {
    return res.status(404).json({
      error: { message: '關聯的住民資料不存在' },
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500
      ? '伺服器發生未預期錯誤，請稍後再試'
      : err.message || '請求失敗';

  if (statusCode >= 500) {
    console.error('[ErrorHandler]', err);
  }

  return res.status(statusCode).json({
    error: { message },
  });
}

module.exports = errorHandler;
