/**
 * 第一關：身份驗證 Middleware（Authentication）
 *
 * 職責：
 * - 驗證請求中的 Authorization Bearer Token 或 Session Cookie。
 * - 驗證成功後，解析使用者資訊並掛載至 req.user（含 id、role、permissions）。
 * - 驗證失敗時回傳 HTTP 401 Unauthorized。
 *
 * MVP 狀態：
 * - 目前暫不阻擋請求，方便本機快速驗證核心業務流程；
 * - 未來串接 JWT / OAuth2 / Session 時，僅需在此處補上驗證邏輯即可全面生效。
 */
function authMiddleware(req, res, next) {
  // TODO(Production): 驗證 Authorization header / Session，若無效則回傳 401：
  // const authHeader = req.headers.authorization;
  // if (!authHeader || !authHeader.startsWith('Bearer ')) {
  //   return res.status(401).json({ error: { message: 'Unauthorized: 缺少或無效的存取憑證' } });
  // }

  // MVP 階段注入模擬使用者上下文，讓後續 RBAC Middleware 具備一致的 req.user 介面
  req.user = {
    id: 'mvp-demo-user',
    role: 'clinician',
    permissions: ['patient:read', 'order:read', 'order:create', 'order:edit'],
  };

  next();
}

module.exports = authMiddleware;
