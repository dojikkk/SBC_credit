import { fail, isAdminPassword, route, rpc, startAdmin } from "@/lib/server";

export const POST = route(async ({ password }) => {
  const attempt = await rpc<{ locked: boolean; seconds?: number }>("vote_login_begin", {
    p_id: "__admin",
    p_max: 20,
    p_lock_minutes: 5,
  });
  if (attempt.locked) return fail(`여러 번 틀려서 잠겼어요. ${Math.ceil((attempt.seconds ?? 60) / 60)}분 뒤에 다시 해주세요.`, 429);
  if (typeof password !== "string" || !isAdminPassword(password)) return fail("비밀번호가 달라요.", 401);
  await rpc("vote_login_ok", { p_id: "__admin" });
  await startAdmin();
  return Response.json({ ok: true });
});
