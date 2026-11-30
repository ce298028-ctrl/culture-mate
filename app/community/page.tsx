"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { nicknameOf, useUser } from "@/lib/hooks";
import { POST_CATEGORIES } from "@/lib/constants";
import { PageHeader, Spinner } from "@/components/ui";

type Post = { id: number; user_id: string; nickname: string; category: string; title: string; body: string; created_at: string };

export default function Community() {
  const router = useRouter();
  const user = useUser();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [cat, setCat] = useState("");
  const [writing, setWriting] = useState(false);
  const [form, setForm] = useState({ category: POST_CATEGORIES[0], title: "", body: "" });
  const [open, setOpen] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  const load = () => {
    const sb = supabase();
    if (!sb) return setPosts([]);
    let q = sb.from("posts").select("*").order("created_at", { ascending: false }).limit(50);
    if (cat) q = q.eq("category", cat);
    q.then(({ data }) => setPosts((data as Post[]) ?? []));
  };

  useEffect(load, [cat]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!user) return router.push("/login");
    const { error } = await supabase()!
      .from("posts")
      .insert({ ...form, title: form.title.trim(), body: form.body.trim(), nickname: nicknameOf(user) });
    if (error) return setMsg("글을 올리지 못했어요");
    setWriting(false);
    setForm({ category: POST_CATEGORIES[0], title: "", body: "" });
    load();
  };

  const remove = async (id: number) => {
    await supabase()!.from("posts").delete().eq("id", id);
    load();
  };

  return (
    <div>
      <PageHeader title="커뮤니티" sub="관람 후기와 공연 정보를 나눠요" />
      <div className="flex gap-2 overflow-x-auto px-5 pb-2">
        <button className={`chip shrink-0 ${cat === "" ? "chip-on" : ""}`} onClick={() => setCat("")}>전체</button>
        {POST_CATEGORIES.map((c) => (
          <button key={c} className={`chip shrink-0 ${cat === c ? "chip-on" : ""}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="px-4 pt-3">
        {!writing ? (
          <button className="btn-primary w-full" onClick={() => (user ? setWriting(true) : router.push("/login"))}>
            글쓰기
          </button>
        ) : (
          <div className="card space-y-3 p-4">
            <div className="flex gap-2">
              {POST_CATEGORIES.map((c) => (
                <button key={c} className={`chip ${form.category === c ? "chip-on" : ""}`} onClick={() => setForm({ ...form, category: c })}>{c}</button>
              ))}
            </div>
            <label className="sr-only" htmlFor="pt">제목</label>
            <input id="pt" className="input" placeholder="제목" maxLength={60} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <label className="sr-only" htmlFor="pb">내용</label>
            <textarea id="pb" className="input min-h-32" placeholder="관람 후기, 좌석 질문, 할인 정보 등을 나눠 주세요" maxLength={2000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            {msg && <p className="text-sm text-red-700">{msg}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => setWriting(false)}>취소</button>
              <button className="btn-primary" disabled={!form.title.trim() || !form.body.trim()} onClick={submit}>올리기</button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-3 px-4">
        {posts === null ? (
          <Spinner />
        ) : posts.length === 0 ? (
          <p className="card p-5 text-sm text-sub">첫 글을 남겨 보세요!</p>
        ) : (
          posts.map((p) => (
            <article key={p.id} className="card p-4">
              <button className="w-full text-left" onClick={() => setOpen(open === p.id ? null : p.id)} aria-expanded={open === p.id}>
                <p className="text-xs font-bold text-brand">{p.category}</p>
                <h2 className="mt-1 font-bold">{p.title}</h2>
                <p className={`mt-1 whitespace-pre-line text-sm text-sub ${open === p.id ? "" : "line-clamp-2"}`}>{p.body}</p>
              </button>
              <div className="mt-3 flex items-center justify-between text-xs text-sub">
                <span>{p.nickname} · {new Date(p.created_at).toLocaleDateString("ko-KR")}</span>
                {user?.id === p.user_id && (
                  <button className="underline" onClick={() => remove(p.id)}>삭제</button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
