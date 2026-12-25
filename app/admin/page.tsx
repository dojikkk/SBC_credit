import type { Metadata } from "next";
import { AdminApp, AdminLogin } from "@/components/AdminApp";
import { Setup } from "@/components/Setup";
import { getOverview, isAdmin, missingEnv } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "샤룽클 어워즈 관리자" };

export default async function Page() {
  const missing = missingEnv();
  if (missing.length) return <Setup missing={missing} />;
  if (!(await isAdmin())) return <AdminLogin />;

  const overview = await getOverview().catch((e: Error) => {
    console.error(e.message);
    return null;
  });
  return overview ? <AdminApp initial={overview} /> : <Setup missing={[]} />;
}
