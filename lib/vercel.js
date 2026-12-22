/**
 * Vercel REST API 客户端（仅服务端使用，Node 内置 fetch，零依赖）。
 *
 * 用途：读取/写入项目的环境变量、触发 production 重新部署。
 * 凭据来自环境变量：
 *   VERCEL_TOKEN              必填，API 令牌
 *   VERCEL_PROJECT_ID         自动识别，Vercel 注入的 prj_ 开头项目 ID（或项目名）
 *   VERCEL_PROJECT_NAME       自动识别回退，Vercel 注入的项目名
 *   NANOTION_VERCEL_PROJECT_ID 一般不填，手动指定的项目 ID（或项目名），
 *                              仅本地调试或项目未开启「自动暴露系统环境变量」时需要
 *   VERCEL_TEAM_ID            可选，团队/团队作用域
 *   VERCEL_API_BASE           可选，API 基地址，默认 https://api.vercel.com
 *
 * 安全约定：令牌只出现在 Authorization 请求头里，绝不写进错误消息或日志。
 */

/** 读取环境变量并 trim，空串视为未设置 */
function env(name) {
  const v = process.env[name];
  if (typeof v !== "string") return "";
  return v.trim();
}

/** API 基地址（去掉尾部斜杠） */
function apiBase() {
  const raw = env("VERCEL_API_BASE");
  return (raw || "https://api.vercel.com").replace(/\/+$/, "");
}

function token() {
  return env("VERCEL_TOKEN");
}

/** 项目标识：手动指定优先，其次 Vercel 自动注入的项目 ID，最后回退项目名 */
function project() {
  return env("NANOTION_VERCEL_PROJECT_ID") || env("VERCEL_PROJECT_ID") || env("VERCEL_PROJECT_NAME");
}

function teamId() {
  return env("VERCEL_TEAM_ID");
}

/** 是否已配置好调用 Vercel API 所需的最小凭据（令牌 + 项目标识） */
export function vercelConfigured() {
  return !!token() && !!project();
}

/** 拼接完整请求地址；有 teamId 时统一追加 teamId 查询参数 */
function buildUrl(path, params) {
  const url = new URL(apiBase() + path);
  const query = { ...(params || {}) };
  const tid = teamId();
  if (tid) query.teamId = tid;
  for (const [name, val] of Object.entries(query)) {
    if (val === undefined || val === null) continue;
    url.searchParams.set(name, String(val));
  }
  return url.toString();
}

/** 非 2xx 响应统一转成 Error，消息里绝不携带令牌 */
async function toApiError(res, text) {
  let reason = res.statusText || "";
  try {
    const data = JSON.parse(text);
    if (data && data.error && data.error.message) reason = data.error.message;
  } catch (err) {
    // 回包不是 JSON，沿用 statusText
  }
  if (!reason) reason = String(res.status);
  return new Error("Vercel API 状态码: " + reason);
}

/** 发起一次请求：GET 不带请求体，写操作带 JSON 请求体 */
async function apiFetch(path, options) {
  const opts = options || {};
  const method = opts.method || "GET";
  const headers = { Authorization: "Bearer " + token() };
  const init = { method, headers };
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  const res = await fetch(buildUrl(path, opts.params), init);
  const text = await res.text();
  if (!res.ok) throw await toApiError(res, text);
  if (!text) return {};
  return JSON.parse(text);
}

/** 列出项目的环境变量，每项只保留 id、key、value、target、type */
export async function listEnvVars() {
  const data = await apiFetch("/v10/projects/" + encodeURIComponent(project()) + "/env", {
    params: { decrypt: "true" },
  });
  const envs = Array.isArray(data.envs) ? data.envs : [];
  return envs.map((item) => ({
    id: item.id,
    key: item.key,
    value: item.value,
    target: item.target,
    type: item.type,
  }));
}

/**
 * 新增或更新一条环境变量。
 * 已存在（非 system 类型）则逐条 PATCH 只改 value；否则新建 encrypted 类型、
 * 三个环境（production / preview / development）都生效的变量。
 * @returns {{ action: "updated"|"created", count: number }}
 */
export async function upsertEnvVar(key, value) {
  const list = await listEnvVars();
  const hits = list.filter((item) => item.key === key && item.type !== "system");

  if (hits.length > 0) {
    for (const item of hits) {
      await apiFetch("/v9/projects/" + encodeURIComponent(project()) + "/env/" + encodeURIComponent(item.id), {
        method: "PATCH",
        body: { value },
      });
    }
    return { action: "updated", count: hits.length };
  }

  await apiFetch("/v10/projects/" + encodeURIComponent(project()) + "/env", {
    method: "POST",
    body: {
      key,
      value,
      type: "encrypted",
      target: ["production", "preview", "development"],
    },
  });
  return { action: "created", count: 1 };
}

/**
 * 用最近一次 READY 的 production 部署重新部署一次。
 * @returns {{ deploymentId: string, url: string }} 新部署的 id 与访问地址
 */
export async function redeployProduction() {
  const info = await apiFetch("/v9/projects/" + encodeURIComponent(project()));
  const list = await apiFetch("/v7/deployments", {
    params: {
      projectId: info.id,
      target: "production",
      state: "READY",
      limit: "1",
    },
  });
  const deployments = Array.isArray(list.deployments) ? list.deployments : [];
  const latest = deployments[0];
  if (!latest) throw new Error("找不到可重新部署的 production 部署");
  const deploymentId = latest.uid || latest.id;

  const created = await apiFetch("/v13/deployments", {
    method: "POST",
    params: { forceNew: "1" },
    body: {
      name: info.name,
      deploymentId,
      target: "production",
    },
  });
  return { deploymentId: created.id, url: created.url };
}
