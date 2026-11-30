import "server-only";
import { GoogleGenAI } from "@google/genai";

const KEY = process.env.GEMINI_API_KEY || "";
// 모델 이름은 바뀔 수 있어서, 앞에서부터 차례로 시도합니다.
const MODELS = [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-3.5-flash", "gemini-2.5-flash"].filter(
  Boolean,
) as string[];

export const hasGemini = () => KEY.length > 0;

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Gemini에 JSON 응답을 요청합니다. 실패하면 null */
export async function askJson<T>(prompt: string, image?: { mimeType: string; base64: string }): Promise<T | null> {
  if (!hasGemini()) return null;
  const ai = new GoogleGenAI({ apiKey: KEY });
  const parts: Part[] = [{ text: prompt }];
  if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });

  for (const model of MODELS) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: { responseMimeType: "application/json", temperature: 0.8 },
      });
      const text = (res.text ?? "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
      return JSON.parse(text) as T;
    } catch (e) {
      console.error(`[gemini] ${model} 실패:`, e instanceof Error ? e.message : e);
    }
  }
  return null;
}
