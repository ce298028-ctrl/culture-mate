import type { PerformanceDetail } from "./types";

// KOPIS_API_KEY가 없을 때만 쓰는 샘플 데이터입니다. 실제 공연이 아니며 화면에 [샘플]로 표시됩니다.
const base = {
  poster: "",
  area: "서울특별시",
  state: "공연중",
  cast: "샘플 출연진",
  age: "만 13세 이상",
  schedule: "화~금 19:30 / 토·일 14:00, 18:00",
  images: [],
  links: [],
  sample: true,
  facilityId: "",
};

export const SAMPLE_PERFORMANCES: PerformanceDetail[] = [
  { ...base, id: "SAMPLE01", title: "[샘플] 대학로 코미디 연극", genre: "연극", venue: "샘플 소극장", start: "2026.11.01", end: "2027.01.31", runtime: "1시간 40분", price: "전석 30,000원", story: "KOPIS 키를 넣으면 실제 공연으로 바뀝니다." },
  { ...base, id: "SAMPLE02", title: "[샘플] 창작 뮤지컬", genre: "뮤지컬", venue: "샘플 아트센터", start: "2026.11.15", end: "2027.02.28", runtime: "2시간 30분", price: "R석 88,000원, S석 66,000원", story: "KOPIS 키를 넣으면 실제 공연으로 바뀝니다." },
  { ...base, id: "SAMPLE03", title: "[샘플] 겨울 클래식 콘서트", genre: "클래식", venue: "샘플 콘서트홀", start: "2026.12.05", end: "2026.12.20", runtime: "1시간 30분", price: "R석 50,000원, S석 30,000원", story: "KOPIS 키를 넣으면 실제 공연으로 바뀝니다." },
  { ...base, id: "SAMPLE04", title: "[샘플] 인디 밴드 라이브", genre: "대중음악", venue: "샘플 라이브홀", start: "2026.12.01", end: "2026.12.31", runtime: "2시간", price: "스탠딩 45,000원", story: "KOPIS 키를 넣으면 실제 공연으로 바뀝니다." },
  { ...base, id: "SAMPLE05", title: "[샘플] 현대무용 공연", genre: "무용", venue: "샘플 극장", start: "2026.11.20", end: "2026.12.14", runtime: "1시간 10분", price: "전석 20,000원", story: "KOPIS 키를 넣으면 실제 공연으로 바뀝니다." },
  { ...base, id: "SAMPLE06", title: "[샘플] 가족 마술쇼", genre: "서커스·마술", venue: "샘플 홀", start: "2026.12.10", end: "2027.01.15", runtime: "1시간 20분", price: "전석 35,000원", story: "KOPIS 키를 넣으면 실제 공연으로 바뀝니다." },
];
