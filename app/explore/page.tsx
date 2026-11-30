"use client";
import { useCallback, useEffect, useState } from "react";
import { GENRES, REGIONS } from "@/lib/constants";
import { loadPrefs } from "@/lib/hooks";
import type { Performance } from "@/lib/types";
import { PageHeader, PerformanceRow, SampleNotice, Spinner } from "@/components/ui";

export default function Explore() {
  const [keyword, setKeyword] = useState("");
  const [genre, setGenre] = useState("");
  const [region, setRegion] = useState("");
  const [state, setState] = useState("02");
  const [items, setItems] = useState<Performance[]>([]);
  const [sample, setSample] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const search = useCallback(async (q: { keyword: string; genre: string; region: string; state: string }) => {
    setLoading(true);
    setError("");
    const qs = new URLSearchParams({ when: "month", rows: "40" });
    if (q.keyword) qs.set("keyword", q.keyword);
    if (q.genre) qs.set("genre", q.genre);
    if (q.region) qs.set("region", q.region);
    if (q.state) qs.set("state", q.state);
    try {
      const res = await fetch(`/api/performances?${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setItems(data.items);
      setSample(data.sample);
    } catch (e) {
      setError(e instanceof Error ? e.message : "불러오지 못했어요");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const r = loadPrefs().region;
    setRegion(r);
    search({ keyword: "", genre: "", region: r, state: "02" });
  }, [search]);

  const update = (patch: Partial<{ genre: string; region: string; state: string }>) => {
    const next = { keyword, genre, region, state, ...patch };
    if (patch.genre !== undefined) setGenre(patch.genre);
    if (patch.region !== undefined) setRegion(patch.region);
    if (patch.state !== undefined) setState(patch.state);
    search(next);
  };

  return (
    <div>
      <PageHeader title="탐색" sub="공연예술통합전산망(KOPIS) 공연 정보" />
      <form
        className="flex gap-2 px-5"
        onSubmit={(e) => {
          e.preventDefault();
          search({ keyword, genre, region, state });
        }}
      >
        <label htmlFor="kw" className="sr-only">공연 이름 검색</label>
        <input id="kw" className="input" placeholder="공연 이름으로 검색" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        <button className="btn-primary shrink-0">검색</button>
      </form>

      <div className="mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
        <button className={`chip shrink-0 ${state === "02" ? "chip-on" : ""}`} onClick={() => update({ state: "02" })}>공연 중</button>
        <button className={`chip shrink-0 ${state === "01" ? "chip-on" : ""}`} onClick={() => update({ state: "01" })}>공연 예정</button>
        <label htmlFor="region" className="sr-only">지역</label>
        <select id="region" className="chip shrink-0" value={region} onChange={(e) => update({ region: e.target.value })}>
          <option value="">전국</option>
          {REGIONS.map((r) => (
            <option key={r.code} value={r.code}>{r.name}</option>
          ))}
        </select>
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto px-5 pb-1">
        <button className={`chip shrink-0 ${genre === "" ? "chip-on" : ""}`} onClick={() => update({ genre: "" })}>전체</button>
        {GENRES.map((g) => (
          <button key={g.code} className={`chip shrink-0 ${genre === g.code ? "chip-on" : ""}`} onClick={() => update({ genre: g.code })}>
            {g.name}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {sample && <SampleNotice />}
        {loading ? (
          <Spinner />
        ) : error ? (
          <p className="px-5 text-sm text-red-700">{error}</p>
        ) : items.length === 0 ? (
          <p className="px-5 text-sm text-sub">조건에 맞는 공연이 없어요.</p>
        ) : (
          <div className="space-y-3 px-4">
            {items.map((p) => (
              <PerformanceRow key={p.id} p={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
