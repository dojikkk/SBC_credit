"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { call } from "@/lib/api";
import { EVENT_NAME, EVENT_YEAR } from "@/lib/config";
import { josa, nameOf } from "@/lib/text";
import { Garland } from "./Dumpling";
import { Steamer } from "./Steamer";

export function Enter({ registered }: { registered: Record<string, boolean> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState<string | null>(null);
  const [known, setKnown] = useState(registered);
  const [birth, setBirth] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const busy = sending || refreshing;

  useEffect(() => {
    if (!who || confirming) return;
    input.current?.focus({ preventScroll: true });
    input.current?.closest(".panel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [who, confirming]);

  const choose = (id: string) => {
    setWho(id);
    setBirth("");
    setError("");
    setConfirming(false);
  };

  const send = async (register: boolean) => {
    if (!who) return;
    if (birth.length !== 8) {
      setError("생년월일 8자리를 다 입력해 주세요. 예: 20070315");
      return;
    }
    setError("");
    setSending(true);
    const r = await call<{ needRegister?: boolean }>("/api/login", { member: who, birth, register });
    setSending(false);
    if (!r.ok) {
      setError(r.error.error);
      setConfirming(false);
      if (r.error.registered) setKnown((k) => ({ ...k, [who]: true }));
    } else if (r.data.needRegister) {
      setKnown((k) => ({ ...k, [who]: false }));
      setConfirming(true);
    } else {
      history.replaceState(null, "", location.pathname);
      startRefresh(() => router.refresh());
    }
  };

  const pretty = `${birth.slice(0, 4)}년 ${+birth.slice(4, 6)}월 ${+birth.slice(6, 8)}일`;

  return (
    <main className="page narrow">
      <Garland />
      <header className="masthead">
        <h1>{EVENT_YEAR}<br />{EVENT_NAME}</h1>
        <p>{open ? "본인 만두를 눌러주세요." : "올해를 빛낸 상 18개의 주인공을 뽑아주세요."}</p>
      </header>

      <Steamer label="본인 선택" picked={who ? [who] : []} onPick={choose} open={open} lidded />

      {!open && (
        <button type="button" className="btn primary big" onClick={() => setOpen(true)}>
          뚜껑 열고 입장하기
        </button>
      )}

      {who && !confirming && (
        <form
          className="panel snowy"
          onSubmit={(e) => {
            e.preventDefault();
            void send(false);
          }}
        >
          <label htmlFor="birth">{josa(nameOf(who), "이", "")} 생년월일</label>
          <p className="hint">
            {known[who]
              ? "처음 등록한 생년월일을 입력해 주세요."
              : "처음 들어왔네요. 지금 입력한 생년월일이 앞으로 비밀번호가 돼요."}
          </p>
          <div className="row">
            <input
              id="birth"
              ref={input}
              value={birth}
              onChange={(e) => setBirth(e.target.value.replace(/\D/g, "").slice(0, 8))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="20070315"
              aria-describedby="birth-error"
              aria-invalid={!!error}
            />
            <button className="btn primary" disabled={busy}>
              {busy ? "여는 중" : "들어가기"}
            </button>
          </div>
          <p id="birth-error" className="error" role="alert">{error}</p>
        </form>
      )}

      {who && confirming && (
        <div className="panel snowy" role="alertdialog" aria-labelledby="confirm-title">
          <h2 id="confirm-title">{pretty}, 맞아요?</h2>
          <p className="hint">
            한 번 등록하면 {josa(nameOf(who), "이는", "는")} 이 생년월일로만 들어올 수 있어요. 본인 이름이 맞는지도 확인해 주세요.
          </p>
          <div className="row">
            <button type="button" className="btn" onClick={() => setConfirming(false)} disabled={busy}>
              다시 입력
            </button>
            <button type="button" className="btn primary" onClick={() => void send(true)} disabled={busy} autoFocus>
              {busy ? "여는 중" : "등록하고 들어가기"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
