import type { StaticImageData } from "next/image";

import profile from "@/assets/profile.webp";
import iconEnactus from "@/assets/icon-enactus.png";
import iconGorae from "@/assets/icon-gorae.png";
import iconTeamnimals from "@/assets/icon-teamnimals.png";
import iconArmyStartup from "@/assets/icon-army-startup.svg";
import sponsorArmyHq from "@/assets/sponsors/army-hq.png";
import sponsorHankyung from "@/assets/sponsors/hankyung.png";
import sponsorDaejeon from "@/assets/sponsors/daejeon.png";
import sponsorKosme from "@/assets/sponsors/kosme.png";
import sponsorKised from "@/assets/sponsors/kised.png";
import sponsorKyobo from "@/assets/sponsors/kyobo.png";
import sponsorKoreanAir from "@/assets/sponsors/korean-air.png";
import awardHyundaiMarine from "@/assets/sponsors/hyundai-marine.png";
import awardSeoulImpact from "@/assets/sponsors/seoul-impact.png";
import awardCompa from "@/assets/sponsors/compa.png";
import kracerMain from "@/assets/kracer-main.webp";
import enactusGroup from "@/assets/enactus-group.webp";
import enactusPoster from "@/assets/enactus-poster.webp";
import enactusAiSchool from "@/assets/enactus-aischool.webp";
import enactusPresenting from "@/assets/enactus-presenting.webp";
import sfGoldenGate from "@/assets/sf-golden-gate.webp";
import enactusGallery01 from "@/assets/gallery/enactus-01.webp";
import enactusGallery02 from "@/assets/gallery/enactus-02.webp";
import enactusGallery03 from "@/assets/gallery/enactus-03.webp";
import enactusGallery04 from "@/assets/gallery/enactus-04.webp";
import enactusGallery05 from "@/assets/gallery/enactus-05.webp";
import enactusGallery06 from "@/assets/gallery/enactus-06.webp";
import enactusGallery07 from "@/assets/gallery/enactus-07.webp";
import enactusGallery08 from "@/assets/gallery/enactus-08.webp";
import goraeWeb from "@/assets/gorae-web.webp";
import goraeApp from "@/assets/gorae-app.webp";
import goraeReviews from "@/assets/gorae-reviews.webp";
import teamnimalsScreens from "@/assets/teamnimals-screens.webp";
import teamnimalsApp from "@/assets/teamnimals-app.webp";
import teamnimalsReviews from "@/assets/teamnimals-reviews.webp";

/** Every piece of visible copy is written in both languages. */
export type L = { ko: string; en: string };

export type Picture = {
  src: StaticImageData;
  alt: L;
  /** CSS object-position, used when the frame crops the image. */
  position?: string;
  /** CSS aspect-ratio overriding the frame's own, so an image with text near its edges shows whole. */
  ratio?: string;
};

export type Stage = {
  id: string;
  nav: string;
  period: L;
  /** Scale at a glance, shown beside the period. */
  badge: L;
  /** Rounded-square app icon shown beside the title. */
  icon?: StaticImageData;
  /** The icon is an emblem with its own shape, shown without the rounded app-icon tile. */
  iconPlain?: boolean;
  title: L;
  role: L;
  summary: L;
  /** A list `detail` renders as a full-width row below the others, one item per line. */
  highlights: { value: L; detail: L | L[] }[];
  tag?: L;
  links: { label: L; href: string }[];
  /** On-site photos opened from the link row; each `alt` doubles as the caption. */
  gallery?: Picture[];
  /**
   * Logos for a competition's organizers and sponsors, or the programs behind awards.
   * `scale` evens out optical size: wordmarks without an icon look larger at the same height.
   */
  sponsors?: {
    label: L;
    logos: { src: StaticImageData; name: string; scale?: number }[];
    /** Show only the first N logos plus a “+M” button that reveals the rest. */
    visible?: number;
  };
  /** Several inset pictures take turns in the same frame. */
  /** Without an inset, the main picture takes the full width of the media column. */
  /** Several main pictures become a slider the viewer flips through (arrows, dots or swipe). */
  media: { main: Picture | Picture[]; inset?: Picture | Picture[] };
};

