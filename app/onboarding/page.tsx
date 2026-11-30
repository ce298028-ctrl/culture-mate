"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GENRES, REGIONS } from "@/lib/constants";
import { loadPrefs, savePrefs } from "@/lib/hooks";

export default function Onboarding() {
  const router = useRouter();
  const [genres, setGenres] = useState<string[]>([]);
  const [region, setRegion] = useState("11");

  useEffect(() => {
    const p = loadPrefs();
    setGenres(p.genres);
    setRegion(p.region);
  }, []);

  const toggle = (code: string) =>
    setGenres((g) => (g.includes(code) ? g.filter((x) => x !== code) : g.length >= 3 ? g : [...g, code]));

  const done = () => {
    savePrefs({ genres, region, done: true });
    router.replace("/");
  };

  return (
    <div className="flex min-h-screen flex-col px-6 pb-10 pt-14">
      <p className="text-sm font-bold text-brand">문화생활 메이트</p>
      <h1 className="mt-2 text-[28px] font-black leading-tight">
        취향을 알려 주면
        <br />
        딱 맞게 추천할게요
      </h1>

      <h2 className="label mt-10">좋아하는 장르 (최대 3개)</h2>
      <div className="flex flex-wrap gap-2">
        {GENRES.map((g) => (
          <button key={g.code} className={`chip ${genres.includes(g.code) ? "chip-on" : ""}`} onClick={() => toggle(g.code)} aria-pressed={genres.includes(g.code)}>
            {g.name}
          </button>
        ))}
      </div>

      <h2 className="label mt-8">주로 다니는 지역</h2>
      <div className="flex flex-wrap gap-2">
        {REGIONS.map((r) => (
          <button key={r.code} className={`chip ${region === r.code ? "chip-on" : ""}`} onClick={() => setRegion(r.code)} aria-pressed={region === r.code}>
            {r.name}
          </button>
        ))}
      </div>

      <div className="flex-1" />
      <button className="btn-primary mt-10 w-full text-base" onClick={done}>
        {genres.length ? "시작하기" : "장르 상관없이 시작하기"}
      </button>
      <p className="mt-3 text-center text-xs text-sub">취향은 마이 탭에서 언제든 바꿀 수 있어요.</p>
    </div>
  );
}
