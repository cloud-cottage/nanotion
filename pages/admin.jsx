import Head from "next/head";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminConfigured, getSessionFromRequest } from "../lib/admin-auth";
import styles from "../styles/admin.module.css";

/** 未配置时需要展示的环境变量清单 */
const REQUIRED_ENVS = [
  { name: "NANOTION_ADMIN_EMAIL", note: "后台登录邮箱" },
  { name: "NANOTION_ADMIN_PASSWORD", note: "后台登录密码" },
  { name: "VERCEL_TOKEN", note: "Vercel 访问令牌，用于写入环境变量并触发部署；不配则只能登录不能保存" },
];

/**
 * /admin —— 管理后台。
 *
 * 服务端只负责鉴权与禁缓存（设置数据由客户端拉取），
 * 页面内三种态：未配置 → 配置说明；未登录 → 登录表单；已登录 → 设置表单。
 */
export default function AdminPage({ authenticated, configured }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [pageError, setPageError] = useState("");

  async function handleLogout() {
    setPageError("");
    setLoggingOut(true);
    try {
      const res = await fetch("/api/admin/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        throw new Error("logout failed");
      }
      window.location.assign("/");
    } catch (err) {
      setPageError("退出登录失败，请稍后重试");
      setLoggingOut(false);
    }
  }

  return (
    <>
      <Head>
        <title>管理后台 · nanotion</title>
      </Head>
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <h1 className={styles.title}>nanotion 管理后台</h1>
            <Link href="/" className={styles.backLink}>
              返回站点
            </Link>
          </div>
          {authenticated && (
            <button
              type="button"
              className={styles.button}
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? "退出中…" : "退出登录"}
            </button>
          )}
        </header>
        {pageError && (
          <p className={styles.error} role="alert">
            {pageError}
          </p>
        )}
        {!configured ? (
          <ConfigPanel />
        ) : authenticated ? (
          <SettingsPanel />
        ) : (
          <LoginForm />
        )}
      </div>
    </>
  );
}

/** 未配置：只给说明，不给任何输入框 */
function ConfigPanel() {
  return (
    <section className={styles.card}>
      <h2 className={styles.groupTitle}>管理后台尚未配置</h2>
      <p className={styles.hint}>
        请先在 Vercel 项目设置中补齐以下环境变量，保存后重新部署：
      </p>
      <ul className={styles.envList}>
        {REQUIRED_ENVS.map((item) => (
          <li key={item.name} className={styles.envItem}>
            <code className={styles.envName}>{item.name}</code>
            <span className={styles.hint}>{item.note}</span>
          </li>
        ))}
      </ul>
      <ul className={styles.envList}>
        <li className={styles.envItem}>
          邮箱必须是 QQ 邮箱或 Gmail 的完整形式（如 name@qq.com）。
        </li>
        <li className={styles.envItem}>
          改完环境变量需要 Redeploy 才生效。
        </li>
        <li className={styles.envItem}>
          项目 ID 由 Vercel 自动注入的 VERCEL_PROJECT_ID（或项目名）识别，一般无需填写；
          若项目未开启「自动暴露系统环境变量」或自定义了项目，可手动添加 NANOTION_VERCEL_PROJECT_ID；
          VERCEL_TEAM_ID 可选，个人项目可不填。
        </li>
      </ul>
    </section>
  );
}

/** 未登录：登录表单 */
function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.ok !== true) {
        setError((data && data.message) || "邮箱或密码不正确");
        setSubmitting(false);
        return;
      }
      window.location.reload();
    } catch (err) {
      setError("网络异常，请稍后重试");
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.groupTitle}>登录</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="admin-email">
            邮箱
          </label>
          <input
            id="admin-email"
            className={styles.input}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="admin-password">
            密码
          </label>
          <input
            id="admin-password"
            className={styles.input}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <button
            type="submit"
            className={styles.buttonPrimary}
            disabled={submitting}
          >
            {submitting ? "登录中…" : "登录"}
          </button>
        </div>
      </form>
      <p className={styles.hint}>
        用户名可用 QQ 邮箱或 Gmail 完整地址，本页不提供忘记密码。
      </p>
    </section>
  );
}

