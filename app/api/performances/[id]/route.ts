import type { NextRequest } from "next/server";
import { getPerformance, hasKopis } from "@/lib/kopis";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const item = await getPerformance(id);
    if (!item) return Response.json({ error: "공연을 찾을 수 없어요" }, { status: 404 });
    return Response.json({ item, sample: !hasKopis() });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "오류" }, { status: 502 });
  }
}
