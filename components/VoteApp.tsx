"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { call } from "@/lib/api";
import { answerState, AWARDS, memberById, MEMBERS, REASON_MAX, type Answer, type Award, type Ballot, type VoteStatus } from "@/lib/config";
import { hasBatchim, josa, nameOf } from "@/lib/text";
import { Bulb, BULB_COLORS, Dumpling, Garland, Notes, Sprite } from "./Dumpling";
import { Enter } from "./Enter";
import { Fireworks } from "./Scene";
import { Steamer } from "./Steamer";

type Props = {
  me: { id: string; version: number } | null;
  status: VoteStatus;
  allowSelf: boolean;
  submitted: boolean;
  registered: Record<string, boolean>;
};

/* 단계는 주소의 #으로 구분한다. 폰의 뒤로 가기가 이전 상으로 돌아가게 하려는 것. */
const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const useStep = () => useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");
const go = (step: string) => {
  location.hash = step;
};

export function VoteApp(props: Props) {
  const { me, status, submitted } = props;
  if (!me) return <Enter registered={props.registered} />;
  if (submitted) return <Done />;
  if (status !== "open") return <Waiting id={me.id} status={status} />;
  return <Voting key={me.id} {...props} me={me} />;
}

function TopBar({ id }: { id: string }) {
  const router = useRouter();
  return (
    <div className="topbar">
      <span className="whoami">
        <Dumpling id={id} scale={1} still />
        {nameOf(id)}
      </span>
      <button
        type="button"
        className="link"
        onClick={async () => {
          await call("/api/logout", {});
          history.replaceState(null, "", location.pathname);
          router.refresh();
        }}
      >
        나가기
      </button>
    </div>
  );
}

function Waiting({ id, status }: { id: string; status: VoteStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <main className="page narrow">
      <TopBar id={id} />
      <div className="panel snowy center">
        <Dumpling id={id} scale={3} />
        <h1>{status === "ready" ? "아직 찌는 중이에요" : "투표가 끝났어요"}</h1>
        <p>
          {status === "ready"
            ? "준호가 투표를 열면 바로 시작할 수 있어요. 등록은 끝났으니 그때 다시 오면 돼요."
            : "이제 투표를 받지 않아요. 결과는 시상식에서 공개돼요."}
        </p>
        {status === "ready" && (
          <button type="button" className="btn primary" disabled={pending} onClick={() => start(() => router.refresh())}>
            {pending ? "확인하는 중" : "열렸는지 확인하기"}
          </button>
        )}
      </div>
    </main>
  );
}

function Done() {
  useEffect(() => window.scrollTo(0, 0), []);
  return (
    <main className="page narrow">
      <Fireworks />
      <Garland />
      <header className="finale">
        <Sprite name="trophy" w={16} h={16} scale={5} />
        <h1>투표 끝!</h1>
      </header>
      <div className="band" aria-hidden>
        {MEMBERS.map((m, i) => (
          <span key={m.id} className="band-seat">
            {i % 3 === 0 && <Notes />}
            <Dumpling id={m.id} happy />
          </span>
        ))}
      </div>
      <div className="panel snowy center">
        <p>18개 전부 잘 담았어요. 결과는 시상식에서 공개돼요.</p>
        <p>올해도 같이 공연하느라 고생 많았어요. 새해에도 잘 부탁해요!</p>
      </div>
    </main>
  );
}

function useDraft(key: string) {
  const [ballot, setBallot] = useState<Ballot | null>(null);
  useEffect(() => {
    let saved: Ballot = {};
    try {
      saved = JSON.parse(localStorage.getItem(key) ?? "{}") ?? {};
    } catch {}
    setBallot(saved);
  }, [key]);
  const update = useCallback(
    (award: string, patch: Partial<Answer>) =>
      setBallot((prev) => {
        const old = prev?.[award] ?? { picks: [], reason: "" };
        const next = { ...prev, [award]: { ...old, ...patch } };
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [key],
  );
  const clear = useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {}
  }, [key]);
  return { ballot, update, clear };
}

function Voting({ me, allowSelf }: Props & { me: { id: string; version: number } }) {
  const step = useStep();
  const { ballot, update, clear } = useDraft(`shaolong-draft-${me.id}-${me.version}`);
  const states = useMemo(
    () => AWARDS.map((a) => answerState(a, ballot?.[a.id], me.id, allowSelf)),
    [ballot, me.id, allowSelf],
  );
  const doneCount = states.filter((s) => s === "done").length;

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: true });
  }, [step]);

  if (!ballot) return <main className="page" />;

  const index = Number(step) - 1;
  const award = Number.isInteger(index) ? AWARDS[index] : undefined;

  return (
    <main className={award ? "page wide" : "page narrow"}>
      <TopBar id={me.id} />
      {award ? (
        <>
          <Progress states={states} current={index} />
          <Question
            key={award.id}
            award={award}
            number={index + 1}
            answer={ballot[award.id]}
            state={states[index]}
            me={me.id}
            allowSelf={allowSelf}
            onChange={(patch) => update(award.id, patch)}
          />
        </>
      ) : step === "review" ? (
        <Review ballot={ballot} states={states} onSubmitted={clear} me={me.id} allowSelf={allowSelf} />
      ) : (
        <Intro me={me.id} doneCount={doneCount} firstOpen={states.findIndex((s) => s !== "done")} />
      )}
    </main>
  );
}

