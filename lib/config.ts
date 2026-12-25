// 사람, 상, 규칙은 전부 이 파일에서 고친다. DB는 건드리지 않아도 된다.
// 단, 투표를 시작한 뒤에는 id를 바꾸지 말 것.

export type Flavor =
  | "plain" | "beet" | "spinach" | "squid" | "pumpkin"
  | "carrot" | "taro" | "butterfly" | "sesame" | "matcha";

export type Prop =
  | "guitar" | "guitar2" | "bass" | "bass2"
  | "mic" | "mic2" | "mic3" | "drums" | "drums2" | "keys";

export type Member = { id: string; name: string; part: string; flavor: Flavor; prop: Prop };

// part는 포지션 메모, prop은 만두가 연주하는 악기 그림. 숫자가 붙은 건 색만 다르다.
export const MEMBERS: Member[] = [
  { id: "jueun", name: "주은", part: "기타", flavor: "beet", prop: "guitar" },
  { id: "minyeong", name: "민영", part: "베이스", flavor: "pumpkin", prop: "bass" },
  { id: "hyeonjeong", name: "현정", part: "보컬", flavor: "taro", prop: "mic" },
  { id: "gahyeon", name: "가현", part: "드럼", flavor: "butterfly", prop: "drums" },
  { id: "seulgi", name: "슬기", part: "보컬", flavor: "spinach", prop: "mic2" },
  { id: "bogyeom", name: "보겸", part: "기타", flavor: "carrot", prop: "guitar2" },
  { id: "hani", name: "한이", part: "보컬", flavor: "plain", prop: "mic3" },
  { id: "junsu", name: "준수", part: "드럼", flavor: "matcha", prop: "drums2" },
  { id: "junho", name: "준호", part: "키보드", flavor: "squid", prop: "keys" },
  { id: "uhyeon", name: "우현", part: "베이스", flavor: "sesame", prop: "bass2" },
];

export type Award = {
  id: string;
  title: string;
  /** 투표할 때 보이는 짧은 설명 */
  description: string;
  /** 1 = 한 명, 2 = 두 명을 한 쌍으로 */
  pick: 1 | 2;
  /** 몇 등까지 상을 받는지 */
  winners: number;
  pairIcon?: "heart" | "dots";
  /** 후보를 정해둔 상. 없으면 전원이 후보 */
  candidates?: string[];
};

const ACTORS = ["bogyeom", "hani", "junsu", "junho", "uhyeon"];
const ACTRESSES = ["jueun", "minyeong", "hyeonjeong", "gahyeon", "seulgi"];

export const EVENT_YEAR = "2026";
export const EVENT_NAME = "샤룽클 어워즈";
export const EVENT_TITLE = `${EVENT_YEAR} ${EVENT_NAME}`;

export const AWARDS: Award[] = [
  { id: "best-actor", title: "남우주연상", description: "아발론에서 신들린 연기로 모두를 감쪽같이 속인 사람에게 주는 상", pick: 1, winners: 1, candidates: ACTORS },
  { id: "best-actress", title: "여우주연상", description: "아발론에서 진짜 여우 같은 모습으로 모두를 속인 사람에게 주는 상", pick: 1, winners: 1, candidates: ACTRESSES },
  { id: "best-couple", title: "베스트 커플상", description: "늘 붙어 다니고 궁합이 제일 잘 맞는 두 사람에게 주는 상. 두 쌍을 뽑아요.", pick: 2, winners: 2, pairIcon: "heart" },
  { id: "get-closer", title: "친해지기 바라상", description: "8월부터 같이 공연했는데 아직도 제일 어색한 두 사람에게 주는 상", pick: 2, winners: 1, pairIcon: "dots" },
  { id: "lightweight", title: "술찌상", description: "술을 제일 못 마시는 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "heavy-drinker", title: "주당상", description: "술을 제일 좋아하고 잘 마시는 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "secret-study", title: "뒷공부상", description: "안 했다면서 뒤에서 제일 열심히 공부한 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "knocked-out", title: "기절상", description: "한번 잠들면 아무도 못 깨우는 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "mood-maker", title: "분위기 메이커상", description: "텐션과 재치로 우리를 친해지게 만든 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "onion", title: "양파상", description: "예의 바른 이미지와 달리 벗길수록 새로운 매력이 나오는 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "thanks-for-coming", title: "와줘서 고마워요상", description: "바쁜데도 시간 내서 와준 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "smiley", title: "웃상", description: "비가 오나 눈이 오나 늘 웃고 있는 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "reaction", title: "최고의 리액션상", description: "다들 읽씹할 때도 단톡방에서 꼭 리액션해 준 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "keeper", title: "샤룽클 지킴이상", description: "계속 약속을 제안하고 모임에 꾸준히 나온 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "sincere", title: "성실상", description: "어울림 타임에도 늘 제시간에 와서 기다려 준 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "stage-born", title: "무대체질상", description: "무대에만 오르면 180도 돌변해서 제일 신나게 즐기는 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "research-subject", title: "연구대상", description: "도대체 무슨 생각을 하는지 늘 궁금한 사람에게 주는 상", pick: 1, winners: 1 },
  { id: "all-rounder", title: "팔방미인상", description: "못 하는 게 없는 사람에게 주는 상", pick: 1, winners: 1 },
];

export const REASON_MAX = 500;

// 생년월일을 이만큼 연달아 틀리면 잠시 잠근다.
export const LOGIN_MAX_TRIES = 5;
export const LOGIN_LOCK_MINUTES = 10;

export type VoteStatus = "ready" | "open" | "closed";
export type Answer = { picks: string[]; reason: string };
export type Ballot = Record<string, Answer>;

export const memberById = (id: string) => MEMBERS.find((m) => m.id === id);

/** 이 상에서 고를 수 있는 사람인지. 화면과 서버가 같이 쓴다. */
export const canPick = (award: Award, id: string, me: string, allowSelf: boolean) =>
  !!memberById(id) && (allowSelf || id !== me) && (!award.candidates || award.candidates.includes(id));

export const validPicks = (award: Award, a: Answer | undefined, me: string, allowSelf: boolean) =>
  (a?.picks ?? []).filter((p) => canPick(award, p, me, allowSelf));

export const answerState = (award: Award, a: Answer | undefined, me: string, allowSelf: boolean) => {
  if (validPicks(award, a, me, allowSelf).length < award.pick) return "no-pick" as const;
  if (!a?.reason.trim()) return "no-reason" as const;
  return "done" as const;
};
