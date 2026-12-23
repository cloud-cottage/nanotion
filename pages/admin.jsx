import Head from "next/head";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { config, siteView } from "../lib/config";
import { adminConfigured, getSessionFromRequest } from "../lib/admin-auth";
import { adminStrings } from "../lib/admin-i18n";
import styles from "../styles/admin.module.css";

/** 未配置时需要展示的环境变量清单（各变量的说明文案见 lib/admin-i18n.js） */
const REQUIRED_ENVS = ["NANOTION_ADMIN_EMAIL", "NANOTION_ADMIN_PASSWORD", "VERCEL_TOKEN"];

/**
 * 服务端回包 → 本地化文案：
 * 优先用回包里的 code 查本地化表，查不到回落 data.message，两者都没有才用通用文案。
 */
function localizedError(t, data, generic) {
  const code = data && (data.code || data.error);
  if (code && t.errors[code]) return t.errors[code];
  if (data && data.message) return data.message;
  return generic;
}

/**
 * /admin —— 管理后台。
 *
 * 服务端只负责鉴权、禁缓存与下发站点语言（设置数据由客户端拉取），
 * 页面内三种态：未配置 → 配置说明；未登录 → 登录表单；已登录 → 设置表单（分组 tab）。
 */
export default function AdminPage({ authenticated, configured, lang }) {
  const t = adminStrings(lang);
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
      setPageError(t.logoutFailed);
      setLoggingOut(false);
    }
  }

  return (
    <>
      <Head>
        <title>{t.pageTitle}</title>
      </Head>
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <h1 className={styles.title}>{t.brandTitle}</h1>
            <Link href="/" className={styles.backLink}>
              {t.backToSite}
            </Link>
          </div>
          {authenticated && (
            <button
              type="button"
              className={styles.button}
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? t.loggingOut : t.logout}
            </button>
          )}
        </header>
        {pageError && (
          <p className={styles.error} role="alert">
            {pageError}
          </p>
        )}
        {!configured ? (
          <ConfigPanel t={t} />
        ) : authenticated ? (
          <SettingsPanel t={t} />
        ) : (
          <LoginForm t={t} />
        )}
      </div>
    </>
  );
}

