"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { FEATURES } from "@/lib/constants";

export default function FeedbackButton() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [liked, setLiked] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [quoteOk, setQuoteOk] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");

  if (path.startsWith("/admin")) return null;

  const reset = () => {
    setRating(0);
    setLiked([]);
    setComment("");
    setName("");
    setQuoteOk(false);
    setState("idle");
  };

  const submit = async () => {
    const sb = supabase();
    if (!sb) {
      setState("error");
      return;
    }
    setState("saving");
    const { data } = await sb.auth.getUser();
    const { error } = await sb.from("feedback").insert({
      user_id: data.user?.id ?? null,
      page: path,
      rating,
      liked_features: liked,
      comment: comment.trim(),
      name: name.trim() || null,
      quote_ok: quoteOk,
    });
    setState(error ? "error" : "done");
    if (!error) setTimeout(() => {
      setOpen(false);
      reset();
    }, 1400);
  };

  const toggle = (f: string) => setLiked((l) => (l.includes(f) ? l.filter((x) => x !== f) : [...l, f]));

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 z-30 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
        style={{ right: "max(16px, calc(50vw - 240px + 16px))" }}
      >
        피드백
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" role="dialog" aria-modal="true" aria-labelledby="fb-title">
          <div className="max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-white p-6">
            {state === "done" ? (
              <p className="py-10 text-center text-lg font-bold">소중한 의견 감사합니다!</p>
            ) : (
              <>
                <div className="mb-5 flex items-center justify-between">
                  <h2 id="fb-title" className="text-lg font-bold">앱 써 보니 어때요?</h2>
                  <button onClick={() => setOpen(false)} className="text-sm text-sub" aria-label="닫기">닫기</button>
                </div>

                <span className="label">만족도 *</span>
                <div className="mb-5 flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setRating(n)}
                      className={`h-11 flex-1 rounded-xl border text-base font-bold ${
                        rating >= n ? "border-brand bg-brand text-white" : "border-line text-sub"
                      }`}
                      aria-label={`${n}점`}
                      aria-pressed={rating === n}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <span className="label">마음에 든 기능</span>
                <div className="mb-5 flex flex-wrap gap-2">
                  {FEATURES.map((f) => (
                    <button key={f} onClick={() => toggle(f)} className={`chip ${liked.includes(f) ? "chip-on" : ""}`} aria-pressed={liked.includes(f)}>
                      {f}
                    </button>
                  ))}
                </div>

                <label className="label" htmlFor="fb-comment">불편했던 점이나 바라는 점 *</label>
                <textarea
                  id="fb-comment"
                  className="input mb-5 min-h-24"
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="어느 화면에서 무엇이 불편했는지 알려 주세요"
                />

                <label className="label" htmlFor="fb-name">이름 또는 이니셜 (선택)</label>
                <input id="fb-name" className="input mb-4" value={name} onChange={(e) => setName(e.target.value)} />

                <label className="mb-6 flex items-center gap-2 text-sm text-sub">
                  <input type="checkbox" checked={quoteOk} onChange={(e) => setQuoteOk(e.target.checked)} className="h-5 w-5 accent-brand" />
                  수업 발표 자료에 의견을 인용해도 괜찮아요
                </label>

                {state === "error" && <p className="mb-3 text-sm text-red-700">저장하지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
                <button className="btn-primary w-full" disabled={!rating || !comment.trim() || state === "saving"} onClick={submit}>
                  {state === "saving" ? "보내는 중…" : "의견 보내기"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
