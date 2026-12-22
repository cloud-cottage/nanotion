import { useEffect, useState } from "react";
import pkg from "../package.json";

/**
 * 管理员登录模态框：从页脚署名按钮打开。
 * 打开时先查 /api/admin/me 判断状态（未登录 / 已登录 / 未配置），
 * 未登录时展示邮箱密码表单，提交成功后跳转 /admin。
 */
const STRINGS = {
  zh: {
    title: "管理员登录",
    emailPlaceholder: "QQ 邮箱 或 Gmail",
    passwordPlaceholder: "密码",
    submit: "登录",
    authedTip: "已登录管理员账号",
    enterAdmin: "进入管理后台",
    logout: "退出登录",
    unconfigured:
      "管理员尚未配置：请在 Vercel 环境变量里设置 NANOTION_ADMIN_EMAIL 与 NANOTION_ADMIN_PASSWORD 后重新部署",
    badCredentials: "邮箱或密码不正确",
    rateLimited: "尝试次数过多，请稍后再试",
    networkError: "网络错误，请重试",
    loading: "加载中…",
    close: "关闭",
    emailLabel: "邮箱",
    passwordLabel: "密码",
  },
  en: {
    title: "Admin sign in",
    emailPlaceholder: "QQ Mail or Gmail",
    passwordPlaceholder: "Password",
    submit: "Sign in",
    authedTip: "Signed in as administrator",
    enterAdmin: "Open admin panel",
    logout: "Sign out",
    unconfigured:
      "Administrator not configured: set NANOTION_ADMIN_EMAIL and NANOTION_ADMIN_PASSWORD in Vercel environment variables, then redeploy.",
    badCredentials: "Incorrect email or password",
    rateLimited: "Too many attempts, please try again later",
    networkError: "Network error, please retry",
    loading: "Loading…",
    close: "Close",
    emailLabel: "Email",
    passwordLabel: "Password",
  },
  fr: {
    title: "Connexion administrateur",
    emailPlaceholder: "QQ Mail ou Gmail",
    passwordPlaceholder: "Mot de passe",
    submit: "Se connecter",
    authedTip: "Connecté en tant qu'administrateur",
    enterAdmin: "Ouvrir le panneau d'administration",
    logout: "Se déconnecter",
    unconfigured:
      "Administrateur non configuré : définissez NANOTION_ADMIN_EMAIL et NANOTION_ADMIN_PASSWORD dans les variables d'environnement Vercel, puis redéployez.",
    badCredentials: "E-mail ou mot de passe incorrect",
    rateLimited: "Trop de tentatives, veuillez réessayer plus tard",
    networkError: "Erreur réseau, veuillez réessayer",
    loading: "Chargement…",
    close: "Fermer",
    emailLabel: "E-mail",
    passwordLabel: "Mot de passe",
  },
  de: {
    title: "Administrator-Anmeldung",
    emailPlaceholder: "QQ Mail oder Gmail",
    passwordPlaceholder: "Passwort",
    submit: "Anmelden",
    authedTip: "Als Administrator angemeldet",
    enterAdmin: "Admin-Bereich öffnen",
    logout: "Abmelden",
    unconfigured:
      "Administrator nicht konfiguriert: Legen Sie NANOTION_ADMIN_EMAIL und NANOTION_ADMIN_PASSWORD in den Vercel-Umgebungsvariablen fest und deployen Sie erneut.",
    badCredentials: "E-Mail oder Passwort falsch",
    rateLimited: "Zu viele Versuche, bitte später erneut versuchen",
    networkError: "Netzwerkfehler, bitte erneut versuchen",
    loading: "Wird geladen…",
    close: "Schließen",
    emailLabel: "E-Mail",
    passwordLabel: "Passwort",
  },
};

/** 按状态码回退的错误文案（回包没有 message 时用） */
function fallbackError(t, status) {
  if (status === 401) return t.badCredentials;
  if (status === 429) return t.rateLimited;
  if (status === 503) return t.unconfigured;
  return t.networkError;
}

/** 读取回包 JSON，失败返回 null */
async function readJson(res) {
  try {
    return await res.json();
  } catch (err) {
    return null;
  }
}

export default function AdminLoginModal({ open, onClose, lang }) {
  const t = STRINGS[lang] || STRINGS.zh;
  const [status, setStatus] = useState("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 打开时查询登录态；关闭时不发请求
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setStatus("loading");
    setError("");
    (async () => {
      try {
        const res = await fetch("/api/admin/me");
        const data = await readJson(res);
        if (cancelled) return;
        if (data && data.configured === false) {
          setStatus("unconfigured");
        } else if (data && data.authenticated === true) {
          setStatus("authed");
        } else {
          // 请求失败或未登录都按表单展示，提交时再试
          setStatus("form");
        }
      } catch (err) {
        if (!cancelled) setStatus("form");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  // 打开时监听 Escape 关闭
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  // 点击遮罩自身（不是内部内容）才关闭
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await readJson(res);
      if (data && data.ok === true) {
        window.location.assign("/admin");
        return;
      }
      if (data && typeof data.message === "string" && data.message) {
        setError(data.message);
      } else {
        setError(fallbackError(t, res.status));
      }
      if (res.status === 503) setStatus("unconfigured");
    } catch (err) {
      setError(t.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setError("");
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch (err) {
      // 网络异常也按已退出处理，重新进入时会再查一次登录态
    }
    setPassword("");
    setStatus("form");
  };

  return (
    <div className="admin-modal-overlay" onClick={handleOverlayClick}>
      <div className="admin-modal" role="dialog" aria-modal="true">
        <button type="button" className="admin-modal-close" aria-label={t.close} onClick={onClose}>
          ×
        </button>
        <h3>{t.title}</h3>

        {status === "loading" && <p>{t.loading}</p>}

        {status === "form" && (
          <form onSubmit={handleSubmit}>
            <input
              className="admin-modal-input"
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t.emailPlaceholder}
              aria-label={t.emailLabel}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="admin-modal-input"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder={t.passwordPlaceholder}
              aria-label={t.passwordLabel}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="admin-modal-btn" disabled={submitting}>
              {t.submit}
            </button>
            {error ? <div className="admin-modal-error">{error}</div> : null}
          </form>
        )}

        {status === "authed" && (
          <>
            <p>{t.authedTip}</p>
            {error ? <div className="admin-modal-error">{error}</div> : null}
            <div className="admin-modal-actions">
              <button
                type="button"
                className="admin-modal-btn"
                onClick={() => window.location.assign("/admin")}
              >
                {t.enterAdmin}
              </button>
              <button type="button" className="admin-modal-btn-ghost" onClick={handleLogout}>
                {t.logout}
              </button>
            </div>
          </>
        )}

        {status === "unconfigured" && (
          <>
            <div className="admin-modal-error">{t.unconfigured}</div>
            <div className="admin-modal-actions">
              <button type="button" className="admin-modal-btn" onClick={onClose}>
                {t.close}
              </button>
            </div>
          </>
        )}

        {/* 仓库信息区：不随状态分支变化，始终显示在弹窗底部 */}
        <div className="admin-modal-about">
          <span>nanotion v{pkg.version}</span>
          <a href="https://github.com/cloud-cottage/nanotion" target="_blank" rel="noreferrer">
            cloud-cottage/nanotion
          </a>
          <span>MIT License</span>
        </div>
      </div>
    </div>
  );
}
