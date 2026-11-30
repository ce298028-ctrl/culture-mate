"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

/** 로그인한 사용자. undefined = 확인 중, null = 로그인 안 함 */
export function useUser() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    const sb = supabase();
    if (!sb) {
      setUser(null);
      return;
    }
    sb.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

export type Prefs = { genres: string[]; region: string; done: boolean };
const PREFS_KEY = "cm_prefs";
export const DEFAULT_PREFS: Prefs = { genres: [], region: "11", done: false };

export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* 저장 실패는 무시 */
  }
}

export function nicknameOf(user: User | null | undefined) {
  if (!user) return "";
  return (user.user_metadata?.nickname as string) || (user.email ?? "").split("@")[0];
}

/** "2026.12.24" 또는 Date → D-day 문자열 */
export function dday(target: string | Date) {
  const d = typeof target === "string" ? new Date(target.replace(/\./g, "-")) : target;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = new Date(d);
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((t.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return "D-DAY";
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
}
