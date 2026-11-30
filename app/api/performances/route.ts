import type { NextRequest } from "next/server";
import { hasKopis, listPerformances, rangeFor, todayKst, ymd } from "@/lib/kopis";

// 공연 목록: /api/performances?when=week&genre=AAAA&region=11&keyword=햄릿&state=02
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const keyword = sp.get("keyword")?.trim() || undefined;
  let range = rangeFor(sp.get("when") || "week");
  if (keyword || sp.get("when") === "month") {
    // 검색할 때는 오늘부터 30일 (KOPIS 최대 31일)
    const t = todayKst();
    range = { stdate: ymd(t), eddate: ymd(new Date(t.getTime() + 30 * 86400000)), label: "30일" };
  }
  try {
    const items = await listPerformances({
      ...range,
      genre: sp.get("genre") || undefined,
      region: sp.get("region") || undefined,
      keyword,
      state: sp.get("state") || undefined,
      rows: Number(sp.get("rows") || 30),
    });
    return Response.json({ items, sample: !hasKopis() });
  } catch (e) {
    return Response.json({ items: [], error: e instanceof Error ? e.message : "오류" }, { status: 502 });
  }
}