export const profileIntro = {
  id: "stage-0",
  nav: "PRODUCT BUILDER",
  name: { ko: "강주영", en: "Juyeong Kang" },
  alias: { ko: "Juyeong Kang · Ethan", en: "Ethan · 강주영" },
  /** Shown as written in both languages: a quote reads best in its original words. */
  quote: { text: "Like it or not, life is a game.", author: "Phil Knight", source: "Shoe Dog" },
  /** Written in full sentences, unlike the noun-ending copy elsewhere: this is a personal greeting. */
  body: [
    { ko: "안녕하세요, 강주영입니다.", en: "Hi, I’m Juyeong Kang." },
    {
      ko: "저는 인생을 ‘게임’으로, 사업을 ‘종합 예술’로 정의하고 있으며, AI와 엔터테인먼트에 관심이 있습니다.",
      en: "I see life as a game and business as a total work of art, and I’m drawn to AI and entertainment.",
    },
    {
      ko: "중학생 시절부터 소규모 온라인 비즈니스를 시작해 대학에서는 창업학회 회장으로 해커톤과 AI·창업 교육 프로그램을 주최했고, 직접 서비스를 개발해 각종 대회 수상과 정부 부처 사업 선정, 유료화까지 경험했습니다.",
      en: "I started running small online businesses in middle school. In college, as president of my university’s startup society, I hosted hackathons and AI and entrepreneurship programs, and built products that won competitions, were selected for government programs and gained paying customers.",
    },
    {
      ko: "AI가 많은 것을 대신하는 시대에도, 누군가를 좋아하고 응원하며, 공통의 문화와 즐거운 경험을 좋아하는 사람들과 함께 나누고자 하는 마음은 변하지 않는다고 믿습니다. 다음 10년을 바라보며, 기술과 엔터테인먼트가 만나는 지점에서 전 세계 아티스트의 인프라를 구축하는 비전을 그려보고 있습니다.",
      en: "Even as AI takes on more of what we do, I believe the wish to love and cheer for someone, and to share a common culture and joyful experiences with the people we like, will never change. Over the next decade, I envision building infrastructure for artists worldwide, where tech meets entertainment.",
    },
  ],
  /** Results at a glance, under the intro. */
  proofs: [
    {
      value: { ko: "주요 기관 대회 수상", en: "Awards from leading institutions" },
      detail: {
        ko: "창업진흥원, 한국경제신문, 현대해상, 과학기술사업화진흥원 등",
        en: "Including KISED, the Korea Economic Daily, Hyundai Marine & Fire and COMPA",
      },
    },
    {
      value: { ko: "서비스 유료화", en: "Monetized a product" },
      detail: {
        ko: "아이디어부터 개발, 수익화까지. 전 사이클 경험",
        en: "The full cycle, from idea to build to revenue",
      },
    },
  ],
  photo: {
    src: profile,
    alt: { ko: "강주영 프로필 사진", en: "Portrait of Juyeong Kang" },
    position: "50% 30%",
  },
};

