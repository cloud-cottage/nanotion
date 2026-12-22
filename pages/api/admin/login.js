/**
 * 管理员登录：POST /api/admin/login
 * 成功后下发无状态会话 cookie（HttpOnly），失败会计入 10 分钟限流窗口。
 */

import {
  adminConfigured,
  checkCredentials,
  checkLoginRate,
  clearLoginFailures,
  createSessionToken,
  recordLoginFailure,
  sessionCookieHeader,
} from "../../../lib/admin-auth";

/** 取客户端 ip：优先 x-forwarded-for 首段，其次 socket.remoteAddress，最后 unknown */
function clientIp(req) {
  const fwd = req && req.headers && req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  const socket = req && req.socket;
  if (socket && socket.remoteAddress) return socket.remoteAddress;
  return "unknown";
}

/** 是否走 https（用于给 cookie 加 Secure 标记） */
function isSecureRequest(req) {
  const proto = req && req.headers && req.headers["x-forwarded-proto"];
  if (proto === "https") return true;
  const socket = req && req.socket;
  return !!(socket && socket.encrypted);
}

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "method_not_allowed", message: "" });
    }

    if (!adminConfigured()) {
      return res.status(503).json({
        ok: false,
        error: "admin_not_configured",
        message: "管理员尚未配置：请在 Vercel 环境变量里设置 NANOTION_ADMIN_EMAIL 与 NANOTION_ADMIN_PASSWORD 后重新部署",
      });
    }

    const ip = clientIp(req);

    const rate = checkLoginRate(ip);
    if (!rate.allowed) {
      return res.status(429).json({
        ok: false,
        error: "rate_limited",
        message: "尝试次数过多，请稍后再试",
        retryAfterSec: rate.retryAfterSec,
      });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const email = typeof body.email === "string" ? body.email : null;
    const password = typeof body.password === "string" ? body.password : null;

    if (email !== null && password !== null && checkCredentials(email, password)) {
      clearLoginFailures(ip);
      const token = createSessionToken(email);
      res.setHeader("Set-Cookie", sessionCookieHeader(token, isSecureRequest(req)));
      return res.status(200).json({ ok: true });
    }

    recordLoginFailure(ip);
    return res.status(401).json({ ok: false, error: "invalid_credentials", message: "邮箱或密码不正确" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: "server_error", message: "服务器错误" });
  }
}
