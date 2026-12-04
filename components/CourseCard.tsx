"use client";
import { useEffect, useState } from "react";

type Step = { time: string; title: string; detail: string };

/** "예술의전당 [서울] (콘서트홀)" → "예술의전당" : 지도 검색이 잘 되게 지역·세부 홀 이름은 뺌 */
export function placeName(venue: string) {
  return venue.replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
}

const mapUrl = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

export default function CourseCard({
  course,
  venue,
  tip,
  dateTip,
  title = "하루 코스",
  facilityId,
}: {
  course: Step[];
  venue: string;
  tip?: string;
  dateTip?: string;
  title?: string;
  facilityId?: string;
}) {
  const place = placeName(venue);
  const [area, setArea] = useState("");

  // 공연장 이름으로 찾으면 가게가 1~2개만 나올 때가 있어서, 동네 이름으로 넓혀 찾는 버튼도 준비
  useEffect(() => {
    if (!facilityId) return;
    fetch(`/api/place-area?id=${encodeURIComponent(facilityId)}`)
      .then((r) => r.json())
      .then((d) => setArea(d.area || ""))
      .catch(() => {});
  }, [facilityId]);
  return (
    <div className="card p-5">
      <h2 className="section-title mb-4">{title}</h2>
      {dateTip && <p className="mb-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-sm font-semibold text-warm">📅 {dateTip}</p>}
      <ol className="relative space-y-4 border-l-2 border-brand-soft pl-5">
        {course.map((c, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand" aria-hidden="true" />
            <p className="text-xs font-bold text-brand">{c.time}</p>
            <p className="font-bold">{c.title}</p>
            <p className="text-sm text-sub">{c.detail}</p>
          </li>
        ))}
      </ol>
      {tip && <p className="mt-5 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-dark">TIP · {tip}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <a className="btn-ghost text-sm" href={mapUrl(`${place} 맛집`)} target="_blank" rel="noopener noreferrer">
          주변 맛집 보기 ↗
        </a>
        <a className="btn-ghost text-sm" href={mapUrl(`${place} 카페`)} target="_blank" rel="noopener noreferrer">
          주변 카페 보기 ↗
        </a>
      </div>
      <p className="mt-2 text-xs text-sub">네이버 지도에서 ‘{place}’ 주변 실제 가게와 리뷰를 볼 수 있어요.</p>
      {area && (
        <div className="mt-3 rounded-xl bg-paper px-4 py-3">
          <p className="text-sm font-semibold">가게가 몇 개 안 나온다면? ‘{area}’ 동네로 넓혀 찾기</p>
          <div className="mt-2 flex gap-2">
            <a className="chip" href={mapUrl(`${area} 맛집`)} target="_blank" rel="noopener noreferrer">
              {area} 맛집 ↗
            </a>
            <a className="chip" href={mapUrl(`${area} 카페`)} target="_blank" rel="noopener noreferrer">
              {area} 카페 ↗
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
