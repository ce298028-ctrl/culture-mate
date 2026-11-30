import { askJson } from "@/lib/gemini";
import { getPerformance } from "@/lib/kopis";
import type { Guide } from "@/lib/types";

// 첫 관람 가이드: 좌석·매너·준비물
export async function POST(req: Request) {
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id) return Response.json({ error: "공연 id가 필요해요" }, { status: 400 });

  const p = await getPerformance(id).catch(() => null);
  if (!p) return Response.json({ error: "공연을 찾을 수 없어요" }, { status: 404 });

  const prompt = `공연을 처음 보러 가는 대학생을 위한 '첫 관람 가이드'를 만들어 줘.

[공연 정보]
- 제목: ${p.title}
- 장르: ${p.genre}
- 공연장: ${p.venue}
- 러닝타임: ${p.runtime || "정보 없음"}
- 관람 연령: ${p.age || "정보 없음"}
- 가격: ${p.price.slice(0, 150) || "정보 없음"}

[규칙]
- 이 장르와 공연장 규모에 맞는 일반적인 안내를 해 줘. 이 공연장의 구체적인 좌석 번호나 확인되지 않은 사실은 지어내지 마.
- seat: 좌석 고르는 팁 3개, manners: 관람 매너 4개, items: 준비물 3개. 각 항목은 40자 이내 한 문장.
- tip: 처음 보는 사람에게 주는 한 줄 응원.

다음 JSON 형식으로만 답해:
{"seat":[],"manners":[],"items":[],"tip":""}`;

  const ai = await askJson<Omit<Guide, "ai">>(prompt);
  const fallback: Omit<Guide, "ai"> = {
    seat: [
      "처음이라면 무대 전체가 보이는 중앙 블록이 무난해요",
      "뮤지컬·연극은 앞쪽보다 중간 열이 표정과 무대를 함께 보기 좋아요",
      "예매처 좌석 시야 후기를 한 번 찾아보세요",
    ],
    manners: [
      "공연 중 휴대폰은 전원을 끄거나 무음으로 해 주세요",
      "사진·영상 촬영은 커튼콜 허용 여부를 먼저 확인하세요",
      "앞사람 시야를 가리지 않게 등을 등받이에 붙여 주세요",
      "늦으면 입장이 제한될 수 있으니 일찍 도착하세요",
    ],
    items: ["모바일 티켓 또는 예매 번호", "신분증 (할인 예매 시 증빙 필요)", "얇은 겉옷 (공연장이 추울 수 있어요)"],
    tip: "처음엔 누구나 낯설어요. 즐기러 가는 거니까 편하게!",
  };
  return Response.json({ ...(ai ?? fallback), ai: !!ai } satisfies Guide);
}
