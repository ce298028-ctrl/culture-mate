"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "홈", icon: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" },
  { href: "/explore", label: "탐색", icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3" },
  { href: "/schedule", label: "일정", icon: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { href: "/record", label: "기록", icon: "M5 4h14v16H5zM8 9h8M8 13h8M8 17h5" },
  { href: "/community", label: "커뮤니티", icon: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5" },
  { href: "/my", label: "마이", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c0-4 4-6 8-6s8 2 8 6" },
];

const HIDDEN = ["/login", "/onboarding", "/admin"];

export default function BottomNav() {
  const path = usePathname();
  if (HIDDEN.some((h) => path.startsWith(h))) return null;
  return (
    <nav
      aria-label="하단 메뉴"
      className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-[480px] -translate-x-1/2 grid-cols-6 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              on ? "text-brand" : "text-sub"
            }`}
            aria-current={on ? "page" : undefined}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={on ? 2.2 : 1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={t.icon} />
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