export const stages: Stage[] = [
  {
    id: "stage-1",
    nav: "ARMY STARTUP",
    period: { ko: "2026 · 제16회", en: "2026 · 16th edition" },
    badge: { ko: "창의상(인사사령관상) 수상", en: "Creativity Award winner" },
    icon: iconArmyStartup,
    iconPlain: true,
    title: { ko: "육군창업경진대회", en: "ROK Army Startup Competition" },
    role: { ko: "팀 Re:serve 대표", en: "Team lead · Re:serve" },
    summary: {
      ko: "코딩 없이 평가를 설계하고, AI가 개인별 피드백 리포트와 조직의 의사결정 근거, 다음 교육 개선안까지 제안해 훈련 데이터를 자산화하는 서비스 제작",
      en: "Built a no-code assessment tool where AI delivers personal feedback, decision evidence and improvements for the next training, turning training data into an asset",
    },
    highlights: [
      {
        value: { ko: "창의상\u200B(인사사령관상)", en: "Creativity Award" },
        detail: {
          ko: "육군본부 주최 · 359팀(851명) 참가 · 본선 25팀 진출, 경쟁률 14.4:1",
          en: "Hosted by ROK Army Headquarters · 359 teams (851 people) entered · one of 25 finalists, 14.4:1",
        },
      },
      {
        value: { ko: "kracer", en: "kracer" },
        detail: {
          ko: "평가 데이터를 다음 교육으로 잇는 AI 교육·평가 운영체제 기획 및 개발 · 30일간 신규 기능 7개 · 사전예약 기관 3곳 확보",
          en: "Planned and built an AI training and assessment platform that feeds results into the next round · 7 new features in 30 days · 3 organizations signed up for early access",
        },
      },
      {
        value: { ko: "AI 분석", en: "AI analysis" },
        detail: {
          ko: "조직이 직접 설정한 지표 기반 AI 분석 아키텍처 설계 및 구현 · 조직 교육자료 기반 RAG · 폐쇄망 대응 Model Gateway 설계",
          en: "Designed and built AI analysis on each organization’s own metrics · RAG over its training materials · a model gateway built for air-gapped networks",
        },
      },
    ],
    links: [
      { label: { ko: "kracer.app", en: "kracer.app" }, href: "https://kracer.app" },
      { label: { ko: "대회 공식 사이트", en: "Competition website" }, href: "https://army-startup.co.kr/" },
    ],
    sponsors: {
      label: { ko: "주최·주관·후원", en: "Organizers & sponsors" },
      logos: [
        { src: sponsorArmyHq, name: "육군본부 ROK Army Headquarters", scale: 1.15 },
        { src: sponsorHankyung, name: "한국경제신문 The Korea Economic Daily", scale: 0.82 },
        { src: sponsorKised, name: "창업진흥원 KISED", scale: 1 },
        { src: sponsorKoreanAir, name: "대한항공 Korean Air", scale: 0.85 },
        { src: sponsorDaejeon, name: "대전일자리경제진흥원 Business and Employment Agency of Daejeon", scale: 1.05 },
        { src: sponsorKosme, name: "중소벤처기업진흥공단 KOSME", scale: 0.85 },
        { src: sponsorKyobo, name: "교보생명 Kyobo Life", scale: 1.15 },
      ],
      visible: 4,
    },
    media: {
      main: {
        src: kracerMain,
        ratio: "16 / 9",
        alt: {
          ko: "kracer — 버려지던 훈련 데이터에서, 매년 성장하는 ‘나의 국방 리포트’로. 평가 데이터를 다음 교육으로 잇는 차세대 AI 교육·평가 운영체제 (사진: 대한민국 육군)",
          en: "kracer: from discarded training data to a personal defense report that grows every year. A next-generation AI platform that feeds assessment data into the next round of training (photo: ROK Army)",
        },
      },
    },
  },
  {
    id: "stage-2",
    nav: "ENACTUS",
    period: { ko: "2025", en: "2025" },
    badge: { ko: "행사 8회 개최", en: "8 events hosted" },
    icon: iconEnactus,
    iconPlain: true,
    title: { ko: "Enactus", en: "Enactus" },
    role: { ko: "회장", en: "President" },
    summary: {
      ko: "글로벌 비영리 대학생 연합 조직 인액터스(Enactus) 소속, 서울시립대 실전창업학회 운영 총괄",
      en: "Led the University of Seoul chapter of Enactus, a global nonprofit network of student entrepreneurs",
    },
    highlights: [
      {
        value: { ko: "해커톤 개최", en: "Hosted a hackathon" },
        detail: {
          ko: "창업지원단과 서울시 사회문제 해결 ‘SEOUL:ution 해커톤’ 개최 · 모스랜드 등 기업 후원 유치 · 언론 보도",
          en: "Ran SEOUL:ution, a hackathon tackling Seoul’s social issues, with the university’s startup center · brought in sponsors including Mossland · covered by the press",
        },
      },
      {
        value: { ko: "AI 교육 기획", en: "AI education program" },
        detail: {
          ko: "캠퍼스타운과 학회 최초 공식 협력 · ‘AI SCHOOL’ 실습형 창업교육 기획 참여 · 선배 창업가/CEO 초청 특강 개최",
          en: "The society’s first official partnership with UOS Campus Town · co-planned the hands-on ‘AI SCHOOL’ program · hosted talks by seasoned founders and CEOs",
        },
      },
      {
        value: { ko: "총장상 수상", en: "University President’s Award" },
        detail: {
          ko: "‘제2공학관 → 창의혁신관’ 건물 명칭 변경 제안 등 창업 공간 브랜딩 공로",
          en: "For rebranding the campus startup space, including proposing ‘Creative Innovation Hall’ as the new name for Engineering Hall II",
        },
      },
    ],
    links: [
      { label: { ko: "인액터스 월드와이드", en: "Enactus Worldwide" }, href: "https://enactus.org/" },
      { label: { ko: "인액터스 코리아", en: "Enactus Korea" }, href: "https://enactuskorea.org/" },
      { label: { ko: "Instagram", en: "Instagram" }, href: "https://www.instagram.com/enactus_uos_" },
      { label: { ko: "해커톤 기사", en: "Hackathon coverage" }, href: "https://www.joongang.co.kr/article/25387687" },
      { label: { ko: "AI 교육 기사", en: "AI program coverage" }, href: "https://news.nate.com/view/20250923n02279" },
    ],
    gallery: [
      {
        src: enactusGallery02,
        alt: { ko: "2025.11 SEOUL:ution 해커톤 — 대회장 전경", en: "Nov 2025 · SEOUL:ution Hackathon — the venue" },
      },
      {
        src: enactusGallery03,
        alt: { ko: "2025.11 SEOUL:ution 해커톤 — 1박 2일 개발 현장", en: "Nov 2025 · SEOUL:ution Hackathon — the overnight build" },
      },
      {
        src: enactusGallery04,
        alt: {
          ko: "2025.06 ㈜캥스터즈 조정흠 부대표 초청 특강",
          en: "Jun 2025 · Talk by Kangsters VP Jo Jeong-heum",
        },
      },
      {
        src: enactusGallery05,
        alt: {
          ko: "2025.09 캠퍼스타운 ‘AI SCHOOL’ 수업 현장 (사진: 서울시립대)",
          en: "Sep 2025 · Campus Town ‘AI SCHOOL’ class (photo: University of Seoul)",
        },
      },
      {
        src: enactusGallery06,
        alt: { ko: "2025.04 ㈜어치브모먼트 김기현 대표 초청 강연", en: "Apr 2025 · Talk by Achievement Moment CEO Kim Ki-hyun" },
      },
      {
        src: enactusGallery07,
        alt: { ko: "2025.08 ㈜민들레마음 손유린 대표 초청 강연", en: "Aug 2025 · Talk by Mindeulle Maeum CEO Son Yu-rin" },
      },
      {
        src: enactusGallery08,
        alt: { ko: "2025.10 딥디퍼 신동혁 대표 초청 강연", en: "Oct 2025 · Talk by Deep Diper CEO Shin Dong-hyuk" },
      },
    ],
    media: {
      main: [
        {
          src: enactusGroup,
          alt: { ko: "2025 인액터스 서울시립대 단체사진", en: "The Enactus UOS team, 2025" },
          position: "50% 40%",
        },
        {
          src: enactusPresenting,
          alt: { ko: "31기 신입회원 교육 현장", en: "Training session for the 31st cohort of new members" },
          position: "50% 50%",
        },
        {
          src: enactusGallery01,
          alt: { ko: "2025.11 SEOUL:ution 해커톤 참가자 단체사진", en: "Nov 2025 · SEOUL:ution Hackathon participants" },
        },
      ],
      inset: [
        {
          src: enactusPoster,
          alt: { ko: "SEOUL:ution 해커톤 포스터", en: "SEOUL:ution Hackathon poster" },
          position: "50% 0%",
        },
        {
          src: enactusAiSchool,
          alt: { ko: "2025 서울시립대 캠퍼스타운 AI SCHOOL 포스터", en: "2025 UOS Campus Town AI SCHOOL poster" },
          position: "50% 0%",
        },
      ],
    },
  },
  {
    id: "stage-3",
    nav: "GORAE KOREAN",
    period: { ko: "2024.04 – 2025.08", en: "Apr 2024 – Aug 2025" },
    badge: { ko: "수상·선정 6건", en: "6 awards & honors" },
    icon: iconGorae,
    title: { ko: "고래코리안", en: "Gorae Korean" },
    role: { ko: "공동창업자 · 서비스 기획 · UX/UI · 노코드 개발", en: "Co-founder · Product · UX/UI · No-code dev" },
    summary: {
      ko: "한국의 한부모 가정과 해외 학습자를 잇는 실용 한국어 회화 플랫폼",
      en: "A conversational Korean platform pairing single parents in Korea with learners worldwide",
    },
    highlights: [
      {
        value: { ko: "7일 · 200명", en: "200 sign‑ups in 7 days" },
        detail: {
          ko: "인스타그램 무료 수업 모집으로 시장 반응 검증",
          en: "Validated demand with free Instagram classes",
        },
      },
      {
        value: { ko: "유료 학생 80명", en: "80 paying students" },
        detail: {
          ko: "Bubble 기반 웹 MVP · 자체 교재 제작 · 미혼모 튜터 2명, 인도네시아 고객 대상 수익화",
          en: "Bubble web MVP · in-house materials · two single-mother tutors, revenue from customers in Indonesia",
        },
      },
      {
        value: { ko: "MOU 체결", en: "MOU signed" },
        detail: {
          ko: "(사)한국미혼모가족협회와 업무협약 · 언론 보도",
          en: "With the Korean Unwed Mothers’ Families Association · in the news",
        },
      },
      {
        value: { ko: "수상", en: "Awards" },
        detail: [
          {
            ko: "중소벤처기업부 예비창업패키지 사전 인큐베이팅 우수예비기업",
            en: "Pre-Startup Package pre-incubation — Outstanding Team",
          },
          { ko: "현대해상 씨앗 프로그램 4위", en: "Hyundai Marine & Fire Seed Program — 4th place" },
          { ko: "SDGs 소셜벤처 챔피언십 금상", en: "SDGs Social Venture Championship — Gold Prize" },
          { ko: "시기적절 창업대회 장려상", en: "Sigijeokjeol Startup Competition — Honorable Mention" },
          { ko: "서울시립대 여름 창업경진대회 최우수상", en: "UOS Summer Startup Competition — Excellence Award" },
          { ko: "서울시립대 캠퍼스타운 입주기업 선정", en: "UOS Campus Town — selected for incubation" },
        ],
      },
    ],
    links: [
      { label: { ko: "goraekorean.site", en: "goraekorean.site" }, href: "https://goraekorean.site" },
      { label: { ko: "MOU 기사", en: "MOU coverage" }, href: "https://www.startupdaily.kr/news/articleView.html?idxno=6454" },
    ],
    sponsors: {
      label: { ko: "수상·선정", en: "Awards & honors" },
      logos: [
        { src: awardHyundaiMarine, name: "현대해상 Hyundai Marine & Fire Insurance", scale: 0.88 },
        { src: awardCompa, name: "과학기술사업화진흥원 COMPA", scale: 1 },
        { src: awardSeoulImpact, name: "서울시립대 캠퍼스타운 SEOUL IMPACT", scale: 1.2 },
      ],
    },
    media: {
      main: {
        src: goraeApp,
        alt: { ko: "온라인 실용 한국어 회화 플랫폼 고래코리안", en: "Gorae Korean, an online platform for practical Korean conversation" },
      },
      inset: [
        {
          src: goraeWeb,
          alt: { ko: "고래코리안 웹사이트 화면", en: "Gorae Korean website" },
          position: "50% 0%",
        },
        {
          src: goraeReviews,
          alt: { ko: "고래코리안 수강생 실제 후기", en: "Reviews from Gorae Korean students" },
        },
      ],
    },
  },
  {
    id: "stage-4",
    nav: "TEAMNIMALS",
    period: { ko: "2025", en: "2025" },
    badge: { ko: "재학생 1/8 사용", en: "Used by 1 in 8 students on campus" },
    icon: iconTeamnimals,
    title: { ko: "팀니멀즈", en: "Teamnimals" },
    role: { ko: "기획 · AI 로직 · UX/UI · 노코드 개발 · 그로스", en: "Product · AI logic · UX/UI · No-code dev · Growth" },
    summary: {
      ko: "협업 성향을 16가지 동물로 보여주는 팀플 성향 테스트 + AI 팀 궁합 분석 서비스",
      en: "A teamwork personality test with 16 animal types, plus AI-powered team chemistry analysis",
    },
    highlights: [
      {
        value: { ko: "1,000명+", en: "1,000+ users" },
        detail: {
          ko: "광고 없이 재학생 약 1/8 사용",
          en: "About 1 in 8 students at the university, with no ad spend",
        },
      },
      {
        value: { ko: "정규 수업 10개+", en: "Used in 10+ courses" },
        detail: {
          ko: "경영학과·영어영문학과 등 실제 수업에서 활용",
          en: "Adopted in actual courses, from business to English literature",
        },
      },
      {
        value: { ko: "재방문율 20%", en: "20% return rate" },
        detail: {
          ko: "결과 공유 중심의 바이럴 설계 · 평균 체류 1분 47초",
          en: "A viral loop built on sharing results · 1 min 47 s average session",
        },
      },
    ],
    links: [{ label: { ko: "teamnimals.me", en: "teamnimals.me" }, href: "https://teamnimals.me" }],
    media: {
      main: {
        src: teamnimalsApp,
        alt: { ko: "팀플 성향 테스트 + AI 팀 궁합 분석 서비스", en: "Teamwork personality test + AI team chemistry analysis" },
        position: "0% 50%",
      },
      inset: [
        {
          src: teamnimalsScreens,
          alt: { ko: "팀니멀즈 AI 팀 궁합 분석 화면", en: "Teamnimals AI team chemistry screens" },
          position: "65% 50%",
        },
        {
          src: teamnimalsReviews,
          alt: { ko: "팀니멀즈 실제 SNS 바이럴 후기", en: "Teamnimals results shared on social media" },
        },
      ],
    },
  },
];

