import React, { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import {
  Store, Plus, Minus, Mic, Home, FileText, Users, User, ChevronRight, ChevronLeft,
  Check, Globe, Phone, Mail, Download, Share2, Bell, LogOut, Landmark,
  ShieldCheck, TrendingUp, X, ArrowUpRight, ArrowDownRight, AlertCircle, RefreshCw, WifiOff,
} from "lucide-react";
import jsPDF from "jspdf";
import { LANGS, t } from "./i18n.js";

/* ---------- palette / tokens -----------------------------------------
   ink    #16231D  (deep market-ledger green-black)
   paper  #F7F4EC  (worn ledger paper)
   canopy #1F5C48  (market-stall awning green — primary)
   naira  #E3A73B  (gold — sales / growth)
   clay   #B4552F  (stamped clay red — expenses)
   thread #7C6A55  (muted thread brown — secondary text)
------------------------------------------------------------------------ */

const T = {
  ink: "#152047", paper: "#F7F4EC", canopy: "#2E7D4F", canopyDeep: "#0F1733",
  naira: "#E3A73B", clay: "#C2472C", thread: "#7C89A8", line: "#DCE2EF",
  card: "#FFFFFF", shadow: "0 1px 3px rgba(21,32,71,0.08)",
};

const BIZ_TYPES = ["Food seller", "Fashion / Fabric", "Provisions", "Pharmacy", "Phone accessories", "Services (tailor, mechanic, etc.)", "Other"];

const naira = (n) => `\u20a6${Number(n || 0).toLocaleString("en-NG")}`;
const todayISO = () => new Date().toISOString().slice(0, 10);

/* ------------------------- local device storage -------------------------
   Session token, chosen language, and a queue of not-yet-synced entries
   all live here — everything else (profile, transactions, debts) is
   fetched fresh from the server. The queue is what makes "Add Sale" and
   "Add Expense" work with no signal, per the spec's offline-first
   requirement: entries save instantly on-device, then sync out whenever
   a connection is available.
--------------------------------------------------------------------------- */
const KEYS = { token: "marketbook-token", language: "marketbook-language", queue: "marketbook-queue" };

// Set this to your deployed backend's URL (e.g. your Render address).
// Baked in at build time since a real site doesn't need a "connect" screen.
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

async function storeGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
async function storeSet(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* best effort */ }
}
async function storeDelete(key) {
  try { localStorage.removeItem(key); } catch (e) { /* best effort */ }
}

function readQueue() {
  try { return JSON.parse(localStorage.getItem(KEYS.queue) || "[]"); } catch (e) { return []; }
}
function writeQueue(q) {
  try { localStorage.setItem(KEYS.queue, JSON.stringify(q)); } catch (e) { /* best effort */ }
}

/* ------------------------------ API client ------------------------------ */

