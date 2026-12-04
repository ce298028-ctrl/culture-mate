export type Performance = {
  id: string;
  title: string;
  start: string; // 2026.12.01
  end: string;
  venue: string;
  poster: string;
  area: string;
  genre: string;
  state: string; // 공연중, 공연예정 ...
  sample?: boolean;
};

export type PerformanceDetail = Performance & {
  facilityId: string; // KOPIS 공연시설 ID (mt10id)
  cast: string;
  runtime: string;
  age: string;
  price: string;
  schedule: string; // 공연 시간 안내
  story: string;
  images: string[];
  links: { name: string; url: string }[];
};

export type Recommendation = {
  picks: { performance: PerformanceDetail; reason: string }[];
  course: { time: string; title: string; detail: string }[];
  tip: string;
  ai: boolean;
  sample: boolean;
};

export type Guide = {
  seat: string[];
  manners: string[];
  items: string[];
  tip: string;
  ai: boolean;
};

export type ReviewCardDraft = {
  title: string;
  watchedOn: string;
  venue: string;
  cardText: string;
  hashtags: string[];
  color: string;
  ai: boolean;
};
