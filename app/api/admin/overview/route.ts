import { fail, getOverview, isAdmin, route } from "@/lib/server";

export const GET = route(async () => {
  if (!(await isAdmin())) return fail("다시 로그인해 주세요.", 401);
  return Response.json(await getOverview());
});
