import { askJson } from "@/lib/gemini";
import { getPerformance, todayKst } from "@/lib/kopis";

type Course = { time: string; title: string; detail: string }[];
type AiResult = { dateTip?: string; course?: Course; tip?: string };

// 공연 하나로 하루 코스 짜기 (공연 예정작 포함)
export async function POST(req: Request) {
  const { id, companion } = (await req.json().catch(() => ({}))) as { id?: string; companion?: string };
  if (!id) return Response.json({ error: "공연 id가 필요해요" }, { status: 400 });

  const p = await getPerformance(id).catch(() => null);
  if (!p) return Response.json({ error: "공연을 찾을 수 없어요" }, { status: 404 });

  const today = new Date(todayKst().getTime() + 9 * 3600000).toISOString().slice(0, 10).replace(/-/g, ".");
  const upcoming = p.state === "공연예정";

  const prompt = `20대 대학생이 아래 공연을 보러 가는 날의 하루 코스를 짜 줘.

[공연 정보]
- 제목: ${p.title}
- 장르: ${p.genre}
- 공연장: ${p.venue}
- 기간: ${p.start} ~ ${p.end} (오늘은 ${today}, 상태: ${p.state})
- 공연 시간 안내: ${p.schedule.slice(0, 200) || "정보 없음"}
- 러닝타임: ${p.runtime || "정보 없음"}
- 동행: ${companion || "친구"}

[규칙]
1. dateTip: 언제 가면 좋을지 한 문장 (40자 안팎). ${upcoming ? "아직 개막 전이니 개막일과 예매를 미리 챙기라는 말을 넣어 줘." : "공연 기간 안에서 추천해 줘."} 공연 시간 안내에 있는 요일·시간만 써.
2. course: 4단계. 공연 시작 시간은 공연 시간 안내를 따르고, 공연 끝나는 시간은 러닝타임으로 계산해.
   실제 가게 이름은 지어내지 말고 "공연장 근처 카페"처럼 일반적으로 써.
3. tip: 이 공연을 볼 때 도움이 될 한 줄 팁.

다음 JSON 형식으로만 답해:
{"dateTip":"","course":[{"time":"14:00","title":"","detail":""}],"tip":""}`;

  const ai = await askJson<AiResult>(prompt);
  const course: Course = ai?.course?.length
    ? ai.course.slice(0, 5)
    : [
        { time: "공연 2시간 전", title: "식사", detail: "공연장 근처에서 든든하게 식사하기" },
        { time: "공연 30분 전", title: "입장 준비", detail: "티켓 확인하고 여유 있게 입장하기" },
        { time: "공연", title: p.title, detail: `${p.venue}에서 관람 (${p.runtime || "러닝타임 확인"})` },
        { time: "공연 후", title: "카페", detail: "근처 카페에서 감상 나누고 후기 카드 만들기" },
      ];

  return Response.json({
    dateTip: ai?.dateTip || (upcoming ? `${p.start} 개막 예정이에요. 예매 일정을 미리 확인하세요.` : `${p.end}까지 공연해요.`),
    course,
    tip: ai?.tip || "공연 시작 20~30분 전에 도착하면 여유롭게 입장할 수 있어요.",
    ai: !!ai,
  });
}