export const contact = {
  id: "stage-5",
  nav: "NEXT STAGE",
  headline: {
    ko: "아티스트를 위한 인프라를 구축하고자 합니다",
    en: "Building infrastructure for artists",
  },
  /** A short first-person vision in full sentences, like the intro. */
  body: [
    {
      ko: "엔터테인먼트와 기술을 결합해 이 시장의 비효율을 풀어가려 합니다.",
      en: "I want to bring entertainment and technology together to solve this industry’s inefficiencies.",
    },
    {
      ko: "다음 10년을 함께할 열정 있는 동료를 찾고 있습니다.",
      en: "I’m looking for passionate people to build the next ten years with.",
    },
  ],
  /** Who the invitation is for, shown as chips above the email button. */
  audience: {
    label: { ko: "이런 분과 이야기하고 싶습니다", en: "I’d love to hear from" },
    items: [
      { ko: "엔터테인먼트 업계 실무자 · 아티스트", en: "People in entertainment · Artists" },
      { ko: "창업 · 투자 · 협업을 함께 고민할 분", en: "Anyone thinking about startups, investment or collaboration" },
    ],
  },
  email: "hope13710@gmail.com",
  linkedin: "https://www.linkedin.com/in/juyeong-kang-b82746304",
  /** One picture for the next stage: a direction, not an achievement, so its caption stays plain. */
  photo: {
    src: sfGoldenGate,
    alt: { ko: "샌프란시스코 금문교 앞에서", en: "At the Golden Gate Bridge, San Francisco" },
    position: "52% 45%",
  } satisfies Picture,
  photoCaption: "2025.12 · San Francisco",
};
