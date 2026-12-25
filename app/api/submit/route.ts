import { AWARDS, memberById, REASON_MAX } from "@/lib/config";
import { currentMember, fail, getOverview, route, rpc } from "@/lib/server";

export const POST = route(async ({ ballot }) => {
  const overview = await getOverview();
  const me = await currentMember(overview);
  if (!me) return fail("다시 입장해 주세요. 적어둔 내용은 이 기기에 그대로 있어요.", 401);
  if (!ballot || typeof ballot !== "object") return fail("잘못된 요청이에요.");

  const votes: { award: string; picks: string[]; reason: string }[] = [];
  for (const award of AWARDS) {
    const answer = (ballot as Record<string, { picks?: unknown; reason?: unknown }>)[award.id];
    const picks = Array.isArray(answer?.picks) ? answer.picks : [];
    const reason = typeof answer?.reason === "string" ? answer.reason.trim() : "";
    const valid =
      picks.length === award.pick &&
      new Set(picks).size === award.pick &&
      picks.every((p) => typeof p === "string" && memberById(p) && (overview.allowSelf || p !== me.id));
    if (!valid) return fail(`${award.title}에서 받을 사람을 다시 골라주세요.`, 400, { award: award.id });
    if (!reason) return fail(`${award.title}의 사유를 적어주세요.`, 400, { award: award.id });
    if (reason.length > REASON_MAX) return fail(`${award.title}의 사유를 ${REASON_MAX}자 안으로 줄여주세요.`, 400, { award: award.id });
    votes.push({ award: award.id, picks: picks as string[], reason });
  }

  const result = await rpc<string>("vote_submit", {
    p_id: me.id,
    p_version: me.version,
    p_votes: votes,
    p_allow_self: overview.allowSelf,
  });
  if (result === "ok") return Response.json({ ok: true });
  if (result === "already") return fail("이미 제출했어요.", 409, { submitted: true });
  if (result === "rule_changed") return fail("방금 투표 규칙이 바뀌었어요. 새로고침한 뒤 다시 제출해 주세요.", 409);
  return fail("지금은 투표를 받지 않아요. 준호에게 물어봐 주세요.", 409);
});
