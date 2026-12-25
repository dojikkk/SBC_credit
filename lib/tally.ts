import { AWARDS, MEMBERS, type Award } from "./config";

export type Vote = { id: string; award: string; picks: string[]; reason: string };
export type Row = { picks: string[]; count: number; rank: number; tied: boolean; wins: boolean; reasons: { id: string; text: string }[] };
export type AwardResult = { award: Award; rows: Row[]; needsDecision: boolean };

/** 상별 순위. 동점은 같은 등수(1, 1, 3)로 매긴다. */
export function tally(votes: Vote[]): AwardResult[] {
  return AWARDS.map((award) => {
    const groups = new Map<string, Pick<Row, "picks" | "reasons">>();
    for (const v of votes) {
      if (v.award !== award.id) continue;
      const picks = MEMBERS.map((m) => m.id).filter((id) => v.picks.includes(id));
      const key = picks.join("+");
      const g = groups.get(key) ?? { picks, reasons: [] };
      g.reasons.push({ id: v.id, text: v.reason });
      groups.set(key, g);
    }
    const sorted = [...groups.values()].sort((a, b) => b.reasons.length - a.reasons.length);
    const rows = sorted.map((g) => {
      const count = g.reasons.length;
      const rank = 1 + sorted.filter((o) => o.reasons.length > count).length;
      const tied = sorted.filter((o) => o.reasons.length === count).length > 1;
      return { ...g, count, rank, tied, wins: rank <= award.winners };
    });
    return { award, rows, needsDecision: rows.filter((r) => r.wins).length > award.winners };
  });
}

/** 사람별로 1등권에 든 상 */
export function winsByMember(results: AwardResult[]) {
  return MEMBERS.map((member) => ({
    member,
    wins: results.flatMap((r) =>
      r.rows
        .filter((row) => row.wins && row.picks.includes(member.id))
        .map(() => ({ title: r.award.title, undecided: r.needsDecision })),
    ),
  }));
}

export function toCsv(results: AwardResult[], nameOf: (id: string) => string) {
  const cell = (v: string | number) => {
    const s = String(v);
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
  };
  const lines = [["상", "순위", "받은 사람", "득표", "사유"].map(cell).join(",")];
  for (const { award, rows } of results) {
    for (const row of rows) {
      for (const reason of row.reasons) {
        lines.push([award.title, row.rank, row.picks.map(nameOf).join(" + "), row.count, reason.text].map(cell).join(","));
      }
    }
  }
  return "\uFEFF" + lines.join("\r\n");
}
