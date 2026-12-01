import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const adminPassword = Deno.env.get("ADMIN_PASSWORD");
  if (!projectUrl || !serviceKey || !adminPassword) {
    return json({ error: "The admin service has not been configured yet." }, 503);
  }

  const db = createClient(projectUrl, serviceKey, { auth: { persistSession: false } });
  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const action = input.action;

  if (action === "login") {
    const supplied = typeof input.password === "string" ? input.password : "";
    if (!supplied || supplied.length > 256 || supplied !== adminPassword) {
      return json({ error: "Incorrect access code." }, 401);
    }
    const token = randomToken();
    const tokenHash = await sha256(token);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
    const { error } = await db.from("admin_sessions").insert({ token_hash: tokenHash, expires_at: expiresAt });
    if (error) return json({ error: "Could not create an admin session." }, 500);
    return json({ token, expires_at: expiresAt });
  }

  const token = typeof input.token === "string" ? input.token : "";
  if (!token || token.length > 256) return json({ error: "Please sign in again." }, 401);
  const tokenHash = await sha256(token);
  const { data: session, error: sessionError } = await db
    .from("admin_sessions").select("token_hash, expires_at")
    .eq("token_hash", tokenHash).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (sessionError || !session) return json({ error: "Your admin session expired. Please sign in again." }, 401);

  if (action === "logout") {
    await db.from("admin_sessions").delete().eq("token_hash", tokenHash);
    return json({ ok: true });
  }
  if (action === "list") {
    const { data, error } = await db.from("announcements").select("*").order("created_at", { ascending: false });
    if (error) return json({ error: "Could not load announcements." }, 500);
    return json({ posts: data ?? [] });
  }
  if (action === "create" || action === "update") {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    const category = input.category;
    const body = typeof input.body === "string" ? input.body.trim() : "";
    const published = input.published === true;
    if (!title || title.length > 100 || !body || body.length > 8000 ||
      !["Server Updates", "Events", "Maintenance"].includes(String(category))) {
      return json({ error: "Check the title, category, and announcement text." }, 400);
    }
    const record = { title, category, body, published, updated_at: new Date().toISOString() };
    if (action === "create") {
      const { data, error } = await db.from("announcements").insert(record).select().single();
      if (error) return json({ error: "Could not save the announcement." }, 500);
      return json({ post: data });
    }
    const id = typeof input.id === "string" ? input.id : "";
    if (!id) return json({ error: "Missing announcement ID." }, 400);
    const { data, error } = await db.from("announcements").update(record).eq("id", id).select().maybeSingle();
    if (error || !data) return json({ error: "Could not update that announcement." }, 500);
    return json({ post: data });
  }
  if (action === "delete") {
    const id = typeof input.id === "string" ? input.id : "";
    if (!id) return json({ error: "Missing announcement ID." }, 400);
    const { error } = await db.from("announcements").delete().eq("id", id);
    if (error) return json({ error: "Could not delete that announcement." }, 500);
    return json({ ok: true });
  }
  return json({ error: "Unknown action." }, 400);
});
