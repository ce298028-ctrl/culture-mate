"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BUDGETS, COMPANIONS, MOODS, REGIONS, WHENS } from "@/lib/constants";
import { loadPrefs, nicknameOf, useUser, type Prefs } from "@/lib/hooks";
import { supabase } from "@/lib/supabase";
import type { Performance, Recommendation } from "@/lib/types";
import { Poster, SampleNotice, Spinner } from "@/components/ui";

const LAST_KEY = "cm_last_recommendation";

const LOADING_STEPS = [
  "이번 주 공연 목록을 모으는 중이에요",
  "가격과 공연 시간을 확인하는 중이에요",
  "AI가 기분에 맞는 공연을 고르는 중이에요",
  "하루 코스를 짜는 중이에요. 거의 다 됐어요!",
];

type Deal = { id: number; perf_id: string | null; title: string; poster: string | null; venue: string | null; discount: string; link: string | null };

export default function Home() {
  const router = useRouter();
  const user = useUser();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [mood, setMood] = useState(MOODS[0]);
  const [budget, setBudget] = useState(30000);
  const [companion, setCompanion] = useState("친구");
  const [when, setWhen] = useState<string>("weekend");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [upcoming, setUpcoming] = useState<Performance[]>([]);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!loading) return setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)), 2500);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => {
    const p = loadPrefs();
    if (!p.done) {
      router.replace("/onboarding");
      return;
    }
    setPrefs(p);
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_KEY) || "null");
      if (saved?.rec) {
        setRec(saved.rec);
        setMood(saved.mood);
        setBudget(saved.budget);
        setCompanion(saved.companion);
        setWhen(saved.when);
      }
    } catch {
      /* 복원 실패는 무시 */
    }
    fetch(`/api/performances?when=month&state=01&region=${p.region}&rows=10`)
      .then((r) => r.json())
      .then((d) => setUpcoming(d.items ?? []))
      .catch(() => {});
    supabase()
      ?.from("deals")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setDeals((data as Deal[]) ?? []));
  }, [router]);

  const recommend = async () => {
    if (!prefs) return;
    setLoading(true);
    setError("");
    setRec(null);
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood, budget, companion, when, region: prefs.region, genres: prefs.genres }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "추천에 실패했어요");
      setRec(data);
      try {
        sessionStorage.setItem(LAST_KEY, JSON.stringify({ rec: data, mood, budget, companion, when }));
      } catch {
        /* 저장 실패는 무시 */
      }
      setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : "추천에 실패했어요");
    } finally {
      setLoading(false);
    }
  };

  if (!prefs) return <Spinner />;
  const regionName = REGIONS.find((r) => r.code === prefs.region)?.name ?? "";

  return (
    <div>
      <header className="bg-brand px-5 pb-8 pt-10 text-white">
        <p className="text-sm text-white/80">{user ? `${nicknameOf(user)}님,` : "안녕하세요!"}</p>
        <h1 className="mt-1 text-[26px] font-black leading-tight">
          {regionName}에서
          <br />
          오늘 뭐 볼까요?
        </h1>
      </header>

      <section className="-mt-4 px-4">
        <div className="card space-y-5 p-5 shadow-sm">
          <ChipGroup label="지금 기분" options={MOODS} value={mood} onChange={setMood} />
          <ChipGroup
            label="예산 (1인)"
            options={BUDGETS.map((b) => b.label)}
            value={BUDGETS.find((b) => b.value === budget)?.label ?? ""}
            onChange={(l) => setBudget(BUDGETS.find((b) => b.label === l)!.value)}
          />
          <ChipGroup label="누구랑" options={COMPANIONS} value={companion} onChange={setCompanion} />
          <ChipGroup
            label="언제"
            options={WHENS.map((w) => w.label)}
            value={WHENS.find((w) => w.value === when)?.label ?? ""}
            onChange={(l) => setWhen(WHENS.find((w) => w.label === l)!.value)}
          />
          <button className="btn-primary w-full text-base" onClick={recommend} disabled={loading}>
            {loading ? "AI가 고르는 중…" : "AI 추천 받기"}
          </button>
          {error && <p className="text-sm text-red-700">{error}</p>}
        </div>
      </section>

      {loading && <Spinner label={LOADING_STEPS[step]} />}

      {rec && (
        <section id="result" className="mt-8 space-y-4 px-4">
          {rec.sample && <SampleNotice />}
          <h2 className="section-title px-1">추천 공연 3</h2>
          {rec.picks.map(({ performance: p, reason }, i) => (
            <Link key={p.id} href={`/performance/${p.id}`} className="card flex gap-4 p-4">
              <Poster src={p.poster} title={p.title} className="h-32 w-24 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-brand">
                  PICK {i + 1} · {p.genre}
                </p>
                <p className="mt-1 line-clamp-2 font-bold leading-snug">{p.title}</p>
                <p className="mt-1 text-sm text-ink">{reason}</p>
                <p className="mt-2 truncate text-xs text-sub">{p.venue}</p>
                {p.price && <p className="truncate text-xs text-sub">{p.price}</p>}
              </div>
            </Link>
          ))}

          <div className="card p-5">
            <h2 className="section-title mb-4">하루 코스</h2>
            <ol className="relative space-y-4 border-l-2 border-brand-soft pl-5">
              {rec.course.map((c, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand" aria-hidden="true" />
                  <p className="text-xs font-bold text-brand">{c.time}</p>
                  <p className="font-bold">{c.title}</p>
                  <p className="text-sm text-sub">{c.detail}</p>
                </li>
              ))}
            </ol>
            <p className="mt-5 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-dark">TIP · {rec.tip}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a
                className="btn-ghost text-sm"
                href={`https://map.naver.com/p/search/${encodeURIComponent(`${rec.picks[0].performance.venue.split(" (")[0]} 맛집`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                주변 맛집 보기 ↗
              </a>
              <a
                className="btn-ghost text-sm"
                href={`https://map.naver.com/p/search/${encodeURIComponent(`${rec.picks[0].performance.venue.split(" (")[0]} 카페`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                주변 카페 보기 ↗
              </a>
            </div>
            <p className="mt-2 text-xs text-sub">네이버 지도에서 실제 가게와 리뷰를 확인할 수 있어요.</p>
          </div>
          <button className="btn-ghost w-full" onClick={recommend}>
            다른 추천 받기
          </button>
          {!rec.ai && <p className="text-center text-xs text-sub">AI 연결 전이라 기본 추천을 보여 드렸어요.</p>}
        </section>
      )}

      <section className="mt-10 px-4">
        <div className="mb-3 flex items-end justify-between px-1">
          <h2 className="section-title">이달의 공연 · 제휴 할인</h2>
        </div>
        {deals.length === 0 ? (
          <p className="card p-5 text-sm text-sub">이달의 할인 공연을 준비 중이에요.</p>
        ) : (
          <div className="space-y-3">
            {deals.map((d) => (
              <a
                key={d.id}
                href={d.perf_id ? `/performance/${d.perf_id}` : d.link ?? "#"}
                className="card flex items-center gap-3 p-3"
              >
                <Poster src={d.poster ?? ""} title={d.title} className="h-16 w-12 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{d.title}</p>
                  <p className="truncate text-xs text-sub">{d.venue}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#fff0e8] px-3 py-1 text-xs font-bold text-warm">{d.discount}</span>
              </a>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="section-title mb-3 px-5">곧 개막하는 공연</h2>
        <div className="flex gap-3 overflow-x-auto px-5 pb-2">
          {upcoming.length === 0 && <p className="text-sm text-sub">불러오는 중이거나 예정된 공연이 없어요.</p>}
          {upcoming.map((p) => (
            <Link key={p.id} href={`/performance/${p.id}`} className="w-28 shrink-0">
              <Poster src={p.poster} title={p.title} className="h-40 w-28 rounded-xl" />
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{p.title}</p>
              <p className="text-xs text-sub">{p.start} 개막</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" onClick={() => onChange(o)} className={`chip ${value === o ? "chip-on" : ""}`} aria-pressed={value === o}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
