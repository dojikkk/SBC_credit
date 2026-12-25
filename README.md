# 2026 샤룽클 어워즈 투표

10명이 상 18개에 투표하는 사이트. Next.js + Supabase + Vercel.

- 투표: `/`
- 관리자: `/admin` (투표 열기, 마감, 결과 보기)

## 배포 순서

### 1. Supabase

1. 새 프로젝트를 만든다.
2. SQL Editor에 `supabase/schema.sql` 내용을 통째로 붙여넣고 Run.
3. 프로젝트 설정에서 값 두 개를 복사한다.
   - Project URL (`https://xxxx.supabase.co`)
   - Secret key (`sb_secret_...`). publishable key가 아니라 **secret** key다.

### 2. Vercel

1. 이 폴더를 GitHub 저장소에 올리고 Vercel에서 Import 한다. (또는 폴더 안에서 `npx vercel --prod`)
2. Environment Variables에 세 개를 넣는다.

| 이름 | 값 |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SECRET_KEY` | Secret key |
| `ADMIN_PASSWORD` | 관리자 화면 비밀번호. 직접 정하면 된다 (길게) |

3. Deploy. 환경 변수를 나중에 넣었다면 다시 배포해야 적용된다.

### 3. 투표 진행

1. `/admin`에서 **투표 열기**. 열기 전에도 친구들이 들어와 생년월일을 등록할 수 있다.
2. 테스트를 했다면 단톡방에 뿌리기 전에 **전부 지우기**를 누른다.
3. 다 모이면 **투표 마감하기**, **결과 보기**.

secret key와 관리자 비밀번호는 GitHub에 올리지 않는다. `.env.local`은 `.gitignore`에 들어 있다.

## 고치는 곳

| 바꾸고 싶은 것 | 파일 |
|---|---|
| 이름, 포지션, 악기, 만두 색, 상 이름과 설명, 상별 후보, 글자 수 제한 | `lib/config.ts` |
| 상장 문구 (관리자 결과 화면에만 나옴) | `lib/certificates.ts` |
| 색, 크기, 움직임 속도 | `app/globals.css` |
| 눈 양과 속도, 불꽃놀이 | `components/Scene.tsx` |
| 만두, 악기, 찜통, 전구, 마을 그림 | `public/sprites/` |

## 방장이 할 수 있는 것

`/admin`에서 언제든 투표를 열고 닫고, 투표 중에도 결과를 보고, 표를 하나씩 지우고, 제출한 사람을 다시 투표하게 할 수 있다. 본인 투표 허용 여부도 아무 때나 바꿀 수 있다.

## 익명

- `votes` 표에는 상, 받은 사람, 사유만 있다. 작성자와 시각은 저장하지 않는다.
- 표가 들어올 때마다 저장 순서를 전부 다시 섞는다.
- 단, 방장이 투표 중에 결과를 계속 보면 방금 늘어난 표가 누구 것인지 짐작할 수 있다. 그게 싫으면 마감한 뒤에 본다.

움직임을 줄이도록 설정한 폰에서는 눈과 애니메이션이 멈춘 그림으로 나온다.

## 내 컴퓨터에서 돌리기

`.env.example`을 `.env.local`로 복사해 값을 채운 뒤

```
npm install
npm run dev
```

글꼴은 갈무리(Galmuri11, SIL OFL 1.1). 라이선스는 `app/fonts/OFL.md`.
