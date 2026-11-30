"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { loadPrefs, nicknameOf, useUser } from "@/lib/hooks";
import { GENRES, REGIONS } from "@/lib/constants";
import type { Performance } from "@/lib/types";
import { PageHeader, PerformanceRow, Spinner } from "@/components/ui";

type Fav = { id: number; perf_id: string; title: string; poster: string | null; venue: string | null; period: string | null };

export default function My() {
  const user = useUser();
  const [favs, setFavs] = useState<Fav[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [prefText, setPrefText] = useState("");

  useEffect(() => {
    const p = loadPrefs();
    const g = p.genres.map((c) => GENRES.find((x) => x.code === c)?.name).filter(Boolean).join(", ") || "장르 상관없음";
    setPrefText(`${REGIONS.find((r) => r.code === p.region)?.name ?? ""} · ${g}`);
  }, []);

  useEffect(() => {
    const sb = supabase();
    if (!sb || !user) return;
    sb.from("favorites").select("*").order("created_at", { ascending: false }).then(({ data }) => setFavs((data as Fav[]) ?? []));
    sb.rpc("is_admin").then(({ data }) => setAdmin(!!data));
  }, [user]);

  if (user === undefined) return <Spinner />;

  return (
    <div>
      <PageHeader title="마이" />
      <section className="card mx-4 p-5">
        {user ? (
          <>
            <p className="text-lg font-bold">{nicknameOf(user)}님</p>
            <p className="text-sm text-sub">{user.email}</p>
          </>
        ) : (
          <>
            <p className="font-bold">로그인하고 내 문화생활을 기록해 보세요</p>
            <Link href="/login" className="btn-primary mt-4 w-full">로그인 · 회원가입</Link>
          </>
        )}
      </section>

      <section className="card mx-4 mt-4 divide-y divide-line">
        <Link href="/onboarding" className="flex items-center justify-between px-5 py-4">
          <span>
            <span className="block font-semibold">취향 설정</span>
            <span className="text-sm text-sub">{prefText}</span>
          </span>
          <span className="text-sub" aria-hidden="true">›</span>
        </Link>
        {admin && (
          <Link href="/admin/feedback" className="flex items-center justify-between px-5 py-4">
            <span className="font-semibold">피드백 관리 (관리자)</span>
            <span className="text-sub" aria-hidden="true">›</span>
          </Link>
        )}
        {user && (
          <button className="w-full px-5 py-4 text-left font-semibold text-sub" onClick={() => supabase()?.auth.signOut()}>
            로그아웃
          </button>
        )}
      </section>

      {user && (
        <section className="mt-6 px-4">
          <h2 className="section-title mb-3 px-1">찜한 공연</h2>
          {favs === null ? (
            <Spinner />
          ) : favs.length === 0 ? (
            <p className="card p-5 text-sm text-sub">찜한 공연이 없어요. 마음에 드는 공연을 찜해 보세요.</p>
          ) : (
            <div className="space-y-3">
              {favs.map((f) => {
                const [start = "", end = ""] = (f.period ?? "").split(" ~ ");
                const p: Performance = { id: f.perf_id, title: f.title, poster: f.poster ?? "", venue: f.venue ?? "", start, end, area: "", genre: "찜", state: "" };
                return <PerformanceRow key={f.id} p={p} />;
              })}
            </div>
          )}
        </section>
      )}

      <p className="mt-10 text-center text-xs text-sub">공연 정보 출처: 공연예술통합전산망(KOPIS)</p>
    </div>
  );
}
