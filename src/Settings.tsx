import { useEffect, useState, type ComponentType } from "react";
import bufferLogo from "./icons/buffer.svg";
import "./settings.css";

type Theme = "dark" | "light";
type Language = "en" | "roman";
type Props = {
  theme: Theme;
  setTheme: (value: Theme) => void;
  language: Language;
  setLanguage: (value: Language) => void;
  auto: boolean;
  setAuto: (value: boolean) => void;
  Icon: ComponentType<{ name: string; size?: number }>;
};
type Provider = "apify" | "openai" | "ai" | "buffer";
type KeyStatuses = Record<Provider, { set: boolean; hint: string }>;
type Action = "save" | "test" | "remove";
const tabs = [
  ["General", "gear"],
  ["API keys", "link"],
  ["Approvals", "check"],
  ["Buffer", "channel"],
] as const;
type Tab = (typeof tabs)[number][0];
const links = {
  apify: "https://console.apify.com/account/integrations",
  openai: "https://platform.openai.com/api-keys",
  ai: "https://platform.openai.com/api-keys",
  buffer: "https://publish.buffer.com/account/apps",
};

export default function Settings({
  theme,
  setTheme,
  language,
  setLanguage,
  auto,
  setAuto,
  Icon,
}: Props) {
  const t = (en: string, roman: string) => (language === "roman" ? roman : en);
  const [tab, setTab] = useState<Tab>("API keys");
  const [expanded, setExpanded] = useState<Provider | null>(null);
  const [statuses, setStatuses] = useState<KeyStatuses | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState<Action | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [visible, setVisible] = useState(false);
  const providers = [
    {
      name: "apify",
      title: "Apify",
      icon: "search",
      help: t(
        "Collect posts from your linked profiles.",
        "Apni linked profiles se posts collect karein.",
      ),
    },
    {
      name: "openai",
      title: "OpenAI",
      icon: "spark",
      help: t("Edit posters with AI.", "AI se posters edit karein."),
    },
    {
      name: "ai",
      title: t("Backup AI key", "Doosri AI key"),
      icon: "image",
      help: t(
        "Optional. Used when there is no OpenAI key.",
        "Agar OpenAI key na ho to yeh istemal hogi.",
      ),
    },
    {
      name: "buffer",
      title: "Buffer",
      icon: "channel",
      help: t(
        "Manage your Buffer key in the Buffer tab.",
        "Buffer tab mein apni key manage karein.",
      ),
    },
  ] as const;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/keys", { signal: controller.signal });
        const result = await response.json();
        if (!response.ok || !result.ok || !result.keys) throw new Error();
        if (!controller.signal.aborted) setStatuses(result.keys);
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry]);

  function resetForm() {
    setDraft("");
    setVisible(false);
    setMessage(null);
  }
  function openTab(next: Tab) {
    if (busy || next === tab) return;
    resetForm();
    setExpanded(null);
    setTab(next);
  }
  async function submit(name: Provider, action: Action) {
    if (busy || !statuses || (action === "save" && !draft.trim())) return;
    if (
      action === "remove" &&
      !window.confirm(
        t("Remove the saved key for this service?", "Is service ki saved key hata dein?"),
      )
    )
      return;
    setBusy(action);
    setMessage(null);
    try {
      const response = await fetch("/api/keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, action, value: action === "save" ? draft.trim() : undefined }),
      });
      const data = await response.json();
      if (data.keys) setStatuses(data.keys);
      if (!response.ok || !data.ok) {
        setMessage({
          ok: false,
          text: data.message || t("Please try again.", "Dobara koshish karein."),
        });
        return;
      }
      resetForm();
      setMessage({
        ok: true,
        text:
          action === "save"
            ? t("Key saved.", "Key save ho gayi.")
            : action === "remove"
              ? t("Key removed.", "Key hata di gayi.")
              : data.message,
      });
    } catch {
      setMessage({
        ok: false,
        text: t(
          "Could not reach the server. Try again.",
          "Server se rabta nahi hua. Dobara koshish karein.",
        ),
      });
    } finally {
      setBusy(null);
    }
  }

  const status = (name: Provider) => {
    const key = statuses?.[name];
    return (
      <span className={"pref-status" + (key?.set ? " saved" : "")}>
        {key?.set && <Icon name="check" size={14} />}
        {key?.set
          ? t("Saved", "Save hai")
          : key
            ? t("Not set", "Key nahi hai")
            : unavailable
              ? t("Unavailable", "Dastyab nahi")
              : t("Checking…", "Check ho raha hai…")}
      </span>
    );
  };
  function keyForm(name: Provider) {
    const key = statuses?.[name];
    if (!key) return null;
    const label = {
      apify: "Apify token",
      ai: t("Backup AI key", "Doosri AI key"),
      openai: "OpenAI API key",
      buffer: "Buffer API key",
    }[name];
    return (
      <form
        className="pref-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(name, "save");
        }}
      >
        <div className="pref-label">
          <label htmlFor={"key-" + name}>{label}</label>
          {key.set && <span>{key.hint}</span>}
        </div>
        <div className="pref-input">
          <input
            id={"key-" + name}
            type={visible ? "text" : "password"}
            value={draft}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
            disabled={!!busy}
            placeholder={
              key.set
                ? t(
                    "Paste a new key to replace the saved one",
                    "Key badalne ke liye nayi key paste karein",
                  )
                : t("Paste your key here", "Yahan apni key paste karein")
            }
            onChange={(e) => {
              setDraft(e.target.value);
              setMessage(null);
            }}
          />
          <button
            type="button"
            aria-label={visible ? t("Hide key", "Key chupayein") : t("Show key", "Key dikhayein")}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            <Icon name="eye" size={19} />
          </button>
        </div>
        <div className="pref-actions">
          <button className="btn" type="submit" disabled={!!busy || !draft.trim()}>
            {busy === "save"
              ? t("Saving…", "Save ho raha hai…")
              : key.set
                ? t("Replace key", "Key badlein")
                : t("Save key", "Key save karein")}
          </button>
          {key.set && name !== "buffer" && (
            <button
              type="button"
              className="btn secondary"
              disabled={!!busy || !!draft.trim()}
              onClick={() => submit(name, "test")}
            >
              {busy === "test"
                ? t("Testing…", "Test ho raha hai…")
                : t("Test saved key", "Saved key test karein")}
            </button>
          )}
          {key.set && (
            <button
              type="button"
              className="pref-remove"
              disabled={!!busy}
              onClick={() => submit(name, "remove")}
            >
              {busy === "remove"
                ? t("Removing…", "Hata rahe hain…")
                : t("Remove key", "Key hatayein")}
            </button>
          )}
          {name !== "buffer" && (
            <a href={links[name]} target="_blank" rel="noreferrer">
              {t("Get a key", "Key hasil karein")} <Icon name="arrow" size={15} />
            </a>
          )}
        </div>
        {message && (
          <p role="status" className={message.ok ? "pref-ok" : "pref-error"}>
            {message.text}
          </p>
        )}
      </form>
    );
  }
  const loadError = unavailable && (
    <div role="alert" className="pref-alert">
      {t("Could not load saved keys.", "Saved keys load nahi huin.")}{" "}
      <button
        onClick={() => {
          setUnavailable(false);
          setRetry((v) => v + 1);
        }}
      >
        {t("Try again", "Dobara koshish karein")}
      </button>
    </div>
  );
  const logo = (
    <span
      className="pref-logo"
      aria-hidden="true"
      style={{
        maskImage: 'url("' + bufferLogo + '")',
        WebkitMaskImage: 'url("' + bufferLogo + '")',
      }}
    />
  );
  return (
    <div className="buffer-settings preferences">
      <div className="settings-page-title">
        <h1>Settings</h1>
      </div>
      <div className="buffer-settings-layout">
        <nav className="buffer-subnav" aria-label="Settings">
          {tabs.map(([name, icon]) => (
            <button
              key={name}
              disabled={!!busy && tab !== name}
              className={tab === name ? "active" : ""}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => openTab(name)}
            >
              {name === "Buffer" ? logo : <Icon name={icon} size={17} />}
              {name}
            </button>
          ))}
        </nav>
        {tab === "API keys" && (
          <section className="pref-panel">
            <div className="pref-heading">
              <h2>API keys</h2>
              <p>
                {t(
                  "Select a service to add or update its key.",
                  "Key add ya update karne ke liye service chunein.",
                )}
              </p>
            </div>
            {loadError}
            {providers.map(({ name, title, icon, help }) => {
              const open = expanded === name;
              const buffer = name === "buffer";
              return (
                <div key={name} className="pref-row">
                  <button
                    className="pref-provider"
                    type="button"
                    disabled={!!busy}
                    aria-expanded={buffer ? undefined : open}
                    onClick={() => {
                      if (buffer) return openTab("Buffer");
                      resetForm();
                      setExpanded(open ? null : name);
                    }}
                  >
                    <span className="pref-symbol">
                      {buffer ? logo : <Icon name={icon} size={20} />}
                    </span>
                    <span className="pref-name">
                      <strong>{title}</strong>
                      <span>{help}</span>
                    </span>
                    {status(name)}
                    {buffer ? (
                      <Icon name="arrow" size={17} />
                    ) : (
                      <span className="pref-chevron" aria-hidden="true" />
                    )}
                  </button>
                  {open && keyForm(name)}
                </div>
              );
            })}
          </section>
        )}
        {tab === "Buffer" && (
          <div className="pref-split">
            <section className="pref-panel">
              <div className="pref-heading pref-buffer-title">
                <span className="pref-symbol">{logo}</span>
                <h2>Buffer</h2>
                {status("buffer")}
              </div>
              {loadError}
              {keyForm("buffer")}
              <p className="pref-note">
                <Icon name="help" size={17} />
                {t(
                  "Saving a key does not verify your Buffer connection or publish posts.",
                  "Key save karne se Buffer connection verify nahi hota aur koi post publish nahi hoti.",
                )}
              </p>
            </section>
            <section className="pref-panel pref-guide">
              <h3>{t("Where do I get my key?", "API key kahan milegi?")}</h3>
              <ol>
                <li>{t("Sign in to your Buffer account.", "Buffer mein sign in karein.")}</li>
                <li>
                  {t(
                    "Create an API key in Buffer settings.",
                    "Buffer settings mein API key banayein.",
                  )}
                </li>
                <li>
                  {t(
                    "Copy the key, paste it here and save.",
                    "Key copy karke yahan paste aur save karein.",
                  )}
                </li>
              </ol>
              <a href={links.buffer} target="_blank" rel="noreferrer">
                {t("Open Buffer settings", "Buffer settings kholein")}{" "}
                <Icon name="arrow" size={15} />
              </a>
            </section>
          </div>
        )}
        {tab === "General" && (
          <section className="pref-panel">
            <div className="pref-heading">
              <h2>{t("Language and theme", "Zabaan aur theme")}</h2>
            </div>
            <div className="pref-line">
              <label htmlFor="pref-language">
                <Icon name="globe" />
                {t("Language", "Zabaan")}
              </label>
              <select
                id="pref-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
              >
                <option value="en">English</option>
                <option value="roman">Roman Urdu</option>
              </select>
            </div>
            <div className="pref-line">
              <label htmlFor="pref-theme">
                <Icon name={theme === "dark" ? "moon" : "sun"} />
                Theme
              </label>
              <select
                id="pref-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as Theme)}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>
            <div className="pref-line">
              <strong>
                <Icon name="bell" />
                Notifications
              </strong>
              <p>{t("Preferences are not available yet.", "Abhi settings dastyab nahi hain.")}</p>
            </div>
          </section>
        )}
        {tab === "Approvals" && (
          <section className="pref-panel">
            <div className="pref-heading">
              <h2>Approvals</h2>
              <p>
                {t(
                  "Applies to new posters in Topics and Channels during this session.",
                  "Is session mein Topics aur Channels ke naye posters par lagu hoga.",
                )}
              </p>
            </div>
            <div className="pref-line">
              <div className="pref-name">
                <strong>Auto-approve</strong>
                <span>
                  {auto
                    ? t(
                        "New posters are approved automatically.",
                        "Naye posters khud approve honge.",
                      )
                    : t(
                        "You review each new poster before approval.",
                        "Har naya poster aap khud review karein ge.",
                      )}
                </span>
              </div>
              <button
                type="button"
                className="toggle-row"
                role="switch"
                aria-label="Auto-approve"
                aria-checked={auto}
                onClick={() => setAuto(!auto)}
              >
                {auto ? "ON" : "OFF"}
                <span className={auto ? "toggle on" : "toggle"}>
                  <span />
                </span>
              </button>
            </div>
            <p className="pref-note">
              <Icon name="help" size={17} />
              {t(
                "Approving a poster does not publish it.",
                "Approve karne se poster publish nahi hota.",
              )}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
