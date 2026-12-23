// MVP 階段目前一律放行 next()，尚未啟用真實身份驗證與權限保護。
// 未來啟用 RBAC 時，於此檢查 req.user 是否具備指定 permission，權限不足回傳 403。
function requirePermission(permission) {
  return function rbacMiddleware(req, res, next) {
    req.requiredPermission = permission;
    next();
  };
}

module.exports = { requirePermission };