function Intro({ me, doneCount, firstOpen }: { me: string; doneCount: number; firstOpen: number }) {
  const total = AWARDS.length;
  return (
    <div className="panel snowy center">
      <span className="hello">
        <Notes />
        <Dumpling id={me} happy scale={3} />
      </span>
      <h1 data-step-title tabIndex={-1}>{memberById(me)?.part} {josa(nameOf(me), "이", "")} 왔구나!</h1>
      <ul className="rules">
        <li>상마다 어울리는 사람을 고르고, 왜 그 사람인지 적어주세요.</li>
        <li>사유는 받는 사람에게 <b>익명</b>으로 전달돼요. 누가 썼는지는 아예 저장하지 않아서 준호도 몰라요.</li>
        <li>득표수와 사유를 같이 보고 정해요. 객관식만큼 서술형도 중요하니까 한 줄이라도 정성껏 부탁해요!</li>
        <li>하나 적을 때마다 위에 전구가 켜져요. 적던 내용은 이 기기에 저장돼서 나갔다 와도 이어서 할 수 있어요.</li>
      </ul>
      <button type="button" className="btn primary big" onClick={() => go(firstOpen === -1 ? "review" : String(firstOpen + 1))}>
        {doneCount === 0 ? "투표 시작하기" : doneCount === total ? "제출하러 가기" : `이어서 하기 (${doneCount}/${total})`}
      </button>
    </div>
  );
}

function Progress({ states, current }: { states: string[]; current: number }) {
  return (
    <nav className="progress" aria-label="상 목록">
      {AWARDS.map((a, i) => (
        <button
          key={a.id}
          type="button"
          aria-current={i === current ? "step" : undefined}
          aria-label={`${i + 1}번 ${a.title}, ${states[i] === "done" ? "작성함" : "아직 안 씀"}`}
          title={a.title}
          onClick={() => go(String(i + 1))}
        >
          <Bulb on={states[i] === "done"} color={BULB_COLORS[i % BULB_COLORS.length]} index={i} />
        </button>
      ))}
    </nav>
  );
}

function PairSlots({ award, picks }: { award: Award; picks: string[] }) {
  const slot = (id: string | undefined) => (
    <span className="slot" data-empty={!id}>
      {id ? <Dumpling id={id} happy={award.pairIcon === "heart"} /> : <span className="slot-mark">?</span>}
      <span>{id ? nameOf(id) : "비어 있음"}</span>
    </span>
  );
  return (
    <div className="pair" aria-live="polite">
      {slot(picks[0])}
      <Sprite name={award.pairIcon === "heart" ? "heart" : "dots"} w={9} h={award.pairIcon === "heart" ? 8 : 5} scale={3} />
      {slot(picks[1])}
    </div>
  );
}

type QuestionProps = {
  award: Award;
  number: number;
  answer: Answer | undefined;
  state: "no-pick" | "no-reason" | "done";
  me: string;
  allowSelf: boolean;
  onChange: (patch: Partial<Answer>) => void;
};

