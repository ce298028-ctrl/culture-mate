"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { dday, useUser } from "@/lib/hooks";
import { LoginNeeded, PageHeader, Poster, Spinner } from "@/components/ui";

type Schedule = { id: number; perf_id: string; title: string; poster: string | null; venue: string | null; watch_date: string };
type Alert = { id: number; perf_id: string; title: string; poster: string | null; open_at: string };

export default function SchedulePage() {
  const user = useUser();
  const [tab, setTab] = useState<"schedule" | "alert">("schedule");
  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    const sb = supabase();
    if (!sb || !user) return;
    sb.from("schedules").select("*").order("watch_date").then(({ data }) => setSchedules((data as Schedule[]) ?? []));
    sb.from("alerts").select("*").order("open_at").then(({ data }) => setAlerts((data as Alert[]) ?? []));
  }, [user]);

  const remove = async (table: "schedules" | "alerts", id: number) => {
    await supabase()!.from(table).delete().eq("id", id);
    if (table === "schedules") setSchedules((s) => s?.filter((x) => x.id !== id) ?? null);
    else setAlerts((a) => a?.filter((x) => x.id !== id) ?? null);
  };

  const days = useMemo(() => {
    const first = month.getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  }, [month]);

  const marked = new Set(
    (schedules ?? [])
      .filter((s) => {
        const d = new Date(s.watch_date);
        return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth();
      })
      .map((s) => new Date(s.watch_date).getDate()),
  );

  if (user === undefined) return <Spinner />;

  return (
    <div>
      <PageHeader title="일정" sub="관람 일정과 티켓 오픈 알림을 한곳에서" />
      {!user ? (
        <LoginNeeded what="일정을 관리" />
      ) : (
        <>
          <div className="mx-5 mb-4 grid grid-cols-2 rounded-xl bg-white p-1 text-sm font-semibold" role="tablist">
            <button role="tab" aria-selected={tab === "schedule"} className={`rounded-lg py-2.5 ${tab === "schedule" ? "bg-brand text-white" : "text-sub"}`} onClick={() => setTab("schedule")}>
              관람 캘린더
            </button>
            <button role="tab" aria-selected={tab === "alert"} className={`rounded-lg py-2.5 ${tab === "alert" ? "bg-brand text-white" : "text-sub"}`} onClick={() => setTab("alert")}>
              티켓 오픈 알림
            </button>
          </div>

          {tab === "schedule" && (
            <div className="px-4">
              <div className="card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <button className="h-9 w-9 rounded-full text-sub" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="이전 달">‹</button>
                  <p className="font-bold">{month.getFullYear()}년 {month.getMonth() + 1}월</p>
                  <button className="h-9 w-9 rounded-full text-sub" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="다음 달">›</button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-xs">
                  {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
                    <span key={d} className="py-1 font-semibold text-sub">{d}</span>
                  ))}
                  {days.map((d, i) => (
                    <span
                      key={i}
                      className={`flex h-9 items-center justify-center rounded-lg text-sm ${d && marked.has(d) ? "bg-brand font-bold text-white" : ""}`}
                    >
                      {d ?? ""}
                    </span>
                  ))}
                </div>
              </div>

              <h2 className="section-title mb-3 mt-6 px-1">다가오는 관람</h2>
              {schedules === null ? (
                <Spinner />
              ) : schedules.length === 0 ? (
                <Empty text="아직 관람 일정이 없어요. 공연 상세에서 '일정 추가'를 눌러 보세요." />
              ) : (
                <ul className="space-y-3">
                  {schedules.map((s) => (
                    <li key={s.id} className="card flex items-center gap-3 p-3">
                      <Poster src={s.poster ?? ""} title={s.title} className="h-16 w-12 shrink-0 rounded-md" />
                      <Link href={`/performance/${s.perf_id}`} className="min-w-0 flex-1">
                        <p className="truncate font-bold">{s.title}</p>
                        <p className="text-xs text-sub">{s.watch_date.replace(/-/g, ".")} · {s.venue}</p>
                      </Link>
                      <span className="shrink-0 text-sm font-black text-brand">{dday(s.watch_date)}</span>
                      <button className="shrink-0 text-xs text-sub underline" onClick={() => remove("schedules", s.id)}>삭제</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "alert" && (
            <div className="px-4">
              {alerts === null ? (
                <Spinner />
              ) : alerts.length === 0 ? (
                <Empty text="등록한 티켓 오픈 알림이 없어요. 공연 상세에서 '오픈 알림'을 눌러 보세요." />
              ) : (
                <ul className="space-y-3">
                  {alerts.map((a) => {
                    const d = new Date(a.open_at);
                    const label = dday(d);
                    return (
                      <li key={a.id} className={`card flex items-center gap-3 p-3 ${label === "D-DAY" ? "border-brand" : ""}`}>
                        <Poster src={a.poster ?? ""} title={a.title} className="h-16 w-12 shrink-0 rounded-md" />
                        <Link href={`/performance/${a.perf_id}`} className="min-w-0 flex-1">
                          <p className="truncate font-bold">{a.title}</p>
                          <p className="text-xs text-sub">
                            {d.toLocaleString("ko-KR", { month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" })} 오픈
                          </p>
                        </Link>
                        <span className={`shrink-0 text-sm font-black ${label === "D-DAY" ? "text-warm" : "text-brand"}`}>
                          {label === "D-DAY" ? "오늘 오픈" : label}
                        </span>
                        <button className="shrink-0 text-xs text-sub underline" onClick={() => remove("alerts", a.id)}>삭제</button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="card p-5 text-sm text-sub">{text}</p>;
}
