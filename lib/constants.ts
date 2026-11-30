// KOPIS 장르 코드 (shcate)
export const GENRES = [
  { code: "AAAA", name: "연극" },
  { code: "GGGA", name: "뮤지컬" },
  { code: "CCCA", name: "클래식" },
  { code: "CCCD", name: "대중음악" },
  { code: "CCCC", name: "국악" },
  { code: "BBBC", name: "무용" },
  { code: "EEEB", name: "서커스·마술" },
  { code: "EEEA", name: "복합" },
] as const;

// KOPIS 지역(시도) 코드 (signgucode)
export const REGIONS = [
  { code: "11", name: "서울" },
  { code: "41", name: "경기" },
  { code: "28", name: "인천" },
  { code: "26", name: "부산" },
  { code: "27", name: "대구" },
  { code: "30", name: "대전" },
  { code: "29", name: "광주" },
  { code: "31", name: "울산" },
  { code: "36", name: "세종" },
  { code: "51", name: "강원" },
  { code: "43", name: "충북" },
  { code: "44", name: "충남" },
  { code: "45", name: "전북" },
  { code: "46", name: "전남" },
  { code: "47", name: "경북" },
  { code: "48", name: "경남" },
  { code: "50", name: "제주" },
] as const;

export const MOODS = ["아무거나", "신나고 싶어", "힐링이 필요해", "감동받고 싶어", "웃고 싶어", "새로운 경험", "생각에 잠기고 싶어"];
export const COMPANIONS = ["혼자", "친구", "연인", "가족"];
export const BUDGETS = [
  { value: 20000, label: "2만 원 이하" },
  { value: 30000, label: "3만 원 이하" },
  { value: 50000, label: "5만 원 이하" },
  { value: 100000, label: "10만 원 이하" },
  { value: 0, label: "상관없음" },
];
export const WHENS = [
  { value: "today", label: "오늘" },
  { value: "weekend", label: "이번 주말" },
  { value: "week", label: "일주일 안" },
  { value: "month", label: "한 달 안" },
] as const;

export const FEATURES = [
  "AI 맞춤 추천",
  "티켓 오픈 알림",
  "관람 캘린더",
  "AI 후기 카드",
  "첫 관람 가이드",
  "커뮤니티",
  "제휴 할인",
];

export const POST_CATEGORIES = ["후기", "질문", "정보", "동행"];

export const CARD_COLORS = ["#5B3FD6", "#C2501A", "#0E7A54", "#1F4FB8", "#B0255F", "#1C1A2E"];
