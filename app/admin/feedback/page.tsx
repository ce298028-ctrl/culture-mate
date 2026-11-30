"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/hooks";
import { FEATURES } from "@/lib/constants";
import { Spinner } from "@/components/ui";

type Feedback = {
  id: number;
  created_at: string;
  page: string;
  rating: number;
  liked_features: string[];
  comment: string;
  name: string | null;
  quote_ok: boolean;
};

export default function AdminFeedback() {
  const user = useUser();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [rows, setRows] = useState<Feedback[]>([]);

  useEffect(() => {
    const sb = supabase();
    if (!sb || user === undefined) return;
    if (!user) return setAdmin(false);
    sb.rpc("is_admin").then(({ data }) => {
      setAdmin(!!data);
      if (data) sb.from("feedback").select("*").order("created_at", { ascending: false }).then(({ data: d }) => setRows((d as Feedback[]) ?? []));
    });
  }, [user]);

  const stats = useMemo(() => {
    const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
    const counts = FEATURES.map((f) => ({ f, n: rows.filter((r) => r.liked_features?.includes(f)).length })).sort((a, b) => b.n - a.n);
    return { avg, counts };
  }, [rows]);

  const csv = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["작성일", "화면", "별점", "마음에 든 기능", "의견", "이름", "인용 동의"];
    const body = rows.map((r) =>
      [new Date(r.created_at).toLocaleString("ko-KR"), r.page, r.rating, (r.liked_features ?? []).join(" / "), r.comment, r.name, r.quote_ok ? "예" : "아니오"]
        .map(esc)
        .join(","),
    );
    const blob = new Blob(["﻿" + [head.map(esc).join(","), ...body].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "feedback.csv";
    a.click();
  };

  if (admin === null) return <Spinner />;
  if (!admin)
    return (
      <div className="p-6">
        <p className="text-sub">관리자만 볼 수 있는 페이지예요.</p>
        <Link href="/my" className="btn-ghost mt-4">마이로 돌아가기</Link>
      </div>
    );

  return (
    <div className="px-4 pb-10 pt-8">
      <Link href="/my" className="text-sm text-sub">← 마이</Link>
      <h1 className="mt-4 text-2xl font-black">사용자 피드백</h1>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-sm text-sub">응답 수</p>
          <p className="text-3xl font-black">{rows.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-sub">평균 만족도</p>
          <p className="text-3xl font-black">{stats.avg.toFixed(1)}<span className="text-base text-sub"> / 5</span></p>
        </div>
      </div>

      <div className="card mt-3 p-4">
        <p className="mb-3 text-sm font-semibold">마음에 든 기능</p>
        <ul className="space-y-2 text-sm">
          {stats.counts.map(({ f, n }) => (
            <li key={f} className="flex items-center gap-3">
              <span className="w-28 shrink-0">{f}</span>
              <span className="h-2 rounded-full bg-brand" style={{ width: `${rows.length ? (n / rows.length) * 100 : 0}%`, minWidth: n ? 8 : 0 }} />
              <span className="text-sub">{n}명</span>
            </li>
          ))}
        </ul>
      </div>

      <button className="btn-primary mt-4 w-full" onClick={csv} disabled={!rows.length}>CSV로 내려받기</button>

      <ul className="mt-6 space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="card p-4">
            <div className="flex items-center justify-between text-xs text-sub">
              <span>{new Date(r.created_at).toLocaleString("ko-KR")} · {r.page}</span>
              <span className="font-bold text-brand">{r.rating}점</span>
            </div>
            <p className="mt-2 whitespace-pre-line">{r.comment}</p>
            {r.liked_features?.length > 0 && <p className="mt-2 text-xs text-sub">좋았던 기능: {r.liked_features.join(", ")}</p>}
            <p className="mt-1 text-xs text-sub">{r.name || "익명"} · 인용 {r.quote_ok ? "동의" : "미동의"}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
