import { LOGIN_LOCK_MINUTES, LOGIN_MAX_TRIES, memberById } from "@/lib/config";
import { fail, getOverview, hashSecret, route, rpc, startSession, verifySecret } from "@/lib/server";

function isRealDate(v: string) {
  const [y, m, d] = [+v.slice(0, 4), +v.slice(4, 6), +v.slice(6, 8)];
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 1950 && y <= 2020 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export const POST = route(async ({ member, birth, register }) => {
  if (typeof member !== "string" || !memberById(member)) return fail("이름을 다시 골라주세요.");
  if (typeof birth !== "string" || !/^\d{8}$/.test(birth) || !isRealDate(birth)) {
    return fail("생년월일 8자리를 확인해 주세요. 예: 20070315");
  }

  const state = (await getOverview()).members[member];
  if (!state.registered && register !== true) return Response.json({ needRegister: true });

  const attempt = await rpc<{ locked: boolean; seconds?: number; hash: string | null; version: number; left: number }>(
    "vote_login_begin",
    { p_id: member, p_max: LOGIN_MAX_TRIES, p_lock_minutes: LOGIN_LOCK_MINUTES },
  );
  if (attempt.locked) {
    return fail(`여러 번 틀려서 잠겼어요. ${Math.ceil((attempt.seconds ?? 60) / 60)}분 뒤에 다시 해주세요.`, 429);
  }

  if (!attempt.hash) {
    if (register !== true) return Response.json({ needRegister: true });
    const ok = await rpc<boolean>("vote_register", { p_id: member, p_hash: await hashSecret(birth) });
    if (!ok) return fail("방금 다른 기기에서 먼저 등록됐어요. 본인이 아니면 준호에게 말해주세요.", 409, { registered: true });
  } else {
    if (!(await verifySecret(birth, attempt.hash))) {
      const tail = attempt.left > 0 ? `${attempt.left}번 더 틀리면 잠겨요.` : `${LOGIN_LOCK_MINUTES}분 동안 잠겼어요.`;
      return fail(`등록된 생년월일이랑 달라요. ${tail}`, 401, { registered: true });
    }
    await rpc("vote_login_ok", { p_id: member });
  }

  await startSession(member, attempt.version);
  return Response.json({ ok: true, version: attempt.version });
});
