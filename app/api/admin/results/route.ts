import { CERTIFICATES } from "@/lib/certificates";
import { fail, isAdmin, route, rpc } from "@/lib/server";
import type { Vote } from "@/lib/tally";

export const GET = route(async () => {
  if (!(await isAdmin())) return fail("다시 로그인해 주세요.", 401);
  return Response.json({ votes: await rpc<Vote[]>("vote_results"), certificates: CERTIFICATES });
});
