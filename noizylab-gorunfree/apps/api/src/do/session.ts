export type Session = {
  sid: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
};

export class SessionDO implements DurableObject {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (method === "POST" && url.pathname === "/create") {
      const body = await request.json() as { sid: string; userId: string; ttlSeconds: number };
      const now = Date.now();
      const session: Session = {
        sid: body.sid,
        userId: body.userId,
        createdAt: now,
        expiresAt: now + body.ttlSeconds * 1000
      };
      await this.state.storage.put(body.sid, session);
      return Response.json({ ok: true });
    }

    if (method === "GET" && url.pathname === "/get") {
      const sid = url.searchParams.get("sid") || "";
      const session = await this.state.storage.get<Session>(sid);
      if (!session) return Response.json({ ok: false }, { status: 404 });
      if (Date.now() > session.expiresAt) {
        await this.state.storage.delete(sid);
        return Response.json({ ok: false }, { status: 404 });
      }
      return Response.json({ ok: true, session });
    }

    if (method === "POST" && url.pathname === "/destroy") {
      const body = await request.json() as { sid: string };
      await this.state.storage.delete(body.sid);
      return Response.json({ ok: true });
    }

    return new Response("Not found", { status: 404 });
  }
}
