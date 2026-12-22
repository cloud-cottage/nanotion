/**
 * 管理员鉴权（仅服务端使用）。
 *
 * 环境变量（Vercel：Settings → Environment Variables）：
 *   - NANOTION_ADMIN_EMAIL   管理员邮箱（QQ 邮箱或 Gmail 完整形式）
 *   - NANOTION_ADMIN_PASSWORD 管理员密码（明文，仅服务端比对，绝不进日志）
 *
 * 会话是无状态的 HMAC 签名 token（负载 base64url + 句点 + 十六进制签名），
 * 密钥由「固定盐 + 当前密码 + 当前邮箱」派生，因此改密码后旧 token 自动失效。
 * 限流是进程内内存 Map，只在单实例内有效（够用，不引入外部依赖）。
 */

import crypto from "crypto";

/** 会话 cookie 名称 */
export const SESSION_COOKIE = "nanotion_admin";
/** 会话有效期：8 小时（毫秒） */
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
/** 限流窗口：10 分钟（毫秒） */
const RATE_WINDOW_MS = 10 * 60 * 1000;
/** 窗口内允许的最大失败次数 */
const RATE_MAX_FAILURES = 5;
/** 限流表键数上限，超过就地清空防止内存膨胀 */
const RATE_MAX_KEYS = 1000;
/** 派生签名密钥时的固定盐 */
const SESSION_SALT = "nanotion-admin-session";

/** 读取环境变量：非字符串或去空白后为空串，一律视为未设置 */
function envText(name) {
  const v = process.env[name];
  if (typeof v !== "string") return "";
  return v.trim();
}

/** 两个管理员环境变量都已设置（非空）才叫已配置 */
export function adminConfigured() {
  return envText("NANOTION_ADMIN_EMAIL").length > 0 && envText("NANOTION_ADMIN_PASSWORD").length > 0;
}

/** QQ 邮箱本地部分：5 到 12 位纯数字 */
const QQ_LOCAL_RE = /^[0-9]{5,12}$/;
/** Gmail 本地部分：字母或数字开头，其后只允许字母数字与 . _ % + - */
const GMAIL_LOCAL_RE = /^[A-Za-z0-9][A-Za-z0-9._%+-]*$/;

/**
 * 校验管理员邮箱格式（大小写不敏感），只接受两种完整形式：
 *   - QQ 邮箱：local 为 5~12 位纯数字，域名为 qq.com
 *   - Gmail：local 以字母或数字开头、只含字母数字与 . _ % + -，域名为 gmail.com
 * 会拒绝：空串、空本地部分、第二个 @、含空白、域名带后缀（qq.com.cn / gmail.co）。
 */
export function validAdminEmail(email) {
  if (typeof email !== "string") return false;
  const value = email.trim();
  if (!value) return false;
  // 只能有一个 @（同时挡掉空本地部分与多 @）
  const at = value.indexOf("@");
  if (at < 0 || at !== value.lastIndexOf("@")) return false;
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  if (!local || !domain) return false;
  if (/\s/.test(value)) return false;

  const lowerDomain = domain.toLowerCase();
  if (lowerDomain === "qq.com") return QQ_LOCAL_RE.test(local);
  if (lowerDomain === "gmail.com") return GMAIL_LOCAL_RE.test(local);
  // 其余域名（含 qq.com.cn、gmail.co 等带后缀的写法）一律拒绝
  return false;
}

/** 定长缓冲区常数时间比较，长度不等时直接返回 false（不抛错） */
function safeEqual(a, b) {
  if (!Buffer.isBuffer(a) || !Buffer.isBuffer(b) || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(a, b);
  } catch (err) {
    return false;
  }
}

/**
 * 校验登录凭证。
 * 密码不比原文，而是各自 sha256 后用 timingSafeEqual 比较定长摘要，
 * 避免直接比较长度不一致的 buffer 抛错，也避免长度侧信道。
 */
export function checkCredentials(email, password) {
  if (typeof email !== "string" || typeof password !== "string") return false;
  if (!adminConfigured()) return false;
  if (!validAdminEmail(email)) return false;

  const envEmail = envText("NANOTION_ADMIN_EMAIL");
  if (email.trim().toLowerCase() !== envEmail.toLowerCase()) return false;

  const a = crypto.createHash("sha256").update(password, "utf8").digest();
  const b = crypto.createHash("sha256").update(envText("NANOTION_ADMIN_PASSWORD"), "utf8").digest();
  return safeEqual(a, b);
}