function makeApi(base, token) {
  async function request(path, { method = "GET", body, auth = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth) headers.Authorization = `Bearer ${token || ""}`;
    let res;
    try {
      res = await fetch(`${base.replace(/\/$/, "")}${path}`, {
        method, headers, body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new Error("Couldn't reach the MarketBook API at that address. Check the URL and that the server is running.");
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
    return data;
  }
  return {
    signup: (p) => request("/auth/signup", { method: "POST", body: p, auth: false }),
    login: (p) => request("/auth/login", { method: "POST", body: p, auth: false }),
    getProfile: () => request("/business/profile"),
    updateProfile: (p) => request("/business/profile", { method: "PUT", body: p }),
    getTransactions: () => request("/transactions"),
    addTransaction: (p) => request("/transactions", { method: "POST", body: p }),
    getDebts: () => request("/debts"),
    addDebt: (p) => request("/debts", { method: "POST", body: p }),
    patchDebt: (id, p) => request(`/debts/${id}`, { method: "PATCH", body: p }),
    deleteDebt: (id) => request(`/debts/${id}`, { method: "DELETE" }),
    getHealthScore: () => request("/health-score"),
    getLoanReadiness: () => request("/loan-readiness/readiness"),
  };
}

/* ---------------------------- shell / app ------------------------------- */

export default function MarketBook() {
  const [screen, setScreen] = useState("boot");
  const [token, setToken] = useState(null);
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [debts, setDebts] = useState([]);
  const [entryMode, setEntryMode] = useState("expense");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lang, setLang] = useState("en");
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    (async () => {
      const savedLang = await storeGet(KEYS.language);
      if (savedLang) setLang(savedLang);
      setPendingCount(readQueue().length);
      const savedToken = await storeGet(KEYS.token);
      if (!savedToken) {
        setScreen("splash");
        setTimeout(() => setScreen("language"), 1400);
        return;
      }
      setToken(savedToken);
      await bootstrap(savedToken);
    })();

    const goOnline = () => { setIsOnline(true); flushQueue(); };
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  async function bootstrap(tok) {
    setBusy(true); setError("");
    try {
      const api = makeApi(API_BASE, tok);
      const [{ user }, { transactions: tx }, { debts: db }] = await Promise.all([
        api.getProfile(), api.getTransactions(), api.getDebts(),
      ]);
      setProfile(user); setTransactions(tx); setDebts(db);
      setScreen(user.business_name ? "home" : "bizsetup");
      flushQueue(tok);
    } catch (e) {
      if (!navigator.onLine) {
        // Offline on launch: let the seller keep working from the queue
        // instead of locking them out — this is the offline-first promise.
        setScreen("home");
      } else {
        setError(e.message);
        await storeDelete(KEYS.token);
        setToken(null);
        setScreen("language");
      }
    } finally { setBusy(false); }
  }

  // Sends every queued entry to the server, oldest first. Safe to call
  // repeatedly — entries are removed from the queue only once confirmed
  // saved, so a dropped connection mid-sync just retries next time.
  async function flushQueue(tok) {
    const activeToken = tok || token || (await storeGet(KEYS.token));
    if (!activeToken) return;
    let queue = readQueue();
    if (queue.length === 0) return;
    const api = makeApi(API_BASE, activeToken);
    const stillQueued = [];
    for (const item of queue) {
      try {
        const { transaction } = await api.addTransaction(item.payload);
        setTransactions((prev) => {
          const withoutLocal = prev.filter((t) => t.id !== item.localId);
          return [transaction, ...withoutLocal];
        });
      } catch (e) {
        stillQueued.push(item);
      }
    }
    writeQueue(stillQueued);
    setPendingCount(stillQueued.length);
  }

  async function handleSignup({ name, phone, email }) {
    setBusy(true); setError("");
    try {
      const api = makeApi(API_BASE, null);
      const { token: tok, user } = await api.signup({ name, phone_number: phone, email });
      await storeSet(KEYS.token, tok);
      setToken(tok); setProfile(user);
      setScreen("bizsetup");
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function handleLogin({ phone, email }) {
    setBusy(true); setError("");
    try {
      const api = makeApi(API_BASE, null);
      const { token: tok, user } = await api.login({ phone_number: phone, email });
      await storeSet(KEYS.token, tok);
      setToken(tok);
      await bootstrap(tok);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function handleBizSetup(fields) {
    setBusy(true); setError("");
    try {
      const api = makeApi(API_BASE, token);
      const { user } = await api.updateProfile(fields);
      setProfile(user);
      setScreen("home");
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  // Offline-first: save the entry to the screen and the local queue
  // immediately, then try the network. If the network fails (no signal),
  // the entry stays queued and syncs automatically once back online —
  // the seller never has to wait or retry manually.
  async function handleAddTx(payload) {
    setError("");
    const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimistic = { ...payload, id: localId, pending: true };
    setTransactions((prev) => [optimistic, ...prev]);
    setScreen("home");

    if (!navigator.onLine) {
      const queue = readQueue();
      queue.push({ localId, payload });
      writeQueue(queue);
      setPendingCount(queue.length);
      return;
    }

    try {
      const api = makeApi(API_BASE, token);
      const { transaction } = await api.addTransaction(payload);
      setTransactions((prev) => prev.map((t) => (t.id === localId ? transaction : t)));
    } catch (e) {
      const queue = readQueue();
      queue.push({ localId, payload });
      writeQueue(queue);
      setPendingCount(queue.length);
    }
  }

  async function handleAddDebt(payload) {
    setError("");
    try {
      const api = makeApi(API_BASE, token);
      const { debt } = await api.addDebt(payload);
      setDebts((prev) => [debt, ...prev]);
    } catch (e) { setError(e.message); }
  }

  async function handleUpdateDebt(id, patch) {
    setError("");
    try {
      const api = makeApi(API_BASE, token);
      const { debt } = await api.patchDebt(id, patch);
      setDebts((prev) => prev.map((d) => (d.id === id ? debt : d)));
    } catch (e) { setError(e.message); }
  }

  async function handleDeleteDebt(id) {
    setError("");
    try {
      const api = makeApi(API_BASE, token);
      await api.deleteDebt(id);
      setDebts((prev) => prev.filter((d) => d.id !== id));
    } catch (e) { setError(e.message); }
  }

  async function handleLogout() {
    await storeDelete(KEYS.token);
    setToken(null); setProfile(null); setTransactions([]); setDebts([]);
    setScreen("language");
  }

  async function handleSetLang(code) {
    setLang(code);
    await storeSet(KEYS.language, code);
  }

  const nav = (s) => { setError(""); setScreen(s); };
  const api = makeApi(API_BASE, token);

  return (
    <Shell>
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}
      {!isOnline && <OfflineBanner lang={lang} pendingCount={pendingCount} />}
      {screen === "boot" && <SplashScreen />}
      {screen === "splash" && <SplashScreen />}
      {screen === "language" && <LanguageScreen lang={lang} onNext={(code) => { handleSetLang(code); nav("signup"); }} />}
      {screen === "signup" && <SignupScreen lang={lang} busy={busy} onNext={handleSignup} onLoginInstead={() => nav("login")} />}
      {screen === "login" && <LoginScreen lang={lang} busy={busy} onNext={handleLogin} onSignupInstead={() => nav("signup")} />}
      {screen === "bizsetup" && <BizSetupScreen lang={lang} busy={busy} onFinish={handleBizSetup} />}
      {screen === "home" && profile && (
        <HomeScreen
          lang={lang} profile={profile} transactions={transactions}
          onAdd={(mode) => { setEntryMode(mode); nav("addtx"); }} onNav={nav}
        />
      )}
      {screen === "addtx" && (
        <AddTxScreen lang={lang} mode={entryMode} busy={busy} onCancel={() => nav("home")} onSave={handleAddTx} />
      )}
      {screen === "reports" && (
        <ReportsScreen lang={lang} profile={profile} transactions={transactions} onBack={() => nav("home")} onNav={nav} />
      )}
      {screen === "debt" && (
        <DebtScreen lang={lang} debts={debts} onAdd={handleAddDebt} onUpdate={handleUpdateDebt} onDelete={handleDeleteDebt} onBack={() => nav("home")} onNav={nav} />
      )}
      {screen === "health" && api && (
        <HealthScreen lang={lang} api={api} onBack={() => nav("home")} onNav={nav} />
      )}
      {screen === "loan" && api && (
        <LoanScreen lang={lang} api={api} profile={profile} onBack={() => nav("home")} onNav={nav} />
      )}
      {screen === "profile" && profile && (
        <ProfileScreen lang={lang} profile={profile} onBack={() => nav("home")} onNav={nav}
          onAbout={() => nav("about")} onLogout={handleLogout} onOpenLangPicker={() => setShowLangPicker(true)} />
      )}
      {screen === "editbusiness" && profile && (
        <EditBusinessScreen lang={lang} profile={profile} busy={busy} onBack={() => nav("profile")}
          onSave={async (fields) => { await handleBizSetup(fields); nav("profile"); }} />
      )}
      {screen === "privacy" && <PrivacyScreen lang={lang} onBack={() => nav("profile")} />}
      {screen === "about" && <AboutScreen onBack={() => nav("profile")} />}
      {showLangPicker && (
        <LanguageModal lang={lang} onClose={() => setShowLangPicker(false)}
          onSelect={(code) => { handleSetLang(code); setShowLangPicker(false); }} />
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div style={{
      minHeight: "100vh", background: T.paper, color: T.ink,
      fontFamily: "'Iowan Old Style', 'Georgia', serif",
      display: "flex", justifyContent: "center",
    }}>
      <div style={{
        width: "100%", maxWidth: 420, minHeight: "100vh", background: T.paper,
        position: "relative", boxShadow: "0 0 40px rgba(0,0,0,0.08)", overflow: "hidden",
      }}>
        <style>{`
          * { box-sizing: border-box; }
          .sans { font-family: 'Helvetica Neue', Arial, sans-serif; }
          button { cursor: pointer; font-family: inherit; }
          input, select { font-family: inherit; }
          ::placeholder { color: ${T.thread}; opacity: 0.7; }
          .tap:active { transform: scale(0.98); }
          @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
          @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
        `}</style>
        {children}
      </div>
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  return (
    <div className="sans" style={{
      position: "absolute", top: 10, left: 10, right: 10, zIndex: 50,
      background: "#3A1E14", color: "#F5E7DF", borderRadius: 12, padding: "10px 12px",
      display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12.5, lineHeight: 1.4,
    }}>
      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} color={T.naira} />
      <span style={{ flex: 1 }}>{message}</span>
      <button onClick={onDismiss} className="tap" style={{ background: "none", border: "none", color: "#F5E7DF" }}>
        <X size={15} />
      </button>
    </div>
  );
}

function OfflineBanner({ pendingCount }) {
  return (
    <div className="sans" style={{
      position: "absolute", top: 10, left: 10, right: 10, zIndex: 49,
      background: T.canopyDeep, color: T.paper, borderRadius: 12, padding: "8px 12px",
      display: "flex", gap: 8, alignItems: "center", fontSize: 12, fontWeight: 600,
    }}>
      <WifiOff size={14} color={T.naira} />
      <span>
        No connection — entries save on this phone{pendingCount > 0 ? ` (${pendingCount} waiting to sync)` : ""}.
      </span>
    </div>
  );
}

/* --------------------------- bottom nav / topbar -------------------------- */

function BottomNav({ active, onNav, lang = "en" }) {
  const items = [
    { id: "home", icon: Home, label: t(lang, "home") }, { id: "reports", icon: FileText, label: t(lang, "reports") },
    { id: "debt", icon: Users, label: t(lang, "debt") }, { id: "profile", icon: User, label: t(lang, "profile") },
  ];
  return (
    <div className="sans" style={{
      position: "absolute", bottom: 0, left: 0, right: 0, background: T.card,
      borderTop: `1px solid ${T.line}`, display: "flex", padding: "10px 6px 16px",
    }}>
      {items.map(({ id, icon: Icon, label }) => (
        <button key={id} onClick={() => onNav(id)} className="tap" style={{
          flex: 1, background: "none", border: "none", display: "flex",
          flexDirection: "column", alignItems: "center", gap: 4,
          color: active === id ? T.canopy : T.thread,
        }}>
          <Icon size={20} strokeWidth={active === id ? 2.4 : 1.8} />
          <span style={{ fontSize: 11, fontWeight: active === id ? 700 : 500 }}>{label}</span>
        </button>
      ))}
    </div>
  );
}

function TopBar({ title, onBack }) {
  return (
    <div className="sans" style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 20px 8px" }}>
      {onBack && (
        <button onClick={onBack} className="tap" style={{ background: "none", border: "none", color: T.ink }}>
          <ChevronLeft size={22} />
        </button>
      )}
      <h1 style={{ fontFamily: "inherit", fontSize: 19, fontWeight: 700, letterSpacing: 0.2 }}>{title}</h1>
    </div>
  );
}

/* ---------------------------- screens ---------------------------------- */

function SplashScreen() {
  return (
    <div style={{
      minHeight: "100vh", background: T.canopyDeep, display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14,
    }}>
      <img src="/icon-192.png" alt="MarketBook" style={{ width: 88, height: 88, borderRadius: 20, boxShadow: "0 6px 20px rgba(0,0,0,0.3)" }} />
      <div style={{ color: T.paper, fontSize: 24, fontWeight: 700, letterSpacing: 0.5 }}>MarketBook</div>
      <div className="sans" style={{ color: T.naira, fontSize: 12.5, letterSpacing: 1.5, textTransform: "uppercase" }}>
        Your sales. Your record. Your credit.
      </div>
    </div>
  );
}

function LanguageScreen({ lang, onNext }) {
  const [sel, setSel] = useState(lang || "en");
  return (
    <div style={{ padding: "60px 24px", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14,
        background: T.ink, color: T.paper, marginBottom: 28, boxShadow: "0 4px 16px rgba(15,23,51,0.2)",
      }}>
        <img src="/icon-192.png" alt="MarketBook" style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>MarketBook</div>
          <div className="sans" style={{ fontSize: 11.5, color: T.naira }}>{t(sel, "tagline")}</div>
        </div>
      </div>
      <Globe size={26} color={T.canopy} />
      <h1 style={{ fontSize: 26, marginTop: 18, marginBottom: 6 }}>{t(sel, "chooseLanguage")}</h1>
      <p className="sans" style={{ color: T.thread, fontSize: 14, marginBottom: 28 }}>{t(sel, "changeAnytime")}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {LANGS.map((l) => (
          <button key={l.code} onClick={() => setSel(l.code)} className="tap sans" style={{
            padding: "16px 18px", borderRadius: 14, textAlign: "left", fontSize: 16, fontWeight: 600,
            border: `1.5px solid ${sel === l.code ? T.canopy : T.line}`,
            background: sel === l.code ? "#EAF3EE" : T.card, color: T.ink, boxShadow: T.shadow,
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            {l.label}{sel === l.code && <Check size={18} color={T.canopy} />}
          </button>
        ))}
      </div>
      <div style={{ flex: 1 }} />
      <PrimaryButton onClick={() => onNext(sel)}>{t(sel, "continue")}</PrimaryButton>
    </div>
  );
}

function SignupScreen({ lang = "en", busy, onNext, onLoginInstead }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const valid = name.trim() && phone.trim().length >= 7 && /\S+@\S+\.\S+/.test(email);

  return (
    <div style={{ padding: "48px 24px", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <h1 style={{ fontSize: 26, marginBottom: 6 }}>{t(lang, "createAccount")}</h1>
      <p className="sans" style={{ color: T.thread, fontSize: 14, marginBottom: 26 }}>
        {t(lang, "justNamePhoneEmail")}
      </p>
      <Field label={t(lang, "fullName")}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Amina Bello" style={inputStyle} /></Field>
      <Field label={t(lang, "phoneNumber")} icon={<Phone size={15} color={T.thread} />}>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080X XXX XXXX" type="tel" style={inputStyle} />
      </Field>
      <Field label={t(lang, "emailAddress")} icon={<Mail size={15} color={T.thread} />}>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" style={inputStyle} />
      </Field>
      <div style={{ flex: 1 }} />
      <PrimaryButton disabled={!valid || busy} onClick={() => onNext({ name, phone, email })}>
        {busy ? "Creating account…" : t(lang, "continue")}
      </PrimaryButton>
      <button onClick={onLoginInstead} className="tap sans" style={{
        background: "none", border: "none", color: T.canopy, fontSize: 13.5, fontWeight: 600,
        marginTop: 14, textAlign: "center",
      }}>{t(lang, "alreadyHaveAccount")}</button>
      <p className="sans" style={{ color: T.thread, fontSize: 11.5, marginTop: 12, textAlign: "center" }}>
        By continuing you agree to MarketBook's Privacy Policy.
      </p>
    </div>
  );
}

function LoginScreen({ lang = "en", busy, onNext, onSignupInstead }) {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const valid = phone.trim().length >= 7 && /\S+@\S+\.\S+/.test(email);

  return (
    <div style={{ padding: "48px 24px", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <h1 style={{ fontSize: 26, marginBottom: 6 }}>{t(lang, "logIn")}</h1>
      <p className="sans" style={{ color: T.thread, fontSize: 14, marginBottom: 26 }}>
        {t(lang, "loginPrompt")}
      </p>
      <Field label={t(lang, "phoneNumber")} icon={<Phone size={15} color={T.thread} />}>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080X XXX XXXX" type="tel" style={inputStyle} />
      </Field>
      <Field label={t(lang, "emailAddress")} icon={<Mail size={15} color={T.thread} />}>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" style={inputStyle} />
      </Field>
      <div style={{ flex: 1 }} />
      <PrimaryButton disabled={!valid || busy} onClick={() => onNext({ phone, email })}>
        {busy ? "…" : t(lang, "logIn")}
      </PrimaryButton>
      <button onClick={onSignupInstead} className="tap sans" style={{
        background: "none", border: "none", color: T.canopy, fontSize: 13.5, fontWeight: 600,
        marginTop: 14, textAlign: "center",
      }}>{t(lang, "newHere")}</button>
    </div>
  );
}

function BizSetupScreen({ lang = "en", busy, onFinish }) {
  const [businessName, setBusinessName] = useState("");
  const [type, setType] = useState(BIZ_TYPES[0]);
  const [state, setStateV] = useState("");
  const [town, setTown] = useState("");
  const valid = businessName.trim() && state.trim() && town.trim();

  return (
    <div style={{ padding: "48px 24px", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <h1 style={{ fontSize: 26, marginBottom: 6 }}>{t(lang, "tellUsBusiness")}</h1>
      <p className="sans" style={{ color: T.thread, fontSize: 14, marginBottom: 26 }}>
        This helps us build your record and match you to lenders later.
      </p>
      <Field label={t(lang, "businessName")}>
        <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Amina Provisions Store" style={inputStyle} />
      </Field>
      <Field label={t(lang, "businessType")}>
        <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
          {BIZ_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
        </select>
      </Field>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}><Field label={t(lang, "state")}><input value={state} onChange={(e) => setStateV(e.target.value)} placeholder="Adamawa" style={inputStyle} /></Field></div>
        <div style={{ flex: 1 }}><Field label={t(lang, "town")}><input value={town} onChange={(e) => setTown(e.target.value)} placeholder="Yola" style={inputStyle} /></Field></div>
      </div>
      <div style={{ flex: 1 }} />
      <PrimaryButton disabled={!valid || busy} onClick={() => onFinish({ business_name: businessName, business_type: type, state, town })}>
        {busy ? t(lang, "saving") : t(lang, "finishSetup")}
      </PrimaryButton>
    </div>
  );
}

function HomeScreen({ lang = "en", profile, transactions, onAdd, onNav }) {
  const today = todayISO();
  const todays = transactions.filter((t) => t.date === today);
  const sales = todays.filter((t) => t.type === "sale").reduce((s, t) => s + t.amount, 0);
  const expenses = todays.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const profit = sales - expenses;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t(lang, "goodMorning") : hour < 17 ? t(lang, "goodAfternoon") : t(lang, "goodEvening");

  return (
    <div style={{ paddingBottom: 90 }}>
      <div style={{ padding: "22px 20px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div className="sans" style={{ color: T.thread, fontSize: 13 }}>{greeting},</div>
            <div style={{ fontSize: 21, fontWeight: 700 }}>{profile.business_name}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button onClick={() => onNav("health")} className="tap" style={{
              width: 46, height: 46, borderRadius: 999, background: T.canopy, border: "none",
              display: "flex", alignItems: "center", justifyContent: "center", color: T.paper,
              boxShadow: "0 2px 6px rgba(21,32,71,0.18)",
            }} title="View health score"><TrendingUp size={19} /></button>
          </div>
        </div>

        <div style={{
          marginTop: 20, background: T.ink, borderRadius: 18, padding: "20px 20px 18px", color: T.paper,
          boxShadow: "0 4px 16px rgba(15,23,51,0.25)",
          backgroundImage: `radial-gradient(circle at 90% -10%, ${T.canopy} 0%, transparent 55%)`,
        }}>
          <div className="sans" style={{ fontSize: 12, letterSpacing: 1, textTransform: "uppercase", opacity: 0.7 }}>{t(lang, "todaysSummary")}</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
            <SummaryStat label={t(lang, "sales")} value={sales} color={T.naira} />
            <SummaryStat label={t(lang, "expenses")} value={expenses} color="#E38A6E" />
          </div>
          <div style={{ height: 1, background: "rgba(255,255,255,0.15)", margin: "14px 0" }} />
          <div className="sans" style={{ fontSize: 12, opacity: 0.7, marginBottom: 2 }}>{t(lang, "profitToday")}</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: profit >= 0 ? T.naira : "#E38A6E" }}>{naira(profit)}</div>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
          <button onClick={() => onAdd("sale")} className="tap sans" style={{
            flex: 1, background: T.canopy, color: T.paper, border: "none", borderRadius: 14,
            padding: "16px 0", fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          }}><Plus size={17} /> {t(lang, "addSale")}</button>
          <button onClick={() => onAdd("expense")} className="tap sans" style={{
            flex: 1, background: T.card, color: T.clay, border: `1.5px solid ${T.clay}`, borderRadius: 14,
            padding: "16px 0", fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          }}><Minus size={17} /> {t(lang, "addExpense")}</button>
        </div>

        <div style={{ marginTop: 26, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>{t(lang, "recentEntries")}</h3>
          <button onClick={() => onNav("reports")} className="tap sans" style={{ background: "none", border: "none", color: T.canopy, fontSize: 13, fontWeight: 600 }}>{t(lang, "seeAll")}</button>
        </div>
        <div style={{ marginTop: 8 }}>
          {transactions.length === 0 && <EmptyNote text={t(lang, "noEntriesYet")} />}
          {transactions.slice(0, 6).map((tx) => <TxRow key={tx.id} t={tx} />)}
        </div>
      </div>
      <BottomNav active="home" onNav={onNav} lang={lang} />
    </div>
  );
}

function SummaryStat({ label, value, color }) {
  return (
    <div>
      <div className="sans" style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
      <div style={{ fontSize: 19, fontWeight: 700, color }}>{naira(value)}</div>
    </div>
  );
}

function TxRow({ t }) {
  const isSale = t.type === "sale";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 4px", borderBottom: `1px solid ${T.line}` }}>
      <div style={{
        width: 36, height: 36, borderRadius: 10, background: isSale ? "#EAF3EE" : "#F5E7DF",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>
        {isSale ? <ArrowUpRight size={17} color={T.canopy} /> : <ArrowDownRight size={17} color={T.clay} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="sans" style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 6 }}>
          {t.description || (isSale ? "Sale" : "Expense")}
          {t.pending && (
            <span title="Waiting to sync" style={{
              width: 6, height: 6, borderRadius: 999, background: T.naira, display: "inline-block", flexShrink: 0,
            }} />
          )}
        </div>
        <div className="sans" style={{ fontSize: 11.5, color: T.thread }}>
          {t.date}{t.category ? ` · ${t.category}` : ""}{t.pending ? " · saved on phone" : ""}
        </div>
      </div>
      <div className="sans" style={{ fontWeight: 700, fontSize: 14, color: isSale ? T.canopy : T.clay }}>
        {isSale ? "+" : "-"}{naira(t.amount)}
      </div>
    </div>
  );
}

function EmptyNote({ text }) {
  return (
    <div className="sans" style={{
      padding: "22px 16px", textAlign: "center", color: T.thread, fontSize: 13.5,
      border: `1.5px dashed ${T.line}`, borderRadius: 14, marginTop: 6,
    }}>{text}</div>
  );
}

const SPEECH_LOCALES = { en: "en-NG", ha: "ha", pcm: "en-NG", yo: "yo-NG", ig: "ig-NG" };

function AddTxScreen({ lang = "en", mode, busy, onCancel, onSave }) {
  const isSale = mode === "sale";
  const [style_, setStyleMode] = useState("day");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Stock");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef(null);
  const accent = isSale ? T.canopy : T.clay;

  // Real speech-to-text via the browser's Web Speech API, restricted to
  // this field only — money amounts stay keypad-only per the spec, since
  // a misheard number is a real bookkeeping mistake.
  const handleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Voice input isn't supported in this browser. Try typing instead, or use Chrome on Android.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    setVoiceError("");
    const recognition = new SpeechRecognition();
    recognition.lang = SPEECH_LOCALES[lang] || "en-NG";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onerror = (e) => {
      setListening(false);
      setVoiceError(e.error === "not-allowed"
        ? "Microphone access was blocked. Allow it in your browser settings to use voice input."
        : "Didn't catch that — try again or type it in.");
    };
    recognition.onresult = (e) => {
      const heard = e.results?.[0]?.[0]?.transcript;
      if (heard) setDesc((d) => (d ? `${d} ${heard}` : heard));
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div style={{ padding: "18px 20px 30px", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <button onClick={onCancel} className="tap" style={{ background: "none", border: "none" }}><X size={22} /></button>
        <div style={{ fontWeight: 700 }}>{isSale ? t(lang, "addSale") : t(lang, "addExpense")}</div>
        <div style={{ width: 22 }} />
      </div>

      <div className="sans" style={{ display: "flex", background: T.line, borderRadius: 12, padding: 4, marginTop: 18 }}>
        {[{ id: "single", label: t(lang, "singleItem") }, { id: "day", label: t(lang, "dayTotal") }].map((o) => (
          <button key={o.id} onClick={() => setStyleMode(o.id)} className="tap" style={{
            flex: 1, padding: "9px 0", borderRadius: 9, border: "none", fontSize: 13, fontWeight: 700,
            background: style_ === o.id ? T.card : "transparent", color: style_ === o.id ? T.ink : T.thread,
          }}>{o.label}</button>
        ))}
      </div>

      <div className="sans" style={{
        marginTop: 14, padding: "12px 14px", borderRadius: 12, fontSize: 12.5, lineHeight: 1.5,
        background: isSale ? "#EAF3EE" : "#F5E7DF", color: T.ink,
      }}>
        {style_ === "day"
          ? `${t(lang, "noNeedListItem")} ${isSale ? t(lang, "sales").toLowerCase() : t(lang, "expenses").toLowerCase()}, e.g. ${naira(isSale ? 60000 : 200000)}.`
          : t(lang, "logThisTransaction")}
      </div>

      <div style={{ marginTop: 26, textAlign: "center" }}>
        <div className="sans" style={{ color: T.thread, fontSize: 12, marginBottom: 6 }}>{t(lang, "amount")}</div>
        <div style={{ fontSize: 40, fontWeight: 800, color: accent }}>{"\u20a6"}{amount || "0"}</div>
      </div>
      <Keypad value={amount} onChange={setAmount} accent={accent} />

      <div style={{ marginTop: 8 }}>
        <div className="sans" style={{ fontSize: 12, color: T.thread, marginBottom: 6 }}>
          {isSale ? t(lang, "whatDidYouSell") : t(lang, "whatWasThisFor")}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={desc} onChange={(e) => setDesc(e.target.value)}
            placeholder={isSale ? "e.g. 5 bags of rice" : "e.g. transport, stock"} style={{ ...inputStyle, flex: 1 }} />
          <button onClick={handleVoice} className="tap" title={listening ? "Listening… tap to stop" : "Tap to speak"} style={{
            width: 46, borderRadius: 12, border: `1.5px solid ${T.line}`,
            background: listening ? accent : T.card, color: listening ? "#fff" : T.thread,
            animation: listening ? "pulse 1s infinite" : "none", boxShadow: T.shadow,
          }}><Mic size={18} /></button>
        </div>
        {voiceError && (
          <div className="sans" style={{ fontSize: 11.5, color: T.clay, marginTop: 6 }}>{voiceError}</div>
        )}
      </div>

      {!isSale && (
        <div style={{ marginTop: 14 }}>
          <div className="sans" style={{ fontSize: 12, color: T.thread, marginBottom: 6 }}>{t(lang, "category")}</div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
            {["Stock", "Transport", "Rent", "Other"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}

      <div style={{ flex: 1 }} />
      <PrimaryButton
        color={accent}
        dark
        disabled={!amount || Number(amount) <= 0 || busy}
        onClick={() => onSave({
          type: mode, amount: Number(amount), description: desc,
          category: isSale ? null : category, entry_mode: style_, date: todayISO(),
        })}
      >{busy ? t(lang, "saving") : t(lang, "save")}</PrimaryButton>
    </div>
  );
}

function Keypad({ value, onChange, accent }) {
  const keys = ["1","2","3","4","5","6","7","8","9","000","0","⌫"];
  const press = (k) => {
    if (k === "⌫") return onChange(value.slice(0, -1));
    if (value.replace(".", "").length >= 9) return;
    onChange(value + k);
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 18 }}>
      {keys.map((k) => (
        <button key={k} onClick={() => press(k)} className="tap sans" style={{
          padding: "14px 0", borderRadius: 12, border: `1px solid ${T.line}`, background: T.card,
          fontSize: 18, fontWeight: 700, color: k === "⌫" ? accent : T.ink,
        }}>{k}</button>
      ))}
    </div>
  );
}

// Builds an actual downloadable PDF report — business name, date range,
// totals, and the transaction list — matching spec section 6.5.
function exportTransactionsPDF(profile, transactions, period) {
  const doc = new jsPDF();
  const businessName = profile?.business_name || "MarketBook Seller";
  const sales = transactions.filter((t) => t.type === "sale").reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  doc.setFontSize(18);
  doc.text("MarketBook Report", 14, 20);
  doc.setFontSize(11);
  doc.text(businessName, 14, 28);
  doc.setFontSize(9);
  doc.text(`Period: ${period} · Generated ${new Date().toLocaleDateString()}`, 14, 34);

  doc.setFontSize(11);
  doc.text(`Total sales: ${naira(sales)}`, 14, 46);
  doc.text(`Total expenses: ${naira(expenses)}`, 14, 53);
  doc.text(`Profit: ${naira(sales - expenses)}`, 14, 60);

  doc.setFontSize(9);
  let y = 72;
  doc.text("Date", 14, y);
  doc.text("Type", 50, y);
  doc.text("Description", 80, y);
  doc.text("Amount", 180, y, { align: "right" });
  y += 6;
  doc.line(14, y - 4, 196, y - 4);

  transactions.slice(0, 60).forEach((tx) => {
    if (y > 280) { doc.addPage(); y = 20; }
    doc.text(tx.date, 14, y);
    doc.text(tx.type === "sale" ? "Sale" : "Expense", 50, y);
    doc.text((tx.description || tx.category || "-").slice(0, 40), 80, y);
    doc.text(naira(tx.amount), 180, y, { align: "right" });
    y += 6;
  });

  doc.save(`marketbook-report-${todayISO()}.pdf`);
}

function ReportsScreen({ lang = "en", profile, transactions, onBack, onNav }) {
  const [period, setPeriod] = useState("weekly");
  const buckets = buildBuckets(transactions, period);
  const totals = buckets.reduce((a, b) => ({ sales: a.sales + b.Sales, expenses: a.expenses + b.Expenses }), { sales: 0, expenses: 0 });

  return (
    <div style={{ paddingBottom: 90 }}>
      <TopBar title={t(lang, "reports")} onBack={onBack} />
      <div style={{ padding: "0 20px" }}>
        <div className="sans" style={{ display: "flex", background: T.line, borderRadius: 12, padding: 4 }}>
          {["daily", "weekly", "monthly"].map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className="tap" style={{
              flex: 1, padding: "8px 0", borderRadius: 9, border: "none",
              fontSize: 13, fontWeight: 700, background: period === p ? T.card : "transparent",
              color: period === p ? T.ink : T.thread,
            }}>{t(lang, p)}</button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <MiniStat label={t(lang, "totalSales")} value={totals.sales} color={T.canopy} />
          <MiniStat label={t(lang, "totalExpenses")} value={totals.expenses} color={T.clay} />
          <MiniStat label={t(lang, "profit")} value={totals.sales - totals.expenses} color={T.naira} />
        </div>

        <div style={{ marginTop: 20, background: T.card, borderRadius: 16, padding: "16px 8px 4px", border: `1px solid ${T.line}`, boxShadow: T.shadow }}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={buckets} margin={{ left: -18, right: 8 }}>
              <CartesianGrid stroke={T.line} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: T.thread }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: T.thread }} axisLine={false} tickLine={false} width={40} />
              <Tooltip formatter={(v) => naira(v)} contentStyle={{ fontSize: 12, borderRadius: 10 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Sales" fill={T.canopy} radius={[3,3,0,0]} />
              <Bar dataKey="Expenses" fill={T.clay} radius={[3,3,0,0]} />
              <Bar dataKey="Profit" fill={T.naira} radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>{t(lang, "allTransactions")}</h3>
          <button
            onClick={() => exportTransactionsPDF(profile, transactions, period)}
            className="tap sans"
            style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: T.canopy, fontSize: 12.5, fontWeight: 600 }}
          >
            <Download size={14} /> {t(lang, "exportPDF")}
          </button>
        </div>
        <div style={{ marginTop: 4 }}>
          {transactions.length === 0 && <EmptyNote text={t(lang, "nothingRecorded")} />}
          {transactions.map((t) => <TxRow key={t.id} t={t} />)}
        </div>
      </div>
      <BottomNav active="reports" onNav={onNav} lang={lang} />
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ flex: 1, background: T.card, border: `1px solid ${T.line}`, borderRadius: 12, padding: "10px 10px" }}>
      <div className="sans" style={{ fontSize: 10.5, color: T.thread }}>{label}</div>
      <div style={{ fontSize: 14.5, fontWeight: 800, color, marginTop: 3 }}>{naira(value)}</div>
    </div>
  );
}

function buildBuckets(transactions, period) {
  const byKey = {};
  transactions.forEach((t) => {
    const d = new Date(t.date);
    let key, label;
    if (period === "daily") { key = t.date; label = t.date.slice(5); }
    else if (period === "monthly") { key = t.date.slice(0, 7); label = key; }
    else {
      const onejan = new Date(d.getFullYear(), 0, 1);
      const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
      key = `${d.getFullYear()}-W${week}`; label = `Wk ${week}`;
    }
    byKey[key] = byKey[key] || { label, Sales: 0, Expenses: 0 };
    byKey[key][t.type === "sale" ? "Sales" : "Expenses"] += t.amount;
  });
  return Object.keys(byKey).sort().slice(-8).map((k) => ({ ...byKey[k], Profit: byKey[k].Sales - byKey[k].Expenses }));
}

function DebtScreen({ lang = "en", debts, onAdd, onUpdate, onDelete, onBack, onNav }) {
  const [tab, setTab] = useState("owed_to_me");
  const [showForm, setShowForm] = useState(false);
  const list = debts.filter((d) => d.type === tab);
  const totalOwed = list.filter((d) => d.status === "unpaid").reduce((s, d) => s + d.amount, 0);

  return (
    <div style={{ paddingBottom: 90 }}>
      <TopBar title={t(lang, "debtTracker")} onBack={onBack} />
      <div style={{ padding: "0 20px" }}>
        <div className="sans" style={{ display: "flex", background: T.line, borderRadius: 12, padding: 4 }}>
          {[{ id: "owed_to_me", label: t(lang, "owedToMe") }, { id: "i_owe", label: t(lang, "iOwe") }].map((o) => (
            <button key={o.id} onClick={() => setTab(o.id)} className="tap" style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", fontSize: 13, fontWeight: 700,
              background: tab === o.id ? T.card : "transparent", color: tab === o.id ? T.ink : T.thread,
            }}>{o.label}</button>
          ))}
        </div>

        <div style={{ marginTop: 16, background: T.ink, borderRadius: 14, padding: 16, color: T.paper, display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 4px 16px rgba(15,23,51,0.2)" }}>
          <div>
            <div className="sans" style={{ fontSize: 11.5, opacity: 0.7 }}>{t(lang, "outstandingUnpaid")}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: T.naira }}>{naira(totalOwed)}</div>
          </div>
          <button onClick={() => setShowForm(true)} className="tap sans" style={{
            background: T.naira, color: T.canopyDeep, border: "none", borderRadius: 10, padding: "9px 12px",
            fontSize: 12.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 5,
          }}><Plus size={14} /> {t(lang, "add")}</button>
        </div>

        <div style={{ marginTop: 14 }}>
          {list.length === 0 && <EmptyNote text={t(lang, "noRecordsYet")} />}
          {list.map((d) => (
            <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 4px", borderBottom: `1px solid ${T.line}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="sans" style={{ fontWeight: 700, fontSize: 14 }}>{d.person_name}</div>
                <div className="sans" style={{ fontSize: 11.5, color: T.thread }}>{d.date}{d.reason ? ` · ${d.reason}` : ""}</div>
              </div>
              <div className="sans" style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" }}>{naira(d.amount)}</div>
              <button onClick={() => onUpdate(d.id, { status: d.status === "paid" ? "unpaid" : "paid" })}
                className="tap sans" style={{
                  fontSize: 11, fontWeight: 700, padding: "6px 9px", borderRadius: 8, border: "none",
                  background: d.status === "paid" ? "#EAF3EE" : "#F5E7DF",
                  color: d.status === "paid" ? T.canopy : T.clay, whiteSpace: "nowrap",
                }}>{d.status === "paid" ? t(lang, "paid") : t(lang, "unpaid")}</button>
              {d.status === "paid" && (
                <button
                  onClick={() => { if (confirm(`Remove this settled record for ${d.person_name}?`)) onDelete(d.id); }}
                  className="tap" title="Remove settled record"
                  style={{ background: "none", border: "none", color: T.clay, padding: 4, flexShrink: 0 }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      {showForm && <DebtForm lang={lang} type={tab} onClose={() => setShowForm(false)} onSave={(d) => { onAdd(d); setShowForm(false); }} />}
      <BottomNav active="debt" onNav={onNav} lang={lang} />
    </div>
  );
}

function DebtForm({ lang = "en", type, onClose, onSave }) {
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const valid = person.trim() && Number(amount) > 0;
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(15,23,51,0.55)", display: "flex", alignItems: "flex-end", zIndex: 20 }}>
      <div style={{ background: T.paper, width: "100%", borderRadius: "20px 20px 0 0", padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700 }}>{type === "owed_to_me" ? "Add: they owe me" : "Add: I owe them"}</h3>
          <button onClick={onClose} className="tap" style={{ background: "none", border: "none" }}><X size={20} /></button>
        </div>
        <Field label={t(lang, "name")}><input value={person} onChange={(e) => setPerson(e.target.value)} placeholder="e.g. Musa Ibrahim" style={inputStyle} /></Field>
        <Field label={t(lang, "amount")}><input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g,""))} placeholder="0" inputMode="numeric" style={inputStyle} /></Field>
        <Field label={t(lang, "reason")}><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. bag of rice on credit" style={inputStyle} /></Field>
        <PrimaryButton disabled={!valid} onClick={() => onSave({ person_name: person, amount: Number(amount), reason, type, date: todayISO() })}>
          {t(lang, "saveRecord")}
        </PrimaryButton>
      </div>
    </div>
  );
}

function HealthScreen({ lang = "en", api, onBack, onNav }) {
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.getHealthScore();
        if (!cancelled) setState({ loading: false, error: "", data: res });
      } catch (e) {
        if (!cancelled) setState({ loading: false, error: e.message, data: null });
      }
    })();
    return () => { cancelled = true; };
  }, [api]);

  return (
    <div style={{ paddingBottom: 90 }}>
      <TopBar title={t(lang, "businessHealthScore")} onBack={onBack} />
      <div style={{ padding: "10px 20px" }}>
        {state.loading && <LoadingNote />}
        {!state.loading && state.error && <ErrorNote message={state.error} />}
        {!state.loading && state.data && (
          <>
            <div style={{ display: "flex", justifyContent: "center", margin: "10px 0 20px" }}>
              <ScoreRing score={state.data.score} />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <MiniStat label={t(lang, "daysLogged")} value={state.data.days_logged} color={T.canopy} />
              <MiniStat label={t(lang, "score")} value={state.data.score} color={T.naira} />
            </div>
            <div style={{ marginTop: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>How this is calculated</h3>
              <Breakdown label="Consistency" sub="Days logged vs. days active" weight="40%" icon={Check} />
              <Breakdown label="Profit trend" sub="Increasing, stable, or declining" weight="30%" icon={TrendingUp} />
              <Breakdown label="Record length" sub="Older, longer records score higher" weight="30%" icon={FileText} />
            </div>
            {state.data.score < 80 && (
              <div style={{ marginTop: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Tips to improve your score</h3>
                <div className="sans" style={{ padding: "10px 12px", background: T.card, border: `1px solid ${T.line}`, borderRadius: 10, fontSize: 13 }}>
                  Log a sale or expense every day, even small ones — consistency counts for the most of your score.
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <BottomNav active="home" onNav={onNav} lang={lang} />
    </div>
  );
}

function ScoreRing({ score }) {
  const r = 62, c = 2 * Math.PI * r;
  const off = c - (score / 100) * c;
  return (
    <svg width={160} height={160}>
      <circle cx={80} cy={80} r={r} stroke={T.line} strokeWidth={14} fill="none" />
      <circle cx={80} cy={80} r={r} stroke={T.canopy} strokeWidth={14} fill="none"
        strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
        transform="rotate(-90 80 80)" style={{ transition: "stroke-dashoffset 0.6s ease" }} />
      <text x={80} y={78} textAnchor="middle" fontSize={34} fontWeight={800} fill={T.ink}>{score}</text>
      <text x={80} y={100} textAnchor="middle" fontSize={12} fill={T.thread} className="sans">/ 100</text>
    </svg>
  );
}

function Breakdown({ label, sub, weight, icon: Icon }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${T.line}` }}>
      <div style={{ width: 34, height: 34, borderRadius: 9, background: "#EAF3EE", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={16} color={T.canopy} />
      </div>
      <div style={{ flex: 1 }}>
        <div className="sans" style={{ fontSize: 13.5, fontWeight: 700 }}>{label}</div>
        <div className="sans" style={{ fontSize: 11.5, color: T.thread }}>{sub}</div>
      </div>
      <div className="sans" style={{ fontSize: 12.5, fontWeight: 800, color: T.naira }}>{weight}</div>
    </div>
  );
}

// Builds the loan-readiness report as a real PDF (spec section 4.4 / 11).
function exportLoanReadinessPDF(profile, data) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text("MarketBook — Loan-Readiness Report", 14, 20);
  doc.setFontSize(12);
  doc.text(profile?.business_name || "Seller", 14, 30);
  doc.setFontSize(9);
  doc.text(`Generated ${new Date().toLocaleDateString()}`, 14, 36);

  doc.setFontSize(11);
  doc.text(`Average monthly income: ${naira(data.avg_monthly_income)}`, 14, 50);
  doc.text(`Months of active record: ${data.months_of_history}`, 14, 58);
  doc.text(`Business Health Score: ${data.score} / 100`, 14, 66);
  doc.text(`Loan-ready: ${data.ready ? "Yes" : "Not yet"}`, 14, 74);

  if (!data.ready && data.requirements_if_not_ready?.length) {
    doc.setFontSize(10);
    doc.text("To become loan-ready:", 14, 86);
    data.requirements_if_not_ready.forEach((r, i) => doc.text(`- ${r}`, 18, 93 + i * 6));
  } else if (data.offers?.length) {
    doc.setFontSize(10);
    doc.text("Available partner offers:", 14, 86);
    data.offers.forEach((o, i) => {
      const y = 93 + i * 7;
      doc.text(`${o.bank} — up to ${naira(o.max_amount)}, ${o.interest_rate}% over ${o.term_months} months`, 18, y);
    });
  }

  doc.save(`marketbook-loan-readiness-${todayISO()}.pdf`);
}

async function shareLoanReport(profile, data) {
  const text = `MarketBook loan-readiness for ${profile?.business_name}: score ${data.score}/100, ` +
    `avg monthly income ${naira(data.avg_monthly_income)}, ${data.months_of_history} months of record.`;
  if (navigator.share) {
    try { await navigator.share({ title: "MarketBook Loan-Readiness", text }); } catch (e) { /* user cancelled */ }
  } else {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied to clipboard — paste it wherever you'd like to share it.");
    } catch (e) {
      alert(text);
    }
  }
}

function LoanScreen({ lang = "en", api, profile, onBack, onNav }) {
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.getLoanReadiness();
        if (!cancelled) setState({ loading: false, error: "", data: res });
      } catch (e) {
        if (!cancelled) setState({ loading: false, error: e.message, data: null });
      }
    })();
    return () => { cancelled = true; };
  }, [api]);

  return (
    <div style={{ paddingBottom: 90 }}>
      <TopBar title={t(lang, "loanReadiness")} onBack={onBack} />
      <div style={{ padding: "10px 20px" }}>
        {state.loading && <LoadingNote />}
        {!state.loading && state.error && <ErrorNote message={state.error} />}
        {!state.loading && state.data && (
          <>
            <div style={{ background: T.ink, borderRadius: 16, padding: 18, color: T.paper, boxShadow: "0 4px 16px rgba(15,23,51,0.2)" }}>
              <div className="sans" style={{ fontSize: 12, opacity: 0.7, textTransform: "uppercase", letterSpacing: 1 }}>
                Summary for {profile?.business_name}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
                <div><div className="sans" style={{ fontSize: 11, opacity: 0.7 }}>Avg. monthly income</div><div style={{ fontWeight: 800, color: T.naira }}>{naira(state.data.avg_monthly_income)}</div></div>
                <div><div className="sans" style={{ fontSize: 11, opacity: 0.7 }}>Months of history</div><div style={{ fontWeight: 800 }}>{state.data.months_of_history}</div></div>
                <div><div className="sans" style={{ fontSize: 11, opacity: 0.7 }}>Health score</div><div style={{ fontWeight: 800, color: T.naira }}>{state.data.score}/100</div></div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button
                onClick={() => shareLoanReport(profile, state.data)}
                className="tap sans"
                style={{
                  flex: 1, background: T.canopy, color: T.paper, border: "none", borderRadius: 12, padding: "12px 0",
                  fontSize: 13.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                }}><Share2 size={15} /> Share report</button>
              <button
                onClick={() => exportLoanReadinessPDF(profile, state.data)}
                className="tap sans"
                style={{
                  flex: 1, background: T.card, border: `1.5px solid ${T.line}`, borderRadius: 12, padding: "12px 0",
                  fontSize: 13.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                }}><Download size={15} /> Download PDF</button>
            </div>

            {!state.data.ready ? (
              <div className="sans" style={{ marginTop: 20, padding: "16px 14px", background: "#F5E7DF", borderRadius: 12, fontSize: 13.5 }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Not quite loan-ready yet</div>
                {(state.data.requirements_if_not_ready || []).map((r, i) => <div key={i}>• {r}</div>)}
              </div>
            ) : (
              <>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginTop: 22, marginBottom: 8 }}>Available partner offers</h3>
                {state.data.offers.map((o) => (
                  <div key={o.id} style={{ border: `1px solid ${T.line}`, borderRadius: 12, padding: 14, marginBottom: 10, background: T.card }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Landmark size={17} color={T.canopy} />
                      <div className="sans" style={{ fontWeight: 700, fontSize: 14 }}>{o.bank}</div>
                    </div>
                    <div className="sans" style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 12.5, color: T.thread }}>
                      <span>Up to {naira(o.max_amount)}</span><span>{o.interest_rate}% interest</span><span>{o.term_months} months</span>
                    </div>
                    <button className="tap sans" style={{
                      marginTop: 10, width: "100%", background: T.naira, color: T.canopyDeep, border: "none",
                      borderRadius: 9, padding: "9px 0", fontWeight: 800, fontSize: 12.5,
                    }}>Apply to this lender</button>
                  </div>
                ))}
                <div className="sans" style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 6, color: T.thread, fontSize: 11.5 }}>
                  <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>Your record is only shared with a lender when you apply. Applying requires one-time BVN/NIN verification.</span>
                </div>
              </>
            )}
          </>
        )}
      </div>
      <BottomNav active="home" onNav={onNav} lang={lang} />
    </div>
  );
}

function LanguageModal({ lang, onClose, onSelect }) {
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(15,23,51,0.55)", display: "flex", alignItems: "flex-end", zIndex: 30 }}>
      <div style={{ background: T.paper, width: "100%", borderRadius: "20px 20px 0 0", padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700 }}>{t(lang, "chooseLanguage")}</h3>
          <button onClick={onClose} className="tap" style={{ background: "none", border: "none" }}><X size={20} /></button>
        </div>
        {LANGS.map((l) => (
          <button key={l.code} onClick={() => onSelect(l.code)} className="tap sans" style={{
            width: "100%", padding: "14px 16px", borderRadius: 12, textAlign: "left", fontSize: 15, fontWeight: 600, marginBottom: 8,
            border: `1.5px solid ${lang === l.code ? T.canopy : T.line}`,
            background: lang === l.code ? "#EAF3EE" : T.card, color: T.ink, boxShadow: T.shadow,
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            {l.label}{lang === l.code && <Check size={16} color={T.canopy} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function LangPill({ lang, onClick }) {
  const code = (lang || "en").toUpperCase();
  return (
    <button onClick={onClick} className="tap sans" style={{
      display: "flex", alignItems: "center", gap: 5, padding: "7px 11px", borderRadius: 999,
      background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.25)", color: T.paper,
      fontSize: 12, fontWeight: 700,
    }}>
      <Globe size={13} /> {code}
    </button>
  );
}

function ProfileScreen({ lang = "en", profile, onBack, onNav, onAbout, onLogout, onOpenLangPicker }) {
  return (
    <div style={{ paddingBottom: 90 }}>
      <TopBar title={t(lang, "profileSettings")} onBack={onBack} />
      <div style={{ padding: "6px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px", background: T.card, border: `1px solid ${T.line}`, borderRadius: 14, boxShadow: T.shadow }}>
          <div style={{ width: 52, height: 52, borderRadius: 999, background: T.canopy, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Store size={24} color={T.paper} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{profile.business_name}</div>
            <div className="sans" style={{ fontSize: 12.5, color: T.thread }}>{profile.business_type} · {profile.town}, {profile.state}</div>
          </div>
        </div>

        <SettingsRow icon={Store} label={t(lang, "editBusinessInfo")} onClick={() => onNav("editbusiness")} />
        <SettingsRow icon={Globe} label={`${t(lang, "changeLanguage")} (${LANGS.find((l) => l.code === lang)?.label || "English"})`} onClick={onOpenLangPicker} />
        <SettingsRow icon={Bell} label={t(lang, "notificationSettings")} />
        <SettingsRow icon={FileText} label={t(lang, "privacyTerms")} onClick={() => onNav("privacy")} />
        <SettingsRow icon={User} label={t(lang, "aboutUs")} onClick={onAbout} />
        <SettingsRow icon={LogOut} label={t(lang, "logOut")} danger onClick={onLogout} />
      </div>
      <BottomNav active="profile" onNav={onNav} lang={lang} />
    </div>
  );
}

function SettingsRow({ icon: Icon, label, danger, onClick }) {
  return (
    <button onClick={onClick} className="tap sans" style={{
      width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "14px 4px",
      borderBottom: `1px solid ${T.line}`, background: "none", border: "none", borderBottomColor: T.line,
      color: danger ? T.clay : T.ink, textAlign: "left",
    }}>
      <Icon size={18} color={danger ? T.clay : T.canopy} />
      <span style={{ flex: 1, fontSize: 14.5, fontWeight: 600 }}>{label}</span>
      <ChevronRight size={16} color={T.thread} />
    </button>
  );
}

function EditBusinessScreen({ lang = "en", profile, busy, onBack, onSave }) {
  const [businessName, setBusinessName] = useState(profile.business_name || "");
  const [type, setType] = useState(profile.business_type || BIZ_TYPES[0]);
  const [state, setStateV] = useState(profile.state || "");
  const [town, setTown] = useState(profile.town || "");
  const valid = businessName.trim() && state.trim() && town.trim();

  return (
    <div style={{ padding: "0 0 40px", minHeight: "100vh" }}>
      <TopBar title={t(lang, "editBusinessInfo")} onBack={onBack} />
      <div style={{ padding: "10px 24px" }}>
        <Field label={t(lang, "businessName")}>
          <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} style={inputStyle} />
        </Field>
        <Field label={t(lang, "businessType")}>
          <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
            {BIZ_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
          </select>
        </Field>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><Field label={t(lang, "state")}><input value={state} onChange={(e) => setStateV(e.target.value)} style={inputStyle} /></Field></div>
          <div style={{ flex: 1 }}><Field label={t(lang, "town")}><input value={town} onChange={(e) => setTown(e.target.value)} style={inputStyle} /></Field></div>
        </div>
        <div style={{ marginTop: 18 }}>
          <PrimaryButton disabled={!valid || busy} onClick={() => onSave({ business_name: businessName, business_type: type, state, town })}>
            {busy ? t(lang, "saving") : t(lang, "save")}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

function PrivacyScreen({ lang = "en", onBack }) {
  return (
    <div style={{ padding: "0 0 40px" }}>
      <TopBar title={t(lang, "privacyTerms")} onBack={onBack} />
      <div style={{ padding: "6px 24px" }} className="sans">
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Your data</h3>
        <p style={{ fontSize: 13.5, color: T.thread, lineHeight: 1.6, marginBottom: 16 }}>
          Your sales, expense, and debt records are private. They are stored securely and are
          never sold or shared with anyone by default.
        </p>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>When we share it</h3>
        <p style={{ fontSize: 13.5, color: T.thread, lineHeight: 1.6, marginBottom: 16 }}>
          Your business record is only sent to a lender when you personally choose to apply for
          a loan through the Loan-Readiness screen. Nothing is shared automatically or without
          your action.
        </p>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Identity verification</h3>
        <p style={{ fontSize: 13.5, color: T.thread, lineHeight: 1.6, marginBottom: 16 }}>
          If you apply for a loan, you may be asked for your BVN and NIN, which are verified
          through a licensed provider before an application is submitted — this is only required
          at the loan application step, never for everyday use of MarketBook.
        </p>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Account access</h3>
        <p style={{ fontSize: 13.5, color: T.thread, lineHeight: 1.6 }}>
          Your account is protected by your registered phone number and email. Keep both up to
          date, since they're what's needed to log in.
        </p>
      </div>
    </div>
  );
}

function AboutScreen({ onBack }) {
  return (
    <div style={{ padding: "0 0 40px" }}>
      <TopBar title="About Us" onBack={onBack} />
      <div style={{ padding: "6px 20px" }} className="sans">
        <p style={{ fontSize: 14, lineHeight: 1.6, color: T.ink }}>
          MarketBook helps small business owners and market sellers across Nigeria record daily
          sales and expenses, understand their profit, and build a financial history that banks
          and microfinance lenders can trust.
        </p>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginTop: 18 }}>Founder</h3>
        <p style={{ fontSize: 13.5, color: T.thread }}>Kefas Yakubu (Kyro) — building MarketBook from Adamawa State, Nigeria.</p>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginTop: 18 }}>Contact us</h3>
        <p style={{ fontSize: 13.5, color: T.thread }}>Email: kefasy034@gmail.com<br />WhatsApp: 0903 988 4342</p>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginTop: 18 }}>Privacy</h3>
        <p style={{ fontSize: 13.5, color: T.thread, lineHeight: 1.6 }}>
          Your business data is private and is only shared with a lender when you personally choose to apply for a loan.
        </p>
      </div>
    </div>
  );
}

/* --------------------------- shared bits -------------------------------- */

function Field({ label, children, icon }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div className="sans" style={{ fontSize: 12, color: T.thread, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>{icon}{label}</div>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "13px 14px", borderRadius: 12, border: `1.5px solid ${T.line}`,
  background: T.card, fontSize: 15, color: T.ink, outline: "none", boxShadow: T.shadow,
};

function PrimaryButton({ children, onClick, disabled, color, dark }) {
  const bg = disabled ? T.line : (color || T.naira);
  const textColor = disabled ? T.thread : (dark ? "#fff" : T.canopyDeep);
  return (
    <button onClick={onClick} disabled={disabled} className="tap sans" style={{
      width: "100%", padding: "16px 0", borderRadius: 14, border: "none",
      background: bg, color: textColor,
      fontSize: 16, fontWeight: 700, opacity: disabled ? 0.7 : 1,
      boxShadow: disabled ? "none" : "0 2px 8px rgba(21,32,71,0.15)",
    }}>{children}</button>
  );
}

function LoadingNote() {
  return (
    <div className="sans" style={{ display: "flex", alignItems: "center", gap: 8, color: T.thread, fontSize: 13, padding: "24px 0", justifyContent: "center" }}>
      <RefreshCw size={15} className="tap" /> Loading from server…
    </div>
  );
}

function ErrorNote({ message }) {
  return (
    <div className="sans" style={{ padding: "14px", background: "#F5E7DF", color: T.ink, borderRadius: 12, fontSize: 13, lineHeight: 1.5 }}>
      {message}
    </div>
  );
}
