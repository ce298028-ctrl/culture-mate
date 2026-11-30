"use client";
import { forwardRef } from "react";

type Props = {
  title: string;
  watchedOn?: string;
  venue?: string;
  cardText: string;
  hashtags: string[];
  color: string;
  photo?: string;
  small?: boolean;
};

/** 공유용 후기 카드 (4:5) */
const ReviewCard = forwardRef<HTMLDivElement, Props>(function ReviewCard(
  { title, watchedOn, venue, cardText, hashtags, color, photo, small },
  ref,
) {
  return (
    <div
      ref={ref}
      className={`flex aspect-[4/5] w-full flex-col overflow-hidden rounded-2xl text-white ${small ? "p-4" : "p-6"}`}
      style={{ background: color, fontFamily: "'Noto Sans KR', sans-serif" }}
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="티켓 사진" className={`w-full rounded-xl object-cover ${small ? "h-20" : "h-40"}`} crossOrigin="anonymous" />
      )}
      <div className="flex-1" />
      <p className={`font-medium text-white/75 ${small ? "text-[10px]" : "text-xs"}`}>
        {[watchedOn, venue].filter(Boolean).join(" · ")}
      </p>
      <p className={`mt-1 font-black leading-tight ${small ? "text-sm" : "text-xl"}`}>{title}</p>
      <p className={`mt-3 font-bold leading-snug ${small ? "text-xs" : "text-[22px]"}`}>“{cardText}”</p>
      <p className={`mt-3 text-white/80 ${small ? "text-[10px]" : "text-sm"}`}>{hashtags.join(" ")}</p>
      <p className={`mt-4 font-bold tracking-wide text-white/60 ${small ? "text-[9px]" : "text-[11px]"}`}>문화생활 메이트</p>
    </div>
  );
});

export default ReviewCard;
