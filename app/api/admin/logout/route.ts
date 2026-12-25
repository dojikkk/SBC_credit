import { endAdmin, route } from "@/lib/server";

export const POST = route(async () => {
  await endAdmin();
  return Response.json({ ok: true });
});
