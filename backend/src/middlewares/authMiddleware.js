// MVP 階段目前一律放行 next()，尚未啟用真實身份驗證與權限保護。
// 未來接入 JWT / Session 時，於此驗證憑證、掛載 req.user，驗證失敗回傳 401。
function authMiddleware(req, res, next) {
  req.user = null;
  next();
}

module.exports = authMiddleware;
