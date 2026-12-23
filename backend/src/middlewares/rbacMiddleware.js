/**
 * 第二關：角色權限控制 Middleware（RBAC — Role-Based Access Control）
 *
 * 職責：
 * - 以宣告式方式掛載於各支 API 路由（如 requirePermission('order:create')）。
 * - 檢查 req.user 是否擁有該路由所需的權限。
 * - 權限不足時回傳 HTTP 403 Forbidden。
 *
 * MVP 狀態：
 * - 目前暫不阻擋請求（因 authMiddleware 預先提供完整 MVP 權限）；
 * - 未來啟用正式權限控管時，將依真實角色權限表嚴格比對。
 *
 * @param {string} permission - 例如 'patient:read' | 'order:read' | 'order:create' | 'order:edit'
 */
function requirePermission(permission) {
  return function rbacMiddleware(req, res, next) {
    // TODO(Production): 確認 req.user.permissions 包含指定 permission，否則回傳 403：
    // const userPermissions = req.user?.permissions || [];
    // if (!userPermissions.includes(permission)) {
    //   return res.status(403).json({
    //     error: { message: `Forbidden: 缺少必要權限 (${permission})` },
    //   });
    // }

    // 保留宣告式權限標記，方便未來審計日誌（Audit Log）追蹤
    req.requiredPermission = permission;
    next();
  };
}

module.exports = {
  requirePermission,
};
