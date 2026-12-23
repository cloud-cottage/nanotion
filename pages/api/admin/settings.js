/**
 * 后台设置接口：GET 读取当前设置与字段 schema，POST 校验后写入 Vercel
 * 环境变量并触发 production 重新部署。
 *
 * 安全约定：所有响应都不缓存（no-store）；出错时只回人类可读消息，
 * 绝不回显堆栈、令牌或任何凭据。
 */

import { getSessionFromRequest } from "../../../lib/admin-auth";
import { SETTINGS, validateField, currentSettings } from "../../../lib/settings";
import { vercelConfigured, upsertEnvVar, redeployProduction } from "../../../lib/vercel";

/** 所有响应统一禁止缓存 */
function noStore(res) {
  res.setHeader("Cache-Control", "no-store");
}

/** 未登录统一回包 */
function respondUnauthorized(res) {
  return res.status(401).json({ ok: false, error: "unauthorized", message: "请先登录" });
}

/** 把任意异常转成可回显的短消息（不带堆栈、不带令牌） */
function errText(err) {
  if (err && typeof err.message === "string" && err.message) return err.message;
  return "未知错误";
}

export default async function handler(req, res) {
  noStore(res);
  try {
    if (req.method !== "GET" && req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "method_not_allowed", message: "" });
    }

    if (!getSessionFromRequest(req)) {
      return respondUnauthorized(res);
    }

    if (req.method === "GET") {
      return res.status(200).json({
        ok: true,
        settings: currentSettings(),
        schema: SETTINGS,
        vercelConfigured: vercelConfigured(),
      });
    }

    // POST：先取出本次要保存的字段
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const values = body.values;
    if (!values || typeof values !== "object" || Array.isArray(values) || Object.keys(values).length === 0) {
      return res.status(400).json({ ok: false, error: "no_changes", message: "没有需要保存的修改" });
    }

    // 未配置 Vercel 凭据时，后续写入无从谈起，先在这里挡住
    if (!vercelConfigured()) {
      return res.status(503).json({
        ok: false,
        error: "vercel_not_configured",
        message: "缺少 VERCEL_TOKEN 或项目标识，无法写入 Vercel 配置（项目一般自动识别，本地或未开启系统变量时可手动设 NANOTION_VERCEL_PROJECT_ID）",
      });
    }

    // 先把所有字段校验通过，攒下待写入的环境变量名与值；任何一项不合法就一个都不写
    const pending = [];
    for (const key of Object.keys(values)) {
      const def = SETTINGS.find((item) => item.key === key);
      if (!def) {
        return res.status(400).json({ ok: false, error: "invalid_field", field: key, code: "unknown_field", message: "未知字段：" + key });
      }
      const result = validateField(key, values[key]);
      if (!result.ok) {
        return res.status(400).json({
          ok: false,
          error: "invalid_field",
          field: key,
          code: result.code || "unknown_field",
          message: def.label + "、" + result.error,
        });
      }
      pending.push({ env: def.env, value: result.value });
    }

    // 逐个写入环境变量，记录已成功的 env 名，中途失败则如实回报已写入部分
    const saved = [];
    try {
      for (const item of pending) {
        await upsertEnvVar(item.env, item.value);
        saved.push(item.env);
      }
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: "vercel_api_error",
        message: "写入 Vercel 环境变量失败：" + errText(err),
        saved,
      });
    }

    // 全部写入成功后再触发重新部署
    let redeploy = null;
    try {
      redeploy = await redeployProduction();
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: "redeploy_failed",
        message: "环境变量已写入，但触发重新部署失败：" + errText(err),
        saved,
      });
    }

    return res.status(200).json({
      ok: true,
      saved,
      redeploy: { deploymentId: redeploy.deploymentId, url: redeploy.url },
      message: "已保存并触发重新部署，约 1–2 分钟后生效",
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: "server_error", message: "服务器错误" });
  }
}
