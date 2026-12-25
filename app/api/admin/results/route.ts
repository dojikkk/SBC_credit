import { CERTIFICATES } from "@/lib/certificates";
import { MIN_BALLOTS_FOR_RESULTS } from "@/lib/config";
import { fail, isAdmin, route, rpc } from "@/lib/server";

type Results = {
  error?: "not_closed" | "too_few";
  ballots: number;
  votes: { award: string; picks: string[]; reason: string }[];
};

// 결과를 열면 투표가 완전히 끝나므로 GET이 아니라 POST로 받는다.
export const POST = route(async () => {
  if (!(await isAdmin())) return fail("다시 로그인해 주세요.", 401);
  const r = await rpc<Results>("vote_results", { p_min: MIN_BALLOTS_FOR_RESULTS });
  if (r.error === "not_closed") return fail("투표를 먼저 마감해 주세요.", 409);
  if (r.error === "too_few") {
    return fail(`지금 ${r.ballots}명만 제출했어요. 누가 썼는지 드러나지 않게 ${MIN_BALLOTS_FOR_RESULTS}명부터 결과를 열 수 있어요.`, 409);
  }
  return Response.json({ ballots: r.ballots, votes: r.votes, certificates: CERTIFICATES });
});