/** 未配置：只给说明，不给任何输入框 */
function ConfigPanel({ t }) {
  return (
    <section className={styles.card}>
      <h2 className={styles.groupTitle}>{t.config.title}</h2>
      <p className={styles.hint}>{t.config.guide}</p>
      <ul className={styles.envList}>
        {REQUIRED_ENVS.map((name) => (
          <li key={name} className={styles.envItem}>
            <code className={styles.envName}>{name}</code>
            <span className={styles.hint}>{t.config.env[name]}</span>
          </li>
        ))}
      </ul>
      <ul className={styles.envList}>
        {t.config.notes.map((note) => (
          <li key={note} className={styles.envItem}>
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 未登录：登录表单 */
function LoginForm({ t }) {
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
        const code = data && data.error;
        let message = (code && t.login.errors[code]) || (data && data.message) || t.login.errors.unknown;
        if (code === "rate_limited") {
          const sec = data && typeof data.retryAfterSec === "number" ? data.retryAfterSec : 0;
          message = message.replace("{seconds}", String(sec));
        }
        setError(message);
        setSubmitting(false);
        return;
      }
      window.location.reload();
    } catch (err) {
      setError(t.login.errors.network_error);
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.groupTitle}>{t.login.title}</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="admin-email">
            {t.login.email}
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
            {t.login.password}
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
            {submitting ? t.login.submitting : t.login.submit}
          </button>
        </div>
      </form>
      <p className={styles.hint}>{t.login.hint}</p>
    </section>
  );
}

/** 已登录：拉取并编辑设置（分组渲染成 tab，values 提到本组件顶层保证切 tab 不丢输入） */
function SettingsPanel({ t }) {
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
  const [activeTab, setActiveTab] = useState("");
  const tabRefs = useRef({});

  const load = useCallback(async () => {
    setStatus("loading");
    setLoadError("");
    try {
      const res = await fetch("/api/admin/settings", {
        headers: { Accept: "application/json" },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.ok !== true) {
        setLoadError(localizedError(t, data, t.panel.loadFailed));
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
      setLoadError(t.panel.loadNetwork);
      setStatus("error");
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  /** 按 schema 中首次出现的顺序分组（分组 id 即 tab id），组内保持 schema 顺序 */
  const groups = useMemo(() => {
    const list = [];
    const byId = {};
    schema.forEach((field) => {
      const id = field.group || "misc";
      if (!byId[id]) {
        byId[id] = { id, fields: [] };
        list.push(byId[id]);
      }
      byId[id].fields.push(field);
    });
    return list;
  }, [schema]);

  // 默认选中第一个 tab；activeTab 指向不存在的组时同样回落到第一个
  const activeId = groups.some((group) => group.id === activeTab)
    ? activeTab
    : groups.length > 0
      ? groups[0].id
      : "";
  const activeGroup = groups.find((group) => group.id === activeId) || null;

  function tabLabel(id) {
    return t.tabs[id] || id;
  }

  /** 该组内任一字段与已保存值不同即视为有未保存修改 */
  function groupDirty(group) {
    return group.fields.some((field) => (values[field.key] || "") !== (settings[field.key] || ""));
  }

  /** 左右方向键在 tab 之间切换，并把焦点移过去 */
  function handleTabKeyDown(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const ids = groups.map((group) => group.id);
    if (ids.length === 0) return;
    event.preventDefault();
    const index = ids.indexOf(activeId);
    const step = event.key === "ArrowRight" ? 1 : ids.length - 1;
    const next = ids[(index < 0 ? 0 : index + step) % ids.length];
    setActiveTab(next);
    const el = tabRefs.current[next];
    if (el && typeof el.focus === "function") el.focus();
  }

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
      setNotice(t.panel.noChanges);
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
        let message = localizedError(t, data, t.panel.saveFailed);
        if (data && Array.isArray(data.saved) && data.saved.length > 0) {
          message += t.panel.savedVars.replace("{vars}", data.saved.join(t.panel.listSep));
        }
        setSaveError(message);
        return;
      }
      setNotice(t.panel.saved);
      setPreview(data.redeploy && data.redeploy.url ? data.redeploy.url : "");
      setSettings((prev) => ({ ...prev, ...changed }));
    } catch (err) {
      setSaveError(t.panel.saveNetwork);
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") {
    return <p className={styles.loading}>{t.panel.loading}</p>;
  }

  if (status === "error") {
    return (
      <section className={styles.card}>
        <p className={styles.error} role="alert">
          {loadError}
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={load}>
            {t.panel.retry}
          </button>
        </div>
      </section>
    );
  }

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
              {(t.options[field.key] && t.options[field.key][option.value]) || option.label}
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
          {t.panel.vercelWarning}
        </p>
      )}
      <section className={styles.card}>
        <div className={styles.tabBar} role="tablist" onKeyDown={handleTabKeyDown}>
          {groups.map((group) => {
            const selected = group.id === activeId;
            const label = tabLabel(group.id);
            const dirty = groupDirty(group);
            return (
              <button
                key={group.id}
                ref={(el) => {
                  tabRefs.current[group.id] = el;
                }}
                type="button"
                role="tab"
                id={`settings-tab-${group.id}`}
                aria-selected={selected}
                aria-controls="settings-tabpanel"
                aria-label={dirty ? t.panel.tabDirty.replace("{label}", label) : undefined}
                tabIndex={selected ? 0 : -1}
                className={selected ? `${styles.tab} ${styles.tabActive}` : styles.tab}
                onClick={() => setActiveTab(group.id)}
              >
                <span>{label}</span>
                {dirty && <span className={styles.tabDot} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div
          className={styles.tabPanel}
          role="tabpanel"
          id="settings-tabpanel"
          aria-labelledby={activeId ? `settings-tab-${activeId}` : undefined}
          tabIndex={0}
        >
          {activeGroup && (
            <>
              <h2 className={styles.groupTitle}>{tabLabel(activeGroup.id)}</h2>
              {activeGroup.fields.map((field) => (
                <div key={field.key} className={styles.field}>
                  <label className={styles.label} htmlFor={field.key}>
                    {t.fields[field.key] || field.label}
                  </label>
                  {renderControl(field)}
                </div>
              ))}
            </>
          )}
        </div>
      </section>
      <section className={styles.card}>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? t.panel.saving : t.panel.save}
          </button>
        </div>
        {notice && (
          <div className={styles.notice}>
            <p>{notice}</p>
            {preview && (
              <p className={styles.preview}>
                {t.panel.previewPrefix}
                {preview}
              </p>
            )}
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
      lang: config.language,
      site: siteView(),
    },
  };
}
