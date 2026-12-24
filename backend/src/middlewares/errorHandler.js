/**
 * 統一錯誤處理 Middleware
 * 將各層拋出的錯誤標準化為一致的 JSON 回應格式：{ error: { message } }
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Express body-parser：JSON 格式錯誤
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { message: '無效的 JSON 請求格式' },
    });
  }

  // Express body-parser：請求大小超過上限
  if (err.type === 'entity.too.large' || err.statusCode === 413) {
    return res.status(413).json({
      error: { message: '請求內容超過大小上限' },
    });
  }

  // 不支援的媒體型別
  if (err.statusCode === 415) {
    return res.status(415).json({
      error: { message: '不支援的 Content-Type 格式' },
    });
  }

  // PostgreSQL Foreign Key 違反（保險防護）
  if (err.code === '23503') {
    return res.status(404).json({
      error: { message: '關聯的住民資料不存在' },
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  if (statusCode >= 500) {
    console.error('[ErrorHandler]', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code: err.code || null,
      message: err.message,
    });
    return res.status(500).json({
      error: { message: '伺服器發生未預期錯誤，請稍後再試' },
    });
  }

  const message = err.expose && err.message ? err.message : '請求格式或參數無效';
  return res.status(statusCode).json({
    error: { message },
  });
}

module.exports = errorHandler;
