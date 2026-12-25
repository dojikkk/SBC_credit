export function Setup({ missing }: { missing: string[] }) {
  return (
    <main className="page narrow">
      <div className="panel">
        <h1>{missing.length ? "환경 변수가 비어 있어요" : "DB에 연결하지 못했어요"}</h1>
        {missing.length ? (
          <>
            <p>Vercel의 Settings, Environment Variables에 아래 값을 넣고 다시 배포해 주세요.</p>
            <ul className="rules">{missing.map((m) => <li key={m}><b>{m}</b></li>)}</ul>
          </>
        ) : (
          <p>Supabase SQL Editor에서 supabase/schema.sql을 실행했는지, SUPABASE_URL과 SUPABASE_SECRET_KEY가 맞는지 확인해 주세요. 프로젝트가 일시 정지 상태여도 이 화면이 나와요.</p>
        )}
      </div>
    </main>
  );
}
