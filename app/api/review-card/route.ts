import { askJson } from "@/lib/gemini";
import { CARD_COLORS } from "@/lib/constants";
import type { ReviewCardDraft } from "@/lib/types";

// AI 후기 카드: 티켓 사진 + 한 줄 감상 → 카드 문구
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: "요청 형식이 올바르지 않아요" }, { status: 400 });

  const oneLine = String(form.get("oneLine") || "").slice(0, 200);
  const titleHint = String(form.get("title") || "").slice(0, 100);
  const file = form.get("image");

  let image: { mimeType: string; base64: string } | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.size > 6 * 1024 * 1024) return Response.json({ error: "사진은 6MB 이하로 올려 주세요" }, { status: 400 });
    image = { mimeType: file.type || "image/jpeg", base64: Buffer.from(await file.arrayBuffer()).toString("base64") };
  }

  const prompt = `관람 후기를 SNS에 올릴 '후기 카드'로 만들어 줘.
${image ? "첨부한 사진은 공연·전시 티켓이야. 사진에서 공연명, 관람 날짜, 공연장을 읽어 줘. 안 보이면 빈 문자열로 둬." : ""}
- 사용자가 적은 공연명(있으면 우선): ${titleHint || "없음"}
- 사용자의 한 줄 감상: ${oneLine || "없음"}

[규칙]
- cardText: 한 줄 감상의 뜻과 말투를 살려 카드에 넣을 문장으로 다듬기 (50자 이내, 과장 금지)
- hashtags: 어울리는 해시태그 3개 (#포함)
- color: 분위기에 맞는 색 하나를 다음 중에서 고르기 ${JSON.stringify(CARD_COLORS)}
- watchedOn은 "2026.12.07" 형식

다음 JSON 형식으로만 답해:
{"title":"","watchedOn":"","venue":"","cardText":"","hashtags":[],"color":""}`;

  const ai = await askJson<Omit<ReviewCardDraft, "ai">>(prompt, image);
  const draft: ReviewCardDraft = {
    title: ai?.title || titleHint || "오늘의 관람",
    watchedOn: ai?.watchedOn || "",
    venue: ai?.venue || "",
    cardText: ai?.cardText || oneLine || "오늘의 공연, 오래 기억할 것 같아.",
    hashtags: (ai?.hashtags?.length ? ai.hashtags : ["#문화생활메이트", "#관람기록", "#오늘의공연"]).slice(0, 3),
    color: CARD_COLORS.includes(ai?.color ?? "") ? ai!.color : CARD_COLORS[0],
    ai: !!ai,
  };
  return Response.json(draft);
}
