import type { NextRequest } from "next/server";
import { getFacilityArea } from "@/lib/kopis";

// 공연장 동네 이름: /api/place-area?id=FC000001 → { area: "종로구 동숭동" }
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") || "";
  const area = await getFacilityArea(id).catch(() => "");
  return Response.json({ area });
}