/** 已登录：拉取并编辑设置 */
function SettingsPanel() {
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [schema, setSchema] = useState([]);
  const [settings, setSettings] = useState({});
  const [values, setValues] = useState({});
  const [vercelConfigured, setVercelConfigured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState("");
  const [saveError, setSaveError] = useState("");

  const load = useCallback(async () => {
    setStatus("loading");
    setLoadError("");
    try {
      const res = await fetch("/api/admin/settings", {
        headers: { Accept: "application/json" },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.ok !== true) {
        setLoadError((data && data.message) || "加载设置失败，请重试");
        setStatus("error");
        return;
      }
      const nextSettings = data.settings || {};
      setSchema(Array.isArray(data.schema) ? data.schema : []);
      setSettings(nextSettings);
      setValues(nextSettings);
      setVercelConfigured(data.vercelConfigured !== false);
      setStatus("ready");
    } catch (err) {
      setLoadError("网络异常，无法加载设置，请重试");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    const changed = {};
    schema.forEach((field) => {
      const next = values[field.key] || "";
      if (next !== (settings[field.key] || "")) {
        changed[field.key] = next;
      }
    });
    setPreview("");
    if (Object.keys(changed).length === 0) {
      setNotice("没有修改");
      setSaveError("");
      return;
    }
    setSaving(true);
    setNotice("");
    setSaveError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: changed }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.ok !== true) {
        let message = (data && data.message) || "保存失败，请重试";
        if (Array.isArray(data.saved) && data.saved.length > 0) {
          message = `${message}（已写入：${data.saved.join("、")}）`;
        }
        setSaveError(message);
        return;
      }
      setNotice(data.message || "已保存");
      setPreview(data.redeploy && data.redeploy.url ? data.redeploy.url : "");
      setSettings((prev) => ({ ...prev, ...changed }));
    } catch (err) {
      setSaveError("网络异常，保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") {
    return <p className={styles.loading}>正在加载设置…</p>;
  }

  if (status === "error") {
    return (
      <section className={styles.card}>
        <p className={styles.error} role="alert">
          {loadError}
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={load}>
            重试
          </button>
        </div>
      </section>
    );
  }

  // 按 schema 中首次出现的顺序分组，组内保持 schema 顺序
  const groups = [];
  const byName = {};
  schema.forEach((field) => {
    const name = field.group || "其他";
    if (!byName[name]) {
      byName[name] = { name, fields: [] };
      groups.push(byName[name]);
    }
    byName[name].fields.push(field);
  });

  function renderControl(field) {
    const value = values[field.key] || "";
    const onChange = (event) =>
      setValues((prev) => ({ ...prev, [field.key]: event.target.value }));
    if (field.type === "select") {
      return (
        <select
          id={field.key}
          className={styles.select}
          value={value}
          onChange={onChange}
        >
          {(field.options || []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }
    if (field.type === "textarea") {
      return (
        <textarea
          id={field.key}
          className={styles.textarea}
          rows={4}
          value={value}
          onChange={onChange}
        />
      );
    }
    if (field.type === "json") {
      return (
        <textarea
          id={field.key}
          className={`${styles.textarea} ${styles.jsonArea}`}
          rows={6}
          value={value}
          onChange={onChange}
        />
      );
    }
    if (field.type === "number") {
      return (
        <input
          id={field.key}
          className={styles.input}
          type="number"
          value={value}
          onChange={onChange}
        />
      );
    }
    return (
      <input
        id={field.key}
        className={styles.input}
        type="text"
        value={value}
        onChange={onChange}
      />
    );
  }

  return (
    <>
      {!vercelConfigured && (
        <p className={styles.warning} role="alert">
          未配置 VERCEL_TOKEN 或项目标识（VERCEL_PROJECT_ID / 项目名），保存会失败。
        </p>
      )}
      {groups.map((group) => (
        <section key={group.name} className={styles.card}>
          <h2 className={styles.groupTitle}>{group.name}</h2>
          {group.fields.map((field) => (
            <div key={field.key} className={styles.field}>
              <label className={styles.label} htmlFor={field.key}>
                {field.label}
              </label>
              {renderControl(field)}
            </div>
          ))}
        </section>
      ))}
      <section className={styles.card}>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "保存中…" : "保存修改"}
          </button>
        </div>
        {notice && (
          <div className={styles.notice}>
            <p>{notice}</p>
            {preview && <p className={styles.preview}>新部署预览：{preview}</p>}
          </div>
        )}
        {saveError && (
          <p className={styles.error} role="alert">
            {saveError}
          </p>
        )}
      </section>
    </>
  );
}

export async function getServerSideProps({ req, res }) {
  // 后台页面不允许被缓存
  res.setHeader("Cache-Control", "no-store");
  return {
    props: {
      authenticated: getSessionFromRequest(req) !== null,
      configured: adminConfigured(),
    },
  };
}
