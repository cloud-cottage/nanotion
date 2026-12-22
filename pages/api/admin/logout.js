/**
 * 管理员登出：POST /api/admin/logout
 * 只负责把会话 cookie 清掉，不要求当前已登录。
 */

import { clearSessionCookieHeader } from "../../../lib/admin-auth";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "method_not_allowed", message: "" });
    }

    res.setHeader("Set-Cookie", clearSessionCookieHeader());
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: "server_error", message: "服务器错误" });
  }
}
