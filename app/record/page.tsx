"use client";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { supabase, TICKET_BUCKET } from "@/lib/supabase";
import { useUser } from "@/lib/hooks";
import { CARD_COLORS } from "@/lib/constants";
import type { ReviewCardDraft } from "@/lib/types";
import ReviewCard from "@/components/ReviewCard";
import { LoginNeeded, PageHeader, Spinner } from "@/components/ui";

type Review = {
  id: number;
  title: string;
  watched_on: string | null;
  venue: string | null;
  card_text: string;
  hashtags: string[];
  color: string;
  image_path: string | null;
  created_at: string;
};

export default function RecordPage() {
  const user = useUser();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [oneLine, setOneLine] = useState("");
  const [draft, setDraft] = useState<ReviewCardDraft | null>(null);
  const [busy, setBusy] = useState<"" | "ai" | "save" | "png">("");
  const [msg, setMsg] = useState("");
  const [list, setList] = useState<Review[] | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const loadList = () => {
    supabase()
      ?.from("reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => setList((data as Review[]) ?? []));
  };

  useEffect(() => {
    if (user) loadList();
  }, [user]);

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const make = async () => {
    setBusy("ai");
    setMsg("");
    const fd = new FormData();
    if (file) fd.append("image", file);
    fd.append("title", title);
    fd.append("oneLine", oneLine);
    const res = await fetch("/api/review-card", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "카드를 만들지 못했어요");
    else setDraft(data);
    setBusy("");
  };

  const save = async () => {
    if (!draft || !user) return;
    const sb = supabase()!;
    setBusy("save");
    let image_path: string | null = null;
    if (file) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const up = await sb.storage.from(TICKET_BUCKET).upload(path, file, { contentType: file.type });
      if (!up.error) image_path = path;
    }
    const { error } = await sb.from("reviews").insert({
      title: draft.title,
      watched_on: draft.watchedOn || null,
      venue: draft.venue || null,
      one_line: oneLine,
      card_text: draft.cardText,
      hashtags: draft.hashtags,
      color: draft.color,
      image_path,
    });
    setBusy("");
    if (error) setMsg("저장하지 못했어요");
    else {
      setMsg("내 후기 카드에 저장했어요");
      setDraft(null);
      setFile(null);
      setTitle("");
      setOneLine("");
      loadList();
    }
  };

  const download = async () => {
    if (!cardRef.current) return;
    setBusy("png");
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const blob = await (await fetch(dataUrl)).blob();
      const f = new File([blob], "review-card.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: draft?.title });
      } else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = "review-card.png";
        a.click();
      }
    } catch {
      setMsg("이미지를 만들지 못했어요. 화면을 캡처해 주세요.");
    }
    setBusy("");
  };

  const publicUrl = (path: string | null) =>
    path ? supabase()?.storage.from(TICKET_BUCKET).getPublicUrl(path).data.publicUrl : undefined;

  if (user === undefined) return <Spinner />;

  return (
    <div>
      <PageHeader title="기록" sub="티켓 사진과 한 줄 감상이면 후기 카드 완성" />
      {!user ? (
        <LoginNeeded what="후기 카드를 저장" />
      ) : (
        <div className="space-y-6 px-4">
          {!draft ? (
            <section className="card space-y-4 p-5">
              <div>
                <span className="label">티켓 사진 (선택)</span>
                <label className="flex min-h-28 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper text-sm text-sub">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="올린 티켓 사진" className="max-h-48 rounded-lg" />
                  ) : (
                    "눌러서 티켓 사진 올리기"
                  )}
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                </label>
                <p className="mt-1 text-xs text-sub">AI가 사진에서 공연명·날짜·장소를 읽어요.</p>
              </div>
              <div>
                <label className="label" htmlFor="t">공연명 (사진이 없으면 적어 주세요)</label>
                <input id="t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="o">한 줄 감상 *</label>
                <input id="o" className="input" value={oneLine} onChange={(e) => setOneLine(e.target.value)} maxLength={100} placeholder="예) 2막 넘버 듣고 소름 돋음" />
              </div>
              <button className="btn-primary w-full" disabled={!oneLine.trim() || busy === "ai"} onClick={make}>
                {busy === "ai" ? "AI가 카드 만드는 중…" : "AI 후기 카드 만들기"}
              </button>
            </section>
          ) : (
            <section className="space-y-4">
              <ReviewCard ref={cardRef} {...draft} photo={preview || undefined} />
              <div>
                <label className="label" htmlFor="ct">문구 고치기</label>
                <input id="ct" className="input" value={draft.cardText} onChange={(e) => setDraft({ ...draft, cardText: e.target.value })} />
              </div>
              <div className="flex gap-2" role="group" aria-label="카드 색">
                {CARD_COLORS.map((c) => (
                  <button
                    key={c}
                    className={`h-9 w-9 rounded-full ${draft.color === c ? "ring-2 ring-ink ring-offset-2" : ""}`}
                    style={{ background: c }}
                    onClick={() => setDraft({ ...draft, color: c })}
                    aria-label={`색 ${c}`}
                    aria-pressed={draft.color === c}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-ghost" onClick={download} disabled={busy === "png"}>
                  {busy === "png" ? "만드는 중…" : "이미지 저장·공유"}
                </button>
                <button className="btn-primary" onClick={save} disabled={busy === "save"}>
                  {busy === "save" ? "저장 중…" : "내 기록에 저장"}
                </button>
              </div>
              <button className="w-full text-sm text-sub underline" onClick={() => setDraft(null)}>다시 만들기</button>
              {!draft.ai && <p className="text-center text-xs text-sub">AI 연결 전이라 입력한 문구로 카드를 만들었어요.</p>}
            </section>
          )}
          {msg && <p className="text-center text-sm text-brand">{msg}</p>}

          <section>
            <h2 className="section-title mb-3 px-1">내 후기 카드</h2>
            {list === null ? (
              <Spinner />
            ) : list.length === 0 ? (
              <p className="card p-5 text-sm text-sub">아직 저장한 카드가 없어요.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {list.map((r) => (
                  <ReviewCard
                    key={r.id}
                    small
                    title={r.title}
                    watchedOn={r.watched_on ?? ""}
                    venue={r.venue ?? ""}
                    cardText={r.card_text}
                    hashtags={r.hashtags ?? []}
                    color={r.color}
                    photo={publicUrl(r.image_path)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
