import { askJson } from "@/lib/gemini";
import { getPerformance, hasKopis, listPerformances, minPrice, rangeFor } from "@/lib/kopis";
import type { Performance, PerformanceDetail, Recommendation } from "@/lib/types";

type Body = {
  mood?: string;
  budget?: number;
  companion?: string;
  when?: string;
  region?: string;
  genres?: string[];
};

type AiResult = {
  picks?: { id: string; reason: string }[];
  course?: { time: string; title: string; detail: string }[];
  tip?: string;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const when = body.when || "weekend";
  const range = rangeFor(when);
  const budget = Number(body.budget || 0);

  try {
    // 1) KOPIS에서 기간·지역·장르에 맞는 공연 후보 모으기
    const genres = (body.genres ?? []).slice(0, 3);
    const lists = await Promise.all(
      (genres.length ? genres : [undefined]).map((g) =>
        listPerformances({ ...range, genre: g, region: body.region || undefined, rows: 30 }).catch(() => [] as Performance[]),
      ),
    );
    const seen = new Set<string>();
    const pool = lists
      .flat()
      .filter((p) => p.state !== "공연완료" && !seen.has(p.id) && seen.add(p.id));
    shuffle(pool);

    // 2) 상위 후보의 상세 정보(가격·러닝타임) 가져오기
    const details = (
      await Promise.allSettled(pool.slice(0, 8).map((p) => getPerformance(p.id)))
    )
      .map((r) => (r.status === "fulfilled" ? r.value : null))
      .filter((d): d is PerformanceDetail => !!d);

    // 3) 예산 거르기 (가격을 모르는 공연은 남겨둠)
    let candidates = details;
    if (budget > 0) {
      const within = details.filter((d) => {
        const p = minPrice(d.price);
        return p === null || p <= budget;
      });
      if (within.length >= 3) candidates = within;
    }

    if (candidates.length === 0) {
      return Response.json({ error: "조건에 맞는 공연을 찾지 못했어요. 지역이나 장르를 바꿔 보세요." }, { status: 404 });
    }

    // 4) Gemini에게 3개 고르고 하루 코스 짜 달라고 하기
    const brief = candidates.map((d) => ({
      id: d.id,
      title: d.title,
      genre: d.genre,
      venue: d.venue,
      period: `${d.start}~${d.end}`,
      price: d.price.slice(0, 120),
      runtime: d.runtime,
      age: d.age,
      schedule: d.schedule.slice(0, 120),
    }));

    const prompt = `너는 20대 대학생의 문화생활 메이트야. 아래 사용자 조건과 공연 후보를 보고 추천해 줘.

[사용자 조건]
- 기분: ${!body.mood || body.mood === "아무거나" ? "상관없음 (서로 다른 장르로 다양하게 골라 줘)" : body.mood}
- 예산(1인): ${budget > 0 ? `${budget.toLocaleString()}원 이하` : "상관없음"}
- 동행: ${body.companion || "상관없음"}
- 언제: ${range.label}${when === "month" ? " (기간이 길어서 곧 개막하는 공연도 포함돼. 공연 기간을 보고 언제 가면 좋을지도 reason에 짧게 넣어 줘)" : ""}

[공연 후보 JSON]
${JSON.stringify(brief)}

[규칙]
1. 후보 중에서만 3개를 골라. id는 후보의 id를 그대로 써.
2. reason은 이 사용자에게 왜 맞는지 친구에게 말하듯 1~2문장(60자 안팎)으로.
3. course는 첫 번째 추천 공연을 중심으로 한 하루 코스 4단계. 공연 시간은 schedule을 참고해.
   실제 가게 이름은 지어내지 말고 "공연장 근처 카페"처럼 일반적으로 써.
4. tip은 이번 관람에 도움이 될 한 줄 팁.

다음 JSON 형식으로만 답해:
{"picks":[{"id":"","reason":""}],"course":[{"time":"14:00","title":"","detail":""}],"tip":""}`;

    const ai = await askJson<AiResult>(prompt);
    const byId = new Map(candidates.map((d) => [d.id, d]));

    let picks =
      ai?.picks
        ?.filter((p) => byId.has(p.id))
        .slice(0, 3)
        .map((p) => ({ performance: byId.get(p.id)!, reason: p.reason })) ?? [];
    for (const d of candidates) {
      if (picks.length >= 3) break;
      if (!picks.some((p) => p.performance.id === d.id)) {
        picks.push({ performance: d, reason: `오늘 같은 날 가볍게 보기 좋은 ${d.genre} 공연이에요.` });
      }
    }
    picks = picks.slice(0, 3);

    const first = picks[0].performance;
    const course =
      ai?.course?.length
        ? ai.course.slice(0, 5)
        : [
            { time: "12:30", title: "점심", detail: `${first.venue} 근처에서 가볍게 점심` },
            { time: "14:00", title: first.title, detail: `${first.venue}에서 관람 (${first.runtime || "러닝타임 확인"})` },
            { time: "16:30", title: "카페", detail: "공연장 근처 카페에서 감상 나누기" },
            { time: "18:00", title: "후기 카드", detail: "앱에서 티켓 사진으로 후기 카드 만들기" },
          ];

    const result: Recommendation = {
      picks,
      course,
      tip: ai?.tip || "공연 시작 20~30분 전에 도착하면 여유롭게 입장할 수 있어요.",
      ai: !!ai,
      sample: !hasKopis(),
    };
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "추천 중 오류가 났어요" }, { status: 500 });
  }
}

function shuffle<T>(arr: T[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
