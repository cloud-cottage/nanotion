/**
 * 会话自检：GET /api/admin/me
 * 只回是否已配置、当前请求是否持有有效会话，不返回邮箱等任何敏感信息。
 */

import { adminConfigured, getSessionFromRequest } from "../../../lib/admin-auth";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    if (req.method !== "GET") {
      return res.status(405).json({ ok: false, error: "method_not_allowed", message: "" });
    }

    const configured = adminConfigured();
    // 未配置时 verifySessionToken 恒返回 null，authenticated 必为 false
    const authenticated = configured && getSessionFromRequest(req) !== null;

    return res.status(200).json({ ok: true, configured, authenticated });
  } catch (err) {
    return res.status(500).json({ ok: false, error: "server_error", message: "服务器错误" });
  }
}
