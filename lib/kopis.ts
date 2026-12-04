import "server-only";
import { XMLParser } from "fast-xml-parser";
import type { Performance, PerformanceDetail } from "./types";
import { SAMPLE_PERFORMANCES } from "./sample";

// KOPIS(공연예술통합전산망) Open API
// 문서: https://kopis.or.kr/por/cs/openapi/openApiList.do?menuId=MNU_00074
const BASE = process.env.KOPIS_BASE_URL || "http://www.kopis.or.kr/openApi/restful";
const KEY = process.env.KOPIS_API_KEY || "";

export const hasKopis = () => KEY.length > 0;

const parser = new XMLParser({
  ignoreAttributes: true,
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => ["db", "styurl", "relate"].includes(name),
});

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
/** "소극장 공유 (소극장 공유)"처럼 같은 이름이 반복되면 한 번만 */
const cleanVenue = (v: string) => v.replace(/^(.+) \((\1)\)$/, "$1");
const https = (url: string) => url.replace(/^http:\/\//, "https://");

/** 한국 시간 기준 YYYYMMDD */
export function ymd(d: Date) {
  const k = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  return k.toISOString().slice(0, 10).replace(/-/g, "");
}

/** 한국 시간 기준 오늘 0시 */
export function todayKst() {
  const now = new Date();
  const k = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  k.setUTCHours(0, 0, 0, 0);
  return new Date(k.getTime() - 9 * 60 * 60 * 1000);
}

export function rangeFor(when: string): { stdate: string; eddate: string; label: string } {
  const t = todayKst();
  const day = (offset: number) => new Date(t.getTime() + offset * 86400000);
  // 한국 시간 요일 (0=일)
  const dow = new Date(t.getTime() + 9 * 3600000).getUTCDay();
  if (when === "today") return { stdate: ymd(t), eddate: ymd(t), label: "오늘" };
  if (when === "weekend") {
    const toSat = dow === 0 ? -1 : 6 - dow; // 일요일이면 어제(토)부터
    const sat = day(toSat);
    const sun = new Date(sat.getTime() + 86400000);
    const start = dow === 0 ? t : sat;
    return { stdate: ymd(start), eddate: ymd(sun), label: "이번 주말" };
  }
  if (when === "month") return { stdate: ymd(t), eddate: ymd(day(30)), label: "한 달 안" }; // KOPIS는 최대 31일
  return { stdate: ymd(t), eddate: ymd(day(7)), label: "일주일 안" };
}

function toPerformance(db: Record<string, unknown>): Performance {
  return {
    id: str(db.mt20id),
    title: str(db.prfnm),
    start: str(db.prfpdfrom),
    end: str(db.prfpdto),
    venue: cleanVenue(str(db.fcltynm)),
    poster: https(str(db.poster)),
    area: str(db.area),
    genre: str(db.genrenm),
    state: str(db.prfstate),
  };
}

async function kopisGet(path: string, params: Record<string, string | undefined>) {
  const qs = new URLSearchParams({ service: KEY });
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const res = await fetch(`${BASE}/${path}?${qs.toString()}`, { next: { revalidate: 1800 } });
  if (!res.ok) throw new Error(`KOPIS 응답 오류 (${res.status})`);
  const xml = await res.text();
  const data = parser.parse(xml);
  const rows: Record<string, unknown>[] = data?.dbs?.db ?? [];
  if (rows.length && rows[0].returncode) {
    throw new Error(`KOPIS 오류: ${str(rows[0].errmsg) || str(rows[0].returncode)}`);
  }
  return rows;
}

export type ListQuery = {
  stdate: string;
  eddate: string;
  genre?: string;
  region?: string;
  keyword?: string;
  state?: string; // 01 공연예정, 02 공연중
  rows?: number;
  page?: number;
};

export async function listPerformances(q: ListQuery): Promise<Performance[]> {
  if (!hasKopis()) {
    return SAMPLE_PERFORMANCES.filter((p) => !q.keyword || p.title.includes(q.keyword));
  }
  const rows = await kopisGet("pblprfr", {
    stdate: q.stdate,
    eddate: q.eddate,
    cpage: String(q.page ?? 1),
    rows: String(Math.min(q.rows ?? 30, 100)),
    shcate: q.genre,
    signgucode: q.region,
    shprfnm: q.keyword,
    prfstate: q.state,
  });
  return rows.map(toPerformance).filter((p) => p.id);
}

export async function getPerformance(id: string): Promise<PerformanceDetail | null> {
  if (!hasKopis() || id.startsWith("SAMPLE")) {
    return SAMPLE_PERFORMANCES.find((p) => p.id === id) ?? null;
  }
  const rows = await kopisGet(`pblprfr/${encodeURIComponent(id)}`, {});
  const db = rows[0];
  if (!db) return null;
  const styurls = (db.styurls as { styurl?: unknown[] } | undefined)?.styurl ?? [];
  const relates = (db.relates as { relate?: Record<string, unknown>[] } | undefined)?.relate ?? [];
  return {
    ...toPerformance(db),
    facilityId: str(db.mt10id),
    cast: str(db.prfcast),
    runtime: str(db.prfruntime),
    age: str(db.prfage),
    price: str(db.pcseguidance),
    schedule: str(db.dtguidance),
    story: str(db.sty),
    images: styurls.map((u) => https(str(u))).filter(Boolean),
    links: relates
      .map((r) => ({ name: str(r.relatenm), url: str(r.relateurl) }))
      .filter((l) => l.url.startsWith("http")),
  };
}

/** 가격 문자열에서 가장 싼 가격(원) 추출. 못 찾으면 null */
export function minPrice(price: string): number | null {
  if (/무료/.test(price)) return 0;
  const nums = [...price.matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/g)].map((m) => Number(m[1].replace(/,/g, "")));
  return nums.length ? Math.min(...nums) : null;
}

/** 공연장 주소에서 동네 이름 뽑기: "서울특별시 종로구 대학로 116 (동숭동)" → "종로구 동숭동" */
export function areaFromAddress(adres: string): string {
  const gu = adres.match(/([가-힣]+[구군])\s/)?.[1] ?? adres.match(/([가-힣]+시)\s/g)?.pop()?.trim() ?? "";
  const dong = adres.match(/\(([^)]*)\)/)?.[1]?.split(/[,\s]+/).find((t) => /[가-힣]+(동|가|리|읍|면)$/.test(t) && !/[0-9]/.test(t));
  if (dong) return `${gu} ${dong}`.trim();
  const road = adres.match(/[구군]\s+([가-힣0-9]+(?:로|길))/)?.[1];
  if (road) return `${gu} ${road}`.trim();
  return gu;
}

/** 공연시설 상세에서 동네 이름. 못 찾으면 "" */
export async function getFacilityArea(facilityId: string): Promise<string> {
  if (!hasKopis() || !facilityId) return "";
  const rows = await kopisGet(`prfplc/${encodeURIComponent(facilityId)}`, {});
  return areaFromAddress(str(rows[0]?.adres));
}
