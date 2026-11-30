"use client";
import Link from "next/link";
import type { Performance } from "@/lib/types";

export function Poster({ src, title, className = "" }: { src?: string; title: string; className?: string }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-brand-soft p-2 text-center text-xs font-bold text-brand ${className}`}>
        {title.replace("[샘플] ", "").slice(0, 12)}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`${title} 포스터`} className={`object-cover ${className}`} loading="lazy" />;
}

export function PerformanceRow({ p, right }: { p: Performance; right?: React.ReactNode }) {
  return (
    <Link href={`/performance/${p.id}`} className="card flex gap-3 p-3 active:bg-paper">
      <Poster src={p.poster} title={p.title} className="h-24 w-[72px] shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-semibold text-brand">{p.genre}</p>
        <p className="line-clamp-2 font-bold leading-snug">{p.title}</p>
        <p className="mt-1 truncate text-sm text-sub">{p.venue}</p>
        <p className="text-xs text-sub">
          {p.start} ~ {p.end}
        </p>
      </div>
      {right}
    </Link>
  );
}

export function PageHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="px-5 pb-4 pt-8">
      <h1 className="text-2xl font-black tracking-tight">{title}</h1>
      {sub && <p className="mt-1 text-sm text-sub">{sub}</p>}
    </header>
  );
}

export function LoginNeeded({ what }: { what: string }) {
  return (
    <div className="card mx-5 p-6 text-center">
      <p className="mb-4 text-sub">{what}하려면 로그인이 필요해요.</p>
      <Link href="/login" className="btn-primary">
        로그인하기
      </Link>
    </div>
  );
}

export function SampleNotice() {
  return (
    <p className="mx-5 mb-3 rounded-xl bg-[#fff4e5] px-3 py-2 text-xs text-[#8a4b00]">
      지금은 [샘플] 공연을 보여 주고 있어요. KOPIS API 키를 넣으면 실제 공연 정보로 바뀝니다.
    </p>
  );
}

export function Spinner({ label = "불러오는 중…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-sub" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      {label}
    </div>
  );
}
