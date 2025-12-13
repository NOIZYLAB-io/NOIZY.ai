import React from "react";
import ReactDOM from "react-dom/client";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8787";

async function api(path: string, opts: RequestInit = {}) {
  const res = await fetch(API_BASE + path, {
    ...opts,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {})
    }
  });
  return res.json();
}

function App() {
  const [email, setEmail] = React.useState("rob@example.com");
  const [me, setMe] = React.useState<any>(null);
  const [status, setStatus] = React.useState<string>("");

  async function login() {
    setStatus("Logging in…");
    const r = await api("/auth/login", { method: "POST", body: JSON.stringify({ email }) });
    setStatus(JSON.stringify(r));
  }

  async function logout() {
    setStatus("Logging out…");
    const r = await api("/auth/logout", { method: "POST" });
    setStatus(JSON.stringify(r));
    setMe(null);
  }

  async function getMe() {
    setStatus("Fetching /me…");
    const r = await api("/me");
    setMe(r);
    setStatus(JSON.stringify(r));
  }

  async function uploadDemoFile() {
    setStatus("Uploading demo file…");
    const blob = new Blob([`NOIZYLAB ${new Date().toISOString()}`], { type: "text/plain" });
    const key = `demo/${Date.now()}.txt`;

    const res = await fetch(API_BASE + `/files/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: blob,
      credentials: "include",
      headers: { "Content-Type": "text/plain" }
    });

    const r = await res.json();
    setStatus(JSON.stringify(r));
  }

  return (
    <div style={{ fontFamily: "system-ui", padding: 20, maxWidth: 720 }}>
      <h1>NOIZYLAB — GoRunFree</h1>
      <p>Cloudflare Free-first: Pages + Workers + D1 + DO Sessions + R2</p>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input value={email} onChange={(e) => setEmail(e.target.value)} style={{ flex: 1, padding: 8 }} />
        <button onClick={login}>Login</button>
        <button onClick={logout}>Logout</button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={getMe}>Who am I?</button>
        <button onClick={uploadDemoFile}>Upload demo file</button>
      </div>

      <pre style={{ background: "#111", color: "#0f0", padding: 12, borderRadius: 8, overflowX: "auto" }}>
        {status || "ready"}
      </pre>

      {me && (
        <pre style={{ background: "#eee", padding: 12, borderRadius: 8, overflowX: "auto" }}>
          {JSON.stringify(me, null, 2)}
        </pre>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
