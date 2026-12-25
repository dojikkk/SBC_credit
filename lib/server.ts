import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { MEMBERS, type VoteStatus } from "./config";

/* ---------- 환경 변수 ---------- */

const supabaseUrl = () => process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey = () => process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const adminPassword = () => process.env.ADMIN_PASSWORD ?? "";

export function missingEnv(): string[] {
  const missing: string[] = [];
  if (!supabaseUrl()) missing.push("SUPABASE_URL");
  if (!supabaseKey()) missing.push("SUPABASE_SECRET_KEY");
  if (!adminPassword()) missing.push("ADMIN_PASSWORD");
  return missing;
}

/* ---------- DB ---------- */

let client: SupabaseClient | undefined;

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  client ??= createClient(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.rpc(fn, args);
  // 요청 내용(사유)은 로그에 남기지 않는다.
  if (error) throw new Error(`DB ${fn}: ${error.code ?? ""} ${error.message}`);
  return data as T;
}

type MemberState = { registered: boolean; submitted: boolean; version: number };
export type Overview = {
  status: VoteStatus;
  allowSelf: boolean;
  resultsOpened: boolean;
  members: Record<string, MemberState>;
};

export async function getOverview(): Promise<Overview> {
  const raw = await rpc<Overview>("vote_overview");
  const members: Record<string, MemberState> = {};
  for (const m of MEMBERS) {
    members[m.id] = raw.members[m.id] ?? { registered: false, submitted: false, version: 1 };
  }
  return { ...raw, members };
}

/* ---------- 생년월일 해시 ---------- */

const derive = (value: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(value, salt, 32, (err, key) => (err ? reject(err) : resolve(key))),
  );

export async function hashSecret(value: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(value, salt)).toString("hex")}`;
}

export async function verifySecret(value: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await derive(value, Buffer.from(salt, "hex")), Buffer.from(hash, "hex"));
}

export function isAdminPassword(value: string) {
  const digest = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(value), digest(adminPassword()));
}

/* ---------- 로그인 쿠키 ---------- */

const DAY = 60 * 60 * 24;
const sign = (body: string) =>
  createHmac("sha256", `shaolong|${supabaseKey()}|${adminPassword()}`).update(body).digest("base64url");

function seal(data: object, days: number) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + days * DAY * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

function unseal<T>(token: string | undefined): T | null {
  const [body, mac] = (token ?? "").split(".");
  if (!body || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
  return data.exp > Date.now() ? data : null;
}

const cookieOptions = (days: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: days * DAY,
});

export async function startSession(member: string, version: number) {
  (await cookies()).set("sc_me", seal({ m: member, v: version }, 60), cookieOptions(60));
}
export async function endSession() {
  (await cookies()).delete("sc_me");
}
export async function currentMember(overview: Overview): Promise<{ id: string; version: number } | null> {
  const s = unseal<{ m: string; v: number }>((await cookies()).get("sc_me")?.value);
  const state = s && overview.members[s.m];
  return s && state && state.registered && state.version === s.v ? { id: s.m, version: s.v } : null;
}

export async function startAdmin() {
  (await cookies()).set("sc_admin", seal({ admin: true }, 7), cookieOptions(7));
}
export async function endAdmin() {
  (await cookies()).delete("sc_admin");
}
export async function isAdmin() {
  return unseal<{ admin: boolean }>((await cookies()).get("sc_admin")?.value)?.admin === true;
}

/* ---------- 응답 ---------- */

export const fail = (message: string, status = 400, extra: object = {}) =>
  NextResponse.json({ error: message, ...extra }, { status });

/** JSON 본문만 받고, 예상 못 한 오류는 한 문장으로 돌려준다. */
export function route(handler: (body: Record<string, unknown>) => Promise<Response>) {
  return async (req: Request) => {
    try {
      let body: unknown = {};
      if (req.method !== "GET") {
        if (!req.headers.get("content-type")?.includes("application/json")) return fail("잘못된 요청이에요.", 415);
        body = await req.json().catch(() => null);
        if (!body || typeof body !== "object") return fail("잘못된 요청이에요.");
      }
      return await handler(body as Record<string, unknown>);
    } catch (e) {
      console.error(e instanceof Error ? e.message : "unknown error");
      return fail("서버에 연결하지 못했어요. 잠시 뒤에 다시 눌러주세요.", 500);
    }
  };
}
