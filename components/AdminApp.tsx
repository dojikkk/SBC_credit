"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { call } from "@/lib/api";
import { MEMBERS, MIN_BALLOTS_FOR_RESULTS, type VoteStatus } from "@/lib/config";
import { tally, toCsv, winsByMember, type Vote } from "@/lib/tally";
import { nameOf } from "@/lib/text";
import { Dumpling } from "./Dumpling";

type Overview = {
  status: VoteStatus;
  allowSelf: boolean;
  resultsOpened: boolean;
  members: Record<string, { registered: boolean; submitted: boolean }>;
};
type Results = { ballots: number; votes: Vote[]; certificates: Record<string, string> };

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="page narrow">
      <header className="masthead"><h1>관리자</h1></header>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await call("/api/admin/login", { password });
          if (r.ok) router.refresh();
          else setError(r.error.error);
        }}
      >
        <label htmlFor="pw">관리자 비밀번호</label>
        <div className="row">
          <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn primary">들어가기</button>
        </div>
        <p className="error" role="alert">{error}</p>
      </form>
    </main>
  );
}

const STATUS_TEXT: Record<VoteStatus, string> = {
  ready: "아직 안 열었어요",
  open: "투표 받는 중",
  closed: "마감했어요",
};

export function AdminApp({ initial }: { initial: Overview }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<{ title: string; text: string; ok: string; run: () => void; word?: string } | null>(null);
  const [typed, setTyped] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  const submitted = MEMBERS.filter((m) => data.members[m.id].submitted).length;

  const act = async (action: string, value: unknown) => {
    setBusy(true);
    const r = await call<Overview>("/api/admin/action", { action, value });
    setBusy(false);
    setError(r.ok ? "" : r.error.error);
    if (r.ok) setData(r.data);
    return r.ok;
  };
  const refresh = useCallback(async () => {
    const r = await call<Overview>("/api/admin/overview");
    if (r.ok) setData(r.data);
    setError(r.ok ? "" : r.error.error);
  }, []);
  const loadResults = useCallback(async () => {
    setBusy(true);
    const r = await call<Results>("/api/admin/results", {});
    setBusy(false);
    setError(r.ok ? "" : r.error.error);
    if (r.ok) {
      setResults(r.data);
      setData((d) => ({ ...d, resultsOpened: true }));
    }
  }, []);

  useEffect(() => {
    if (initial.resultsOpened) void loadResults();
  }, [initial.resultsOpened, loadResults]);

  const confirm = (q: NonNullable<typeof ask>) => {
    setTyped("");
    setAsk(q);
    dialog.current?.showModal();
  };

  return (
    <main className="page admin">
      <header className="masthead"><h1>관리자</h1></header>
      <p className="error" role="alert">{error}</p>

      <section className="panel">
        <div className="admin-head">
          <h2>{STATUS_TEXT[data.status]}</h2>
          <p>{MEMBERS.length}명 중 <b>{submitted}명</b> 제출</p>
        </div>
        <div className="row">
          {data.status !== "open" && !data.resultsOpened && (
            <button type="button" className="btn primary" disabled={busy} onClick={() => void act("status", "open")}>
              {data.status === "ready" ? "투표 열기" : "다시 열기"}
            </button>
          )}
          {data.status === "open" && (
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() => {
                const left = MEMBERS.filter((m) => !data.members[m.id].submitted).map((m) => m.name);
                confirm({
                  title: "투표를 마감할까요?",
                  text: left.length ? `아직 안 낸 사람: ${left.join(", ")}. 결과를 열기 전이면 다시 열 수 있어요.` : "전원 제출했어요.",
                  ok: "마감하기",
                  run: () => void act("status", "closed"),
                });
              }}
            >
              투표 마감하기
            </button>
          )}
          {data.status === "closed" && !results && (
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() =>
                data.resultsOpened
                  ? void loadResults()
                  : confirm({
                      title: "결과를 열까요?",
                      text: "한 번 열면 투표를 다시 받을 수 없어요. 결과를 본 뒤에 표가 더 들어오면 그게 누구 표인지 드러나거든요.",
                      ok: "결과 열기",
                      run: () => void loadResults(),
                    })
              }
            >
              결과 보기
            </button>
          )}
          <button type="button" className="btn" disabled={busy} onClick={() => void refresh()}>새로고침</button>
        </div>
        {data.status !== "closed" && (
          <p className="hint">
            결과는 마감한 뒤에, {MIN_BALLOTS_FOR_RESULTS}명 이상 제출했을 때 열 수 있어요. 중간에 보면 누구 표인지 알 수 있어서 막아뒀어요.
          </p>
        )}
      </section>

      {results && <ResultsView results={results} />}

      <section className="panel">
        <h2>사람별 상태</h2>
        <ul className="people">
          {MEMBERS.map((m) => {
            const s = data.members[m.id];
            return (
              <li key={m.id}>
                <Dumpling id={m.id} happy={s.submitted} scale={1} still />
                <b>{m.name}</b>
                <span data-on={s.submitted}>{s.submitted ? "제출함" : s.registered ? "등록만 함" : "아직 안 들어옴"}</span>
                {s.registered && (
                  <button
                    type="button"
                    className="link"
                    disabled={busy}
                    onClick={() =>
                      confirm({
                        title: `${m.name} 생년월일을 초기화할까요?`,
                        text: "다음에 들어오는 사람이 새로 등록하게 돼요. 이미 제출한 표는 그대로예요.",
                        ok: "초기화하기",
                        run: () => void act("resetBirth", m.id),
                      })
                    }
                  >
                    생년월일 초기화
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <label className="check">
          <input
            type="checkbox"
            checked={data.allowSelf}
            disabled={busy || submitted > 0}
            onChange={(e) => void act("allowSelf", e.target.checked)}
          />
          본인한테도 투표할 수 있게 하기
        </label>
        {submitted > 0 && <p className="hint">이미 제출한 사람이 있어서 이 규칙은 바꿀 수 없어요.</p>}
      </section>

      <section className="panel">
        <h2>처음부터 다시</h2>
        <p className="hint">테스트로 넣은 표와 생년월일을 전부 지워요. 진짜 투표를 시작하기 전에 한 번 눌러주세요.</p>
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() =>
              confirm({
                title: "전부 지울까요?",
                text: "표, 사유, 생년월일이 모두 사라지고 되돌릴 수 없어요.",
                ok: "전부 지우기",
                word: "전부 지우기",
                run: async () => {
                  if (await act("resetAll", "전부 지우기")) setResults(null);
                },
              })
            }
          >
            전부 지우기
          </button>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              await call("/api/admin/logout", {});
              router.refresh();
            }}
          >
            로그아웃
          </button>
        </div>
      </section>

      <dialog ref={dialog} className="panel" aria-labelledby="ask-title">
        {ask && (
          <>
            <h2 id="ask-title">{ask.title}</h2>
            <p>{ask.text}</p>
            {ask.word && (
              <>
                <label htmlFor="ask-word">확인을 위해 &lsquo;{ask.word}&rsquo;라고 적어주세요.</label>
                <input id="ask-word" value={typed} onChange={(e) => setTyped(e.target.value)} />
              </>
            )}
            <div className="row">
              <button type="button" className="btn" onClick={() => dialog.current?.close()}>취소</button>
              <button
                type="button"
                className="btn primary"
                disabled={!!ask.word && typed.trim() !== ask.word}
                onClick={() => {
                  dialog.current?.close();
                  ask.run();
                }}
              >
                {ask.ok}
              </button>
            </div>
          </>
        )}
      </dialog>
    </main>
  );
}

function ResultsView({ results }: { results: Results }) {
  const awards = useMemo(() => tally(results.votes), [results.votes]);
  const people = useMemo(() => winsByMember(awards), [awards]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(awards, nameOf)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "샤룽클어워즈_결과.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <section className="panel">
        <div className="admin-head">
          <h2>누가 몇 개 받나</h2>
          <button type="button" className="btn" onClick={download}>엑셀용 파일 받기</button>
        </div>
        <ul className="wins">
          {people.map(({ member, wins }) => (
            <li key={member.id} data-none={wins.length === 0}>
              <Dumpling id={member.id} happy={wins.length > 0} scale={1} still />
              <b>{member.name}</b>
              <span className="wins-count">{wins.length}개</span>
              <span>{wins.length ? wins.map((w) => w.title + (w.undecided ? "(동점)" : "")).join(", ") : "1등한 상이 없어요"}</span>
            </li>
          ))}
        </ul>
      </section>

      {awards.map(({ award, rows, needsDecision }, i) => (
        <section className="panel result" key={award.id}>
          <h2>{i + 1}. {award.title}</h2>
          {needsDecision && <p className="notice">동점이에요. 사유를 읽어보고 직접 골라주세요.</p>}
          <ol>
            {rows.map((row) => (
              <li key={row.picks.join("+")} data-win={row.wins}>
                <div className="result-row">
                  <span className="rank">{row.tied ? "공동 " : ""}{row.rank}위</span>
                  <span className="result-pics">{row.picks.map((p) => <Dumpling key={p} id={p} happy={row.wins} scale={1} still />)}</span>
                  <b>{row.picks.map(nameOf).join(" + ")}</b>
                  <span className="bar" aria-hidden><span style={{ width: `${(row.count / results.ballots) * 100}%` }} /></span>
                  <span className="votes">{row.count}표</span>
                </div>
                <ul className="reasons">
                  {row.reasons.map((r, j) => <li key={j}>{r}</li>)}
                </ul>
              </li>
            ))}
          </ol>
          <details>
            <summary>상장 문구 보기</summary>
            <p>{results.certificates[award.id]}</p>
          </details>
        </section>
      ))}
    </>
  );
}
