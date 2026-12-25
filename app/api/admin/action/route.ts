import { memberById } from "@/lib/config";
import { fail, getOverview, isAdmin, route, rpc } from "@/lib/server";

export const POST = route(async ({ action, value }) => {
  if (!(await isAdmin())) return fail("다시 로그인해 주세요.", 401);

  if (action === "status" && (value === "open" || value === "closed")) {
    await rpc("vote_set_status", { p_status: value });
  } else if (action === "allowSelf" && typeof value === "boolean") {
    await rpc("vote_set_allow_self", { p_allow: value });
  } else if (action === "resetBirth" && typeof value === "string" && memberById(value)) {
    await rpc("vote_reset_birth", { p_id: value });
  } else if (action === "allowAgain" && typeof value === "string" && memberById(value)) {
    await rpc("vote_allow_again", { p_id: value });
  } else if (action === "deleteVote" && typeof value === "string" && /^[0-9a-f-]{36}$/.test(value)) {
    await rpc("vote_delete", { p_vote: value });
  } else if (action === "resetAll" && value === "전부 지우기") {
    await rpc("vote_reset_all");
  } else {
    return fail("잘못된 요청이에요.");
  }
  return Response.json(await getOverview());
});
