import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { drizzle } from "drizzle-orm/d1";
import { users } from "./db/schema";
import { SessionDO } from "./do/session";

export { SessionDO };

type Bindings = {
  DB: D1Database;
  FILES: R2Bucket;
  SESSIONS: DurableObjectNamespace;
  APP_ORIGIN: string;
  COOKIE_NAME: string;
  SESSION_TTL_SECONDS: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use("*", async (c, next) => {
  const origin = c.env.APP_ORIGIN || "*";
  return cors({
    origin,
    credentials: true,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  })(c, next);
});

function parseCookie(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  cookieHeader.split(";").forEach((part) => {
    const [k, ...rest] = part.trim().split("=");
    if (!k) return;
    out[k] = decodeURIComponent(rest.join("=") || "");
  });
  return out;
}

function setCookie(name: string, value: string, opts: { maxAge?: number } = {}) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax"
  ];
  if (opts.maxAge) parts.push(`Max-Age=${opts.maxAge}`);
  return parts.join("; ");
}

function uuidLike(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function sessionClient(env: Bindings) {
  const id = env.SESSIONS.idFromName("global");
  const stub = env.SESSIONS.get(id);
  const ttlSeconds = Number(env.SESSION_TTL_SECONDS || "1209600");
  return { stub, ttlSeconds };
}

async function requireSession(c: any): Promise<{ sid: string; userId: string } | null> {
  const cookieName = c.env.COOKIE_NAME || "sid";
  const cookies = parseCookie(c.req.header("Cookie"));
  const sid = cookies[cookieName];
  if (!sid) return null;

  const { stub } = await sessionClient(c.env);
  const res = await stub.fetch("https://do/get?sid=" + encodeURIComponent(sid));
  if (!res.ok) return null;
  const data = await res.json() as any;
  return { sid, userId: data.session.userId };
}

app.get("/health", (c) => c.json({ ok: true, ts: Date.now() }));

app.post("/auth/login", async (c) => {
  const schema = z.object({ email: z.string().email() });
  const { email } = schema.parse(await c.req.json());

  const db = drizzle(c.env.DB);
  const userId = uuidLike();

  try {
    await db.insert(users).values({ id: userId, email, createdAt: new Date() as any });
  } catch (_) {}

  const existing = await c.env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first<{ id: string }>();
  const finalUserId = existing?.id || userId;

  const sid = uuidLike();
  const { stub, ttlSeconds } = await sessionClient(c.env);
  await stub.fetch("https://do/create", {
    method: "POST",
    body: JSON.stringify({ sid, userId: finalUserId, ttlSeconds })
  });

  c.header("Set-Cookie", setCookie(c.env.COOKIE_NAME || "sid", sid, { maxAge: ttlSeconds }));
  return c.json({ ok: true, userId: finalUserId });
});

app.post("/auth/logout", async (c) => {
  const cookieName = c.env.COOKIE_NAME || "sid";
  const cookies = parseCookie(c.req.header("Cookie"));
  const sid = cookies[cookieName];
  if (sid) {
    const { stub } = await sessionClient(c.env);
    await stub.fetch("https://do/destroy", { method: "POST", body: JSON.stringify({ sid }) });
  }
  c.header("Set-Cookie", setCookie(cookieName, "", { maxAge: 0 }));
  return c.json({ ok: true });
});

app.get("/me", async (c) => {
  const session = await requireSession(c);
  if (!session) return c.json({ ok: false }, 401);

  const row = await c.env.DB
    .prepare("SELECT id, email, created_at as createdAt FROM users WHERE id = ?")
    .bind(session.userId)
    .first();

  return c.json({ ok: true, user: row });
});

app.put("/files/:key", async (c) => {
  const session = await requireSession(c);
  if (!session) return c.json({ ok: false }, 401);

  const key = c.req.param("key");
  const contentType = c.req.header("Content-Type") || "application/octet-stream";
  const body = await c.req.arrayBuffer();

  await c.env.FILES.put(key, body, {
    httpMetadata: { contentType }
  });

  return c.json({ ok: true, key });
});

app.get("/files/:key", async (c) => {
  const key = c.req.param("key");
  const obj = await c.env.FILES.get(key);
  if (!obj) return c.json({ ok: false }, 404);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(obj.body, { headers });
});

export default app;
