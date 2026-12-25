import { Setup } from "@/components/Setup";
import { VoteApp } from "@/components/VoteApp";
import { MEMBERS } from "@/lib/config";
import { currentMember, getOverview, missingEnv } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function Page() {
  const missing = missingEnv();
  if (missing.length) return <Setup missing={missing} />;

  const overview = await getOverview().catch((e: Error) => {
    console.error(e.message);
    return null;
  });
  if (!overview) return <Setup missing={[]} />;

  const me = await currentMember(overview);
  return (
    <VoteApp
      me={me}
      status={overview.status}
      allowSelf={overview.allowSelf}
      submitted={me ? overview.members[me.id].submitted : false}
      registered={Object.fromEntries(MEMBERS.map((m) => [m.id, overview.members[m.id].registered]))}
    />
  );
}
