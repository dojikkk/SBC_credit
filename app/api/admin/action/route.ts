import { memberById } from "@/lib/config";
import { fail, getOverview, isAdmin, route, rpc } from "@/lib/server";

export const POST = route(async ({ action, value }) => {
  if (!(await isAdmin())) return fail("다시 로그인해 주세요.", 401);

  if (action === "status" && (value === "open" || value === "closed")) {
    const r = await rpc<string>("vote_set_status", { p_status: value });
    if (r === "results_opened") return fail("결과를 이미 열어서 투표를 다시 받을 수 없어요.", 409);
  } else if (action === "allowSelf" && typeof value === "boolean") {
    const r = await rpc<string>("vote_set_allow_self", { p_allow: value });
    if (r === "has_votes") return fail("이미 제출한 사람이 있어서 규칙을 바꿀 수 없어요.", 409);
  } else if (action === "resetBirth" && typeof value === "string" && memberById(value)) {
    await rpc("vote_reset_birth", { p_id: value });
  } else if (action === "resetAll" && value === "전부 지우기") {
    await rpc("vote_reset_all");
  } else {
    return fail("잘못된 요청이에요.");
  }
  return Response.json(await getOverview());
});
