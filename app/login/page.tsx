"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb) {
      setMsg("Supabase 설정이 아직 없어요. 환경변수를 확인해 주세요.");
      return;
    }
    setBusy(true);
    setMsg("");
    if (mode === "signup") {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { nickname: nickname.trim() || email.split("@")[0] } },
      });
      if (error) setMsg(translate(error.message));
      else if (!data.session) setMsg("가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.");
      else router.replace("/my");
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg(translate(error.message));
      else router.replace("/my");
    }
    setBusy(false);
  };

  return (
    <div className="px-6 pb-10 pt-14">
      <Link href="/" className="text-sm text-sub">
        ← 홈으로
      </Link>
      <h1 className="mt-6 text-[28px] font-black">{mode === "login" ? "로그인" : "회원가입"}</h1>
      <p className="mt-1 text-sm text-sub">찜, 일정, 후기 카드, 커뮤니티를 쓰려면 로그인해 주세요.</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="nick">닉네임</label>
            <input id="nick" className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">이메일</label>
          <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="pw">비밀번호 (6자 이상)</label>
          <input
            id="pw"
            type="password"
            required
            minLength={6}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </div>
        {msg && <p className="text-sm text-red-700">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "잠시만요…" : mode === "login" ? "로그인" : "가입하기"}
        </button>
      </form>

      <button className="mt-6 w-full text-center text-sm text-sub underline" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
        {mode === "login" ? "처음이에요? 회원가입" : "이미 계정이 있어요? 로그인"}
      </button>
    </div>
  );
}

function translate(m: string) {
  if (/Invalid login/i.test(m)) return "이메일 또는 비밀번호가 맞지 않아요.";
  if (/already registered/i.test(m)) return "이미 가입된 이메일이에요.";
  if (/Email not confirmed/i.test(m)) return "메일 인증을 먼저 완료해 주세요.";
  if (/Password should be/i.test(m)) return "비밀번호는 6자 이상이어야 해요.";
  return m;
}