function Question({ award, number, answer, state, me, allowSelf, onChange }: QuestionProps) {
  const picks = (answer?.picks ?? []).filter((p) => allowSelf || p !== me);
  const reason = answer?.reason ?? "";
  const isPair = award.pick === 2;
  const last = number === AWARDS.length;

  const toggle = (id: string) => {
    if (picks.includes(id)) onChange({ picks: picks.filter((p) => p !== id) });
    else onChange({ picks: [...picks, id].slice(-award.pick) });
  };

  const names = picks.map(nameOf);
  const why =
    names.length < award.pick
      ? isPair ? "왜 그 두 사람이에요?" : "왜 그 사람이에요?"
      : isPair
        ? `왜 ${names[0]}, ${names[1]}${hasBatchim(names[1]) ? "이에요" : "예요"}?`
        : `왜 ${names[0]}${hasBatchim(names[0]) ? "이에요" : "예요"}?`;

  return (
    <div className="question">
      <header className="award">
        <p className="count">{number} / {AWARDS.length}</p>
        <h1 data-step-title tabIndex={-1}>{award.title}</h1>
        <p>{award.description}</p>
      </header>

      <section className="choose">
        <p className="ask">{isPair ? "두 명을 골라 한 쌍으로 묶어주세요." : "한 명을 골라주세요."}</p>
        <Steamer label={`${award.title} 받을 사람`} picked={picks} onPick={toggle} disabledId={allowSelf ? undefined : me} />
        {isPair && <PairSlots award={award} picks={picks} />}
      </section>

      <section className="panel snowy reason">
        <label htmlFor="reason">{why}</label>
        <div className="hint" id="reason-hint">
          <p>받는 사람에게 <b>익명</b>으로 전달돼요.</p>
          <p>객관식 정량평가와 함께 서술형 정성평가도 반영되니, 있었던 일을 떠올려서 잘 적어주세요!</p>
        </div>
        <textarea
          id="reason"
          value={reason}
          maxLength={REASON_MAX}
          rows={5}
          aria-describedby="reason-hint"
          placeholder="예: 저번 합주 때 있었던 그 일..."
          onChange={(e) => onChange({ reason: e.target.value })}
        />
        <p className="counter">{reason.length} / {REASON_MAX}</p>
      </section>

      <div className="nav">
        <button type="button" className="btn" onClick={() => go(number === 1 ? "" : String(number - 1))}>
          이전
        </button>
        <button type="button" className={state === "done" ? "btn primary" : "btn"} onClick={() => go(last ? "review" : String(number + 1))}>
          {state !== "done" ? "일단 넘어가기" : last ? "다 적은 거 확인하기" : "다음 상"}
        </button>
      </div>
    </div>
  );
}

type ReviewProps = { ballot: Ballot; states: string[]; onSubmitted: () => void; me: string; allowSelf: boolean };

function Review({ ballot, states, onSubmitted, me, allowSelf }: ReviewProps) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, start] = useTransition();
  const [error, setError] = useState("");
  const missing = states.filter((s) => s !== "done").length;
  const busy = sending || refreshing;

  const submit = async () => {
    setSending(true);
    setError("");
    const r = await call("/api/submit", { ballot });
    setSending(false);
    if (r.ok) onSubmitted();
    if (r.ok || r.error.submitted) {
      history.replaceState(null, "", location.pathname);
      start(() => router.refresh());
      return;
    }
    dialog.current?.close();
    setError(r.error.error);
  };

  return (
    <>
      <header className="award">
        <h1 data-step-title tabIndex={-1}>{missing ? `${missing}개 남았어요` : "다 골랐어요!"}</h1>
        <p>{missing ? "빈 곳을 누르면 바로 채우러 갈 수 있어요." : "고칠 게 있으면 눌러서 고치고, 괜찮으면 제출해 주세요."}</p>
      </header>

      <ol className="panel snowy review">
        {AWARDS.map((a, i) => {
          const picks = (ballot[a.id]?.picks ?? []).filter((p) => allowSelf || p !== me);
          return (
            <li key={a.id}>
              <button type="button" onClick={() => go(String(i + 1))} data-missing={states[i] !== "done"}>
                <span className="review-pics">
                  {picks.length ? picks.map((p) => <Dumpling key={p} id={p} scale={1} still />) : <Bulb on={false} color="red" />}
                </span>
                <span className="review-text">
                  <b>{a.title}</b>
                  <span>
                    {states[i] === "no-pick"
                      ? a.pick === 2 ? "두 명을 아직 안 골랐어요" : "아직 안 골랐어요"
                      : picks.map(nameOf).join(", ") + (states[i] === "no-reason" ? " (사유를 안 적었어요)" : "")}
                  </span>
                  {ballot[a.id]?.reason.trim() && <span className="review-reason">{ballot[a.id].reason}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="error" role="alert">{error}</p>
      <button
        type="button"
        className="btn primary big"
        disabled={busy}
        onClick={() => (missing ? go(String(states.findIndex((s) => s !== "done") + 1)) : dialog.current?.showModal())}
      >
        {missing ? "남은 거 채우러 가기" : "제출하기"}
      </button>

      <dialog ref={dialog} className="panel" aria-labelledby="submit-title">
        <h2 id="submit-title">이대로 제출할까요?</h2>
        <p>제출하면 고칠 수 없어요. 누가 썼는지 저장하지 않아서 나중에 찾아 바꿀 방법이 없거든요.</p>
        <div className="row">
          <button type="button" className="btn" disabled={busy} onClick={() => dialog.current?.close()}>더 볼게요</button>
          <button type="button" className="btn primary" disabled={busy} onClick={() => void submit()}>
            {busy ? "제출하는 중" : "제출하기"}
          </button>
        </div>
      </dialog>
    </>
  );
}
