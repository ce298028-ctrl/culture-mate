"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/hooks";
import type { Guide, PerformanceDetail } from "@/lib/types";
import { Poster, SampleNotice, Spinner } from "@/components/ui";
import CourseCard from "@/components/CourseCard";

export default function PerformancePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useUser();
  const [p, setP] = useState<PerformanceDetail | null>(null);
  const [sample, setSample] = useState(false);
  const [error, setError] = useState("");
  const [faved, setFaved] = useState(false);
  const [sheet, setSheet] = useState<"" | "schedule" | "alert">("");
  const [date, setDate] = useState("");
  const [toast, setToast] = useState("");
  const [guide, setGuide] = useState<Guide | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [plan, setPlan] = useState<{ dateTip: string; course: { time: string; title: string; detail: string }[]; tip: string } | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState("");

  useEffect(() => {
    fetch(`/api/performances/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setP(d.item);
        setSample(d.sample);
      })
      .catch((e) => setError(e.message || "불러오지 못했어요"));
  }, [id]);

  useEffect(() => {
    const sb = supabase();
    if (!sb || !user) return;
    sb.from("favorites")
      .select("id")
      .eq("perf_id", id)
      .maybeSingle()
      .then(({ data }) => setFaved(!!data));
  }, [id, user]);

  const say = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  const needLogin = () => {
    if (user) return false;
    router.push("/login");
    return true;
  };

  const base = () => ({ perf_id: p!.id, title: p!.title, poster: p!.poster, venue: p!.venue });

  const toggleFav = async () => {
    if (needLogin() || !p) return;
    const sb = supabase()!;
    if (faved) {
      await sb.from("favorites").delete().eq("perf_id", p.id);
      setFaved(false);
      say("찜을 취소했어요");
    } else {
      const { error } = await sb.from("favorites").insert({ ...base(), period: `${p.start} ~ ${p.end}` });
      if (!error) {
        setFaved(true);
        say("찜 목록에 담았어요");
      } else say("저장하지 못했어요");
    }
  };

  const saveSheet = async () => {
    if (!p || !date) return;
    const sb = supabase()!;
    const { error } =
      sheet === "schedule"
        ? await sb.from("schedules").insert({ ...base(), watch_date: date })
        : await sb.from("alerts").insert({ ...base(), open_at: new Date(date).toISOString() });
    setSheet("");
    setDate("");
    say(error ? "저장하지 못했어요" : sheet === "schedule" ? "관람 일정에 추가했어요" : "티켓 오픈 알림을 등록했어요");
  };

  const loadGuide = async () => {
    setGuideLoading(true);
    const res = await fetch("/api/guide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (res.ok) setGuide(await res.json());
    setGuideLoading(false);
  };

  const loadPlan = async () => {
    setPlanLoading(true);
    setPlanError("");
    try {
      const res = await fetch("/api/course", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setPlan(d);
    } catch (e) {
      setPlanError(e instanceof Error && e.message ? e.message : "코스를 만들지 못했어요");
    }
    setPlanLoading(false);
  };

  if (error) return <p className="p-6 text-sm text-red-700">{error}</p>;
  if (!p) return <Spinner />;

  return (
    <div>
      <div className="relative bg-ink px-5 pb-6 pt-6 text-white">
        <button onClick={() => router.back()} className="mb-4 text-sm text-white/80">← 뒤로</button>
        <div className="flex gap-4">
          <Poster src={p.poster} title={p.title} className="h-44 w-32 shrink-0 rounded-xl" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#B7A8FF]">{p.genre} · {p.state}</p>
            <h1 className="mt-1 text-xl font-black leading-snug">{p.title}</h1>
            <p className="mt-2 text-sm text-white/80">{p.venue}</p>
            <p className="text-sm text-white/80">{p.start} ~ {p.end}</p>
          </div>
        </div>
      </div>

      {sample && <div className="mt-3"><SampleNotice /></div>}

      <div className="grid grid-cols-3 gap-2 px-4 py-4">
        <button className={faved ? "btn-primary" : "btn-ghost"} onClick={toggleFav} aria-pressed={faved}>
          {faved ? "찜함" : "찜하기"}
        </button>
        <button className="btn-ghost" onClick={() => !needLogin() && setSheet("alert")}>오픈 알림</button>
        <button className="btn-ghost" onClick={() => !needLogin() && setSheet("schedule")}>일정 추가</button>
      </div>

      <section className="card mx-4 divide-y divide-line">
        <Info k="가격" v={p.price} />
        <Info k="공연 시간" v={p.schedule} />
        <Info k="러닝타임" v={p.runtime} />
        <Info k="관람 연령" v={p.age} />
        <Info k="출연" v={p.cast} />
      </section>

      <section className="card mx-4 mt-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="section-title">첫 관람 가이드</h2>
          {!guide && (
            <button className="btn-primary min-h-9 px-3 text-sm" onClick={loadGuide} disabled={guideLoading}>
              {guideLoading ? "만드는 중…" : "AI 가이드 보기"}
            </button>
          )}
        </div>
        {!guide && <p className="mt-2 text-sm text-sub">좌석 고르는 법, 관람 매너, 준비물을 알려 드려요.</p>}
        {guide && (
          <div className="mt-4 space-y-4 text-sm">
            <GuideList title="좌석 팁" items={guide.seat} />
            <GuideList title="관람 매너" items={guide.manners} />
            <GuideList title="준비물" items={guide.items} />
            <p className="rounded-xl bg-brand-soft px-4 py-3 text-brand-dark">{guide.tip}</p>
            <p className="text-xs text-sub">{guide.ai ? "AI가 만든 일반 안내예요. 공연장 공지를 꼭 함께 확인하세요." : "기본 안내예요."}</p>
          </div>
        )}
      </section>

      <section className="mx-4 mt-4">
        {plan ? (
          <CourseCard title="AI 하루 코스" course={plan.course} venue={p.venue} facilityId={p.facilityId} tip={plan.tip} dateTip={plan.dateTip} />
        ) : (
          <div className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="section-title">AI 하루 코스</h2>
              <button className="btn-primary min-h-9 shrink-0 px-3 text-sm" onClick={loadPlan} disabled={planLoading}>
                {planLoading ? "짜는 중…" : "코스 짜기"}
              </button>
            </div>
            <p className="mt-2 text-sm text-sub">
              {p.state === "공연예정" ? "개막 전 공연도 언제 가면 좋을지, 그날 코스까지 짜 드려요." : "이 공연을 보러 가는 날의 하루 코스를 짜 드려요."}
            </p>
            {planError && <p className="mt-2 text-sm text-red-700">{planError}</p>}
          </div>
        )}
      </section>

      {p.links.length > 0 && (
        <section className="mx-4 mt-4">
          <h2 className="section-title mb-3 px-1">예매하기</h2>
          <div className="flex flex-wrap gap-2">
            {p.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                {l.name || "예매처"} ↗
              </a>
            ))}
          </div>
        </section>
      )}

      {(p.story || p.images.length > 0) && (
        <section className="mx-4 mt-6">
          <h2 className="section-title mb-3 px-1">공연 소개</h2>
          {p.story && <p className="card whitespace-pre-line p-4 text-sm leading-relaxed text-sub">{p.story}</p>}
          {p.images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={`${p.title} 소개 이미지`} className="mt-3 w-full rounded-xl" loading="lazy" />
          ))}
        </section>
      )}

      <p className="mx-5 mt-6 text-xs text-sub">공연 정보 출처: 공연예술통합전산망(KOPIS)</p>
      <Link href="/record" className="btn-ghost mx-4 mt-4 flex">관람했다면? 후기 카드 만들기</Link>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" role="dialog" aria-modal="true">
          <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-6">
            <h2 className="text-lg font-bold">{sheet === "schedule" ? "언제 보러 가요?" : "티켓 오픈은 언제예요?"}</h2>
            <p className="mt-1 text-sm text-sub">
              {sheet === "schedule" ? "관람 캘린더에 추가돼요." : "예매처 공지에서 오픈 일시를 확인해 넣어 주세요. 일정 탭에서 D-day로 알려 드려요."}
            </p>
            <label className="sr-only" htmlFor="when">날짜</label>
            <input id="when" className="input mt-4" type={sheet === "schedule" ? "date" : "datetime-local"} value={date} onChange={(e) => setDate(e.target.value)} />
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => setSheet("")}>취소</button>
              <button className="btn-primary" onClick={saveSheet} disabled={!date}>저장</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm text-white" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  if (!v) return null;
  return (
    <div className="flex gap-4 px-4 py-3 text-sm">
      <span className="w-16 shrink-0 font-semibold">{k}</span>
      <span className="text-sub">{v}</span>
    </div>
  );
}

function GuideList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="mb-1 font-bold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sub">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
