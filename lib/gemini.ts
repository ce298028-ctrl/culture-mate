import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const KEY = process.env.GEMINI_API_KEY || "";
// 빠른 모델부터 차례로 시도합니다. (모델 이름은 바뀔 수 있어서 여러 개를 준비)
const MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-flash-latest",
  "gemini-2.5-flash",
].filter(Boolean) as string[];

export const hasGemini = () => KEY.length > 0;

// 한 번 성공한 조합(모델 + 생각 줄이기 설정)을 기억해서 다음부터는 바로 사용
let good: { model: string; fast: boolean } | null = null;

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Gemini에 JSON 응답을 요청합니다. 실패하면 null */
export async function askJson<T>(prompt: string, image?: { mimeType: string; base64: string }): Promise<T | null> {
  if (!hasGemini()) return null;
  const ai = new GoogleGenAI({ apiKey: KEY });
  const parts: Part[] = [{ text: prompt }];
  if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });

  // fast = '생각' 단계를 최소로 줄여서 빨리 답하게 하는 설정. 지원 안 하는 모델이면 끄고 다시 시도
  const tries: { model: string; fast: boolean }[] = [];
  if (good) tries.push(good);
  for (const model of MODELS) {
    for (const fast of [true, false]) {
      if (!tries.some((t) => t.model === model && t.fast === fast)) tries.push({ model, fast });
    }
  }

  for (const t of tries) {
    try {
      const res = await ai.models.generateContent({
        model: t.model,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json",
          temperature: 0.8,
          ...(t.fast ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } } : {}),
        },
      });
      const text = (res.text ?? "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
      const parsed = JSON.parse(text) as T;
      good = t;
      return parsed;
    } catch (e) {
      console.error(`[gemini] ${t.model}${t.fast ? " (fast)" : ""} 실패:`, e instanceof Error ? e.message : e);
    }
  }
  return null;
}