/** 会话签名密钥：sha256(固定盐 + 换行 + 密码 + 换行 + 邮箱小写)，取十六进制 */
function sessionKey() {
  const raw = `${SESSION_SALT}\n${envText("NANOTION_ADMIN_PASSWORD")}\n${envText("NANOTION_ADMIN_EMAIL").toLowerCase()}`;
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

/**
 * 生成会话 token：base64url(JSON 负载) + "." + hex(hmac-sha256 签名)。
 * 负载只含 sub（邮箱小写）与 exp（毫秒时间戳，现时 + 8 小时）。任何情况都不抛错。
 */
export function createSessionToken(email) {
  try {
    const payload = {
      sub: typeof email === "string" ? email.trim().toLowerCase() : "",
      exp: Date.now() + SESSION_TTL_MS,
    };
    const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto.createHmac("sha256", sessionKey()).update(body, "utf8").digest("hex");
    return `${body}.${sig}`;
  } catch (err) {
    return "";
  }
}

/**
 * 校验会话 token，通过返回 { sub, exp }，否则返回 null（绝不抛异常）。
 * 任一条件不成立即拒绝：非字符串、缺句点、签名不匹配、JSON 解析失败、
 * exp 非数字或已过期、未配置管理员、sub 与当前邮箱不一致。
 */
export function verifySessionToken(token) {
  try {
    if (typeof token !== "string" || !token) return null;
    const dot = token.indexOf(".");
    if (dot < 0 || dot !== token.lastIndexOf(".")) return null;

    const body = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (!body || !sig) return null;
    if (!/^[0-9a-f]+$/i.test(sig)) return null;

    const expect = crypto.createHmac("sha256", sessionKey()).update(body, "utf8").digest();
    const actual = Buffer.from(sig, "hex");
    if (!safeEqual(expect, actual)) return null;

    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) return null;
    if (Date.now() >= payload.exp) return null;
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    if (!adminConfigured()) return null;
    if (payload.sub !== envText("NANOTION_ADMIN_EMAIL").toLowerCase()) return null;

    return { sub: payload.sub, exp: payload.exp };
  } catch (err) {
    return null;
  }
}

/** 安全地做百分号解码：失败时退回原值 */
function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch (err) {
    return value;
  }
}

/**
 * 从请求的 Cookie 头里取出会话并校验，返回 verifySessionToken 的结果或 null。
 * cookie 串按分号切分，每项去首尾空白后按第一个等号拆；没有 cookie 或没有 headers 返回 null。
 */
export function getSessionFromRequest(req) {
  try {
    const headers = req && req.headers;
    if (!headers) return null;
    const raw = headers.cookie;
    if (typeof raw !== "string" || !raw) return null;

    for (const part of raw.split(";")) {
      const item = part.trim();
      if (!item) continue;
      const eq = item.indexOf("=");
      if (eq < 0) continue;
      const name = item.slice(0, eq).trim();
      if (name !== SESSION_COOKIE) continue;
      const value = item.slice(eq + 1).trim();
      return verifySessionToken(safeDecode(value));
    }
    return null;
  } catch (err) {
    return null;
  }
}

/**
 * 写入会话 cookie 的 Set-Cookie 值。
 * token 只含 base64url 字符与句点，绝不做 encodeURIComponent（会破坏签名比对）。
 */
export function sessionCookieHeader(token, isSecure) {
  let header = `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800`;
  if (isSecure) header += "; Secure";
  return header;
}

/** 清除会话 cookie 的 Set-Cookie 值（Max-Age=0 让浏览器立刻删除） */
export function clearSessionCookieHeader() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** ip 归一化：非字符串一律记为 unknown */
function normalizeIp(ip) {
  return typeof ip === "string" ? ip : "unknown";
}

/** 失败时间戳表：ip -> 毫秒时间戳数组（仅本进程内存） */
const loginFailures = new Map();

/** 取出窗口内的失败时间戳（顺带剔除过期项） */
function windowFailures(ip, now) {
  const list = loginFailures.get(ip);
  if (!Array.isArray(list) || list.length === 0) return [];
  const fresh = list.filter((t) => typeof t === "number" && now - t < RATE_WINDOW_MS);
  if (fresh.length === 0) loginFailures.delete(ip);
  else loginFailures.set(ip, fresh);
  return fresh;
}

/**
 * 查询某 ip 是否还能继续尝试登录。
 * 窗口 10 分钟内失败满 5 次即拒绝，retryAfterSec 为剩余秒数（至少 1）；
 * 否则 allowed=true、retryAfterSec=0。表键数超过 1000 就地清空。
 */
export function checkLoginRate(ip) {
  const key = normalizeIp(ip);
  const now = Date.now();
  if (loginFailures.size > RATE_MAX_KEYS) loginFailures.clear();

  const list = windowFailures(key, now);
  if (list.length >= RATE_MAX_FAILURES) {
    const oldest = Math.min.apply(null, list);
    const remainMs = oldest + RATE_WINDOW_MS - now;
    const retryAfterSec = Math.max(1, Math.ceil(remainMs / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

/** 记录一次登录失败（追加当前时间戳并剔除窗口外的旧项） */
export function recordLoginFailure(ip) {
  const key = normalizeIp(ip);
  const now = Date.now();
  const list = windowFailures(key, now);
  list.push(now);
  loginFailures.set(key, list);
}

/** 清空某 ip 的失败记录（登录成功后调用） */
export function clearLoginFailures(ip) {
  loginFailures.delete(normalizeIp(ip));
}
