import type { StaticImageData } from "next/image";

import profile from "@/assets/profile.webp";
import iconEnactus from "@/assets/icon-enactus.png";
import iconGorae from "@/assets/icon-gorae.png";
import iconTeamnimals from "@/assets/icon-teamnimals.png";
import teamnimalsApp from "@/assets/teamnimals-app.webp";
import teamnimalsReviews from "@/assets/teamnimals-reviews.webp";
import iconDancerly from "@/assets/icon-dancerly.png";
import dancerlyApp from "@/assets/dancerly-app.webp";
import dancerlyWordmark from "@/assets/dancerly-wordmark.png";
import iconArmyStartup from "@/assets/icon-army-startup.png";
import sponsorArmyHq from "@/assets/sponsors/army-hq.png";
import sponsorHankyung from "@/assets/sponsors/hankyung.png";
import sponsorDaejeon from "@/assets/sponsors/daejeon.png";
import sponsorKosme from "@/assets/sponsors/kosme.png";
import sponsorKised from "@/assets/sponsors/kised.png";
import sponsorKyobo from "@/assets/sponsors/kyobo.png";
import sponsorKoreanAir from "@/assets/sponsors/korean-air.png";
import sponsorKtng from "@/assets/sponsors/ktng.png";
import iconAsvf from "@/assets/icon-asvf.png";
import kracerMain from "@/assets/kracer-main.webp";
import asvfMain from "@/assets/asvf-main.webp";
import enactusGroup from "@/assets/enactus-group.webp";
import enactusPresenting from "@/assets/enactus-presenting.webp";
import enactusGallery01 from "@/assets/gallery/enactus-01.webp";
import enactusGallery02 from "@/assets/gallery/enactus-02.webp";
import enactusGallery03 from "@/assets/gallery/enactus-03.webp";
import enactusGallery04 from "@/assets/gallery/enactus-04.webp";
import enactusGallery05 from "@/assets/gallery/enactus-05.webp";
import enactusGallery06 from "@/assets/gallery/enactus-06.webp";
import enactusGallery07 from "@/assets/gallery/enactus-07.webp";
import enactusGallery08 from "@/assets/gallery/enactus-08.webp";
import goraeReviews from "@/assets/gorae-reviews.webp";
import goraePress from "@/assets/gorae-press.webp";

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
  /** A black one-colour mark, turned white in dark mode. */
  iconMono?: boolean;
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
  /** The title over the name; the contents list keeps the shorter `nav`. */
  role: "PRODUCT & COMMUNITY BUILDER",
  name: { ko: "강주영", en: "Juyeong Kang" },
  alias: { ko: "Juyeong Kang", en: "강주영" },
  /** The big line under the name: what I do, in my own words. */
  lead: {
    ko: "문제를 찾고, 사람을 모으고, 만드는 일을 좋아합니다",
    en: "I love finding problems, bringing people together and building things",
  },
  /** Shown as written in both languages: a quote reads best in its original words. */
  quote: { text: "Like it or not, life is a game.", author: "Phil Knight", source: "Shoe Dog" },
  /** Written in full sentences, unlike the noun-ending copy elsewhere: this is a personal greeting. */
  body: [
    { ko: "안녕하세요, 강주영입니다.", en: "Hi, I’m Juyeong Kang." },
    {
      ko: "저는 인생을 ‘게임’으로, 사업을 ‘종합 예술’로 정의합니다.",
      en: "I see life as a game, and business as the ultimate art form, where everything comes together.",
    },
    {
      ko: "AI가 많은 것을 대신하는 시대에도, 누군가를 좋아하고 응원하며, 공통의 문화와 즐거운 경험을 좋아하는 사람들과 함께 나누고자 하는 마음은 변하지 않는다고 믿습니다. 그래서 다음 10년을 바라보며, 기술과 엔터테인먼트가 만나는 지점에서 전 세계 아티스트를 위한 인프라를 구축하는 비전을 그려보고 있습니다.",
      en: "Even as AI takes over more of what we do, I believe some things won’t change: the urge to root for someone, and to share culture and good times with people we like. That’s why, over the next decade, I envision building infrastructure for artists worldwide, where tech meets entertainment.",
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
      value: { ko: "서비스 유료화", en: "Shipped a paid product" },
      detail: {
        ko: "아이디어부터 개발, 수익화까지. 전 사이클 경험",
        en: "From idea to build to revenue, end to end",
      },
    },
  ],
  photo: {
    src: profile,
    alt: { ko: "강주영 프로필 사진", en: "Portrait of Juyeong Kang" },
    position: "50% 30%",
  },
};

/** Enactus field photos: shown one after another in the small frame, and all together in the gallery. */
const enactusFieldPhotos: Picture[] = [
  {
    src: enactusGallery02,
    alt: { ko: "2025.11 SEOUL:ution 해커톤 — 대회장 전경", en: "Nov 2025 · SEOUL:ution Hackathon — the venue" },
  },
  {
    src: enactusGallery03,
    position: "72% 50%",
    alt: { ko: "2025.11 SEOUL:ution 해커톤 — 1박 2일 개발 현장", en: "Nov 2025 · SEOUL:ution Hackathon — the overnight build" },
  },
  {
    src: enactusGallery04,
    alt: {
      ko: "2025.06 캥스터즈 조정흠 부대표 초청 강연",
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
    alt: { ko: "2025.04 어치브모먼트 김기현 대표 초청 강연", en: "Apr 2025 · Talk by Achievement Moment CEO Kim Ki-hyun" },
  },
  {
    src: enactusGallery07,
    alt: { ko: "2025.08 민들레마음 손유린 대표 초청 강연", en: "Aug 2025 · Talk by Mindeulle Maeum CEO Son Yu-rin" },
  },
  {
    src: enactusGallery08,
    alt: { ko: "2025.10 딥디퍼 신동혁 대표 초청 강연", en: "Oct 2025 · Talk by Deep Diper CEO Shin Dong-hyuk" },
  },
];

export const stages: Stage[] = [
{
  id: "stage-asvf",
  nav: "ASVF",
  period: { ko: "2027", en: "2027" },
  badge: { ko: "국제 대학생 창업 교류전", en: "In progress" },
  icon: iconAsvf,
  iconPlain: true,
  iconMono: true,
  title: { ko: "Alliance Students’ Venture Forum", en: "Alliance Students’ Venture Forum" },
  role: { ko: "출품 아이템 · 미정", en: "Entry · to be decided" },
  summary: {
    ko: "여러 나라의 대학생 창업가가 모여 교류하고 겨루는 국제 창업 교류전 출전 준비",
    en: "Preparing for an international forum where student founders from different countries meet and compete",
  },
  highlights: [
    {
      value: { ko: "1차 서류 합격", en: "Passed round 1" },
      detail: { ko: "서류 심사 통과 · 다음 단계 진행 중", en: "Cleared document screening · next round underway" },
    },
    {
      value: { ko: "?", en: "?" },
      detail: { ko: "한국 대표 선발 · 진행 중", en: "Selection for Team Korea · in progress" },
    },
  ],
  links: [{ label: { ko: "대회 공식 사이트", en: "Official site" }, href: "https://www.asvf.or.kr/" }],
  sponsors: {
    label: { ko: "후원·주최", en: "Sponsor & organizer" },
    logos: [
      { src: sponsorKtng, name: "KT&G", scale: 1.4 },
      { src: sponsorHankyung, name: "한국경제신문 The Korea Economic Daily", scale: 0.82 },
    ],
  },
  media: {
    main: {
      src: asvfMain,
      ratio: "40 / 21",
      alt: {
        ko: "ASVF 2027 안내 이미지 — 2026년 대회 수상자 단체사진",
        en: "ASVF 2027 banner — winners of the 2026 forum",
      },
    },
  },
},
{
  id: "stage-1",
  nav: "ARMY STARTUP",
  period: { ko: "2026 · 제16회", en: "2026 · 16th edition" },
  badge: { ko: "kracer", en: "kracer" },
  icon: iconArmyStartup,
  iconPlain: true,
  title: { ko: "육군창업경진대회", en: "ROK Army Startup Competition" },
  role: { ko: "팀 Re:serve 대표", en: "Team lead · Re:serve" },
  summary: {
    ko: "코딩 없이 평가를 설계하고, AI가 개인별 피드백 리포트와 조직의 의사결정 근거, 다음 교육 개선안까지 제안해 훈련 데이터를 자산화하는 교육·평가 OS",
    en: "A training assessment OS: design assessments without code, and AI turns the results into personal feedback reports, evidence for leaders’ decisions and suggestions for the next session, making training data an asset",
  },
  highlights: [
    {
      value: { ko: "창의상", en: "Creativity Award" },
      detail: {
        ko: "육군인사사령관상",
        en: "Commander’s Award, ROK Army Personnel Command",
      },
    },
    {
      value: { ko: "359팀 참가", en: "359 teams entered" },
      detail: {
        ko: "본선 경쟁률 14.4:1 · 851명 참가",
        en: "Top 7% made the final · 851 participants",
      },
    },
    {
      value: { ko: "AI 설계", en: "AI architecture" },
      detail: {
        ko: "조직별 지표 기반 AI 분석 · 교육자료 RAG · 폐쇄망 Model Gateway",
        en: "AI analysis on each organization’s own metrics · RAG over training materials · model gateway for air-gapped networks",
      },
    },
  ],
  links: [
    { label: { ko: "kracer.app", en: "kracer.app" }, href: "https://kracer.app" },
    { label: { ko: "대회 공식 사이트", en: "Official site" }, href: "https://army-startup.co.kr/" },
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
        ko: "kracer 서비스 소개 이미지",
        en: "kracer service overview image",
      },
    },
  },
},
{
  id: "stage-2",
  nav: "ENACTUS",
  period: { ko: "2025", en: "2025" },
  badge: { ko: "31·32기", en: "31st & 32nd cohorts" },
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
      value: { ko: "9팀 40명 참가", en: "9 teams, 40 participants" },
      detail: {
        ko: "서울시 사회문제 해결 ‘SEOUL:ution 해커톤’ 개최 · 멘토·심사위원 포함 약 80명 · 모스랜드 후원, 레드불 지원",
        en: "Ran SEOUL:ution, a hackathon on Seoul’s social issues · about 80 people including mentors and judges · sponsored by Mossland and Red Bull",
      },
    },
    {
      value: { ko: "교육·행사 10회+", en: "10+ classes & events" },
      detail: {
        ko: "‘AI SCHOOL’ 창업교육 기획 참여 · 선배 창업가/CEO 초청 특강 · 타 대학 연합 네트워킹·대회 개최",
        en: "Co-planned the ‘AI SCHOOL’ program · hosted talks by founders and CEOs · ran networking events and competitions with other universities",
      },
    },
    {
      value: { ko: "총장상 수상", en: "University President’s Award" },
      detail: {
        ko: "‘창의혁신관’ 명칭 제안 등 창업 공간 브랜딩",
        en: "Rebranded the campus startup space, including its new name, ‘Creative Innovation Hall’",
      },
    },
  ],
  links: [
    { label: { ko: "인액터스 코리아", en: "Enactus Korea" }, href: "http://enactuskorea.org/" },
    { label: { ko: "해커톤 기사", en: "Hackathon coverage" }, href: "https://www.joongang.co.kr/article/25387687" },
    { label: { ko: "AI 교육 기사", en: "AI program coverage" }, href: "https://news.nate.com/view/20250923n02279" },
  ],
  gallery: enactusFieldPhotos,
  media: {
    main: [
      {
        src: enactusGallery01,
        alt: { ko: "2025.11 SEOUL:ution 해커톤 — 참가자 단체사진", en: "Nov 2025 · SEOUL:ution Hackathon — participants" },
        // As low as the banner allows (it starts ~1.4% from the top): banner whole, front row higher up.
        position: "50% 14%",
      },
      {
        src: enactusGroup,
        alt: { ko: "2025 인액터스 서울시립대 — 단체사진", en: "2025 · Enactus UOS — the team" },
        position: "50% 40%",
      },
      {
        src: enactusPresenting,
        alt: { ko: "2025.03 인액터스 31기 — 신입회원 교육", en: "Mar 2025 · Enactus 31st cohort — new member training" },
        position: "50% 50%",
      },
    ],
    // Every field photo in turn, in the same order as the gallery.
    inset: enactusFieldPhotos,
  },
},
{
  id: "stage-3",
  nav: "GORAE KOREAN",
  period: { ko: "2024.04 – 2025.08", en: "Apr 2024 – Aug 2025" },
  badge: { ko: "수상·선정 6건", en: "6 awards & honors" },
  icon: iconGorae,
  title: { ko: "고래코리안", en: "Gorae Korean" },
  role: { ko: "공동창업자", en: "Co-founder" },
  summary: {
    ko: "재택근무가 필요한 분들이 선생님이 되어, K-\u2060POP·K-\u2060드라마·여행 등을 주제로 해외 학습자에게 한국어 회화를 가르치는 플랫폼",
    en: "A platform where people who need to work from home teach conversational Korean to learners worldwide, through K-pop, K-dramas, travel and more",
  },
  highlights: [
    {
      value: { ko: "수업 44회", en: "44 classes" },
      detail: {
        ko: "유료 학생 80명 · 만족도 82%",
        en: "80 paying students · 82% satisfaction",
      },
    },
    {
      value: { ko: "미혼모 튜터 2명", en: "2 single-mother tutors" },
      detail: {
        ko: "시급 기준 수당 지급 · 한국미혼모가족협회 MOU",
        en: "Paid hourly for every class · MOU with the Korean Unwed Mothers’ Families Association",
      },
    },
    {
      value: { ko: "수상·선정", en: "Awards & honors" },
      detail: {
        ko: "SDGs 소셜벤처 챔피언십 금상 · 현대해상 씨앗 프로그램 4위 · 예비창업패키지 사전 인큐베이팅 우수예비기업 외 3건",
        en: "SDGs Social Venture Championship Gold Prize · Hyundai Marine & Fire Seed Program, 4th place · Outstanding Team, Pre-Startup Package pre-incubation · plus 3 more",
      },
    },
  ],
  links: [
    { label: { ko: "MOU 기사", en: "MOU coverage" }, href: "https://www.startupdaily.kr/news/articleView.html?idxno=6454" },
  ],
  media: {
    main: {
      src: goraePress,
      alt: {
        ko: "2025.02 스타트업데일리 — 한국미혼모가족협회 MOU 보도",
        en: "Feb 2025 · StartupDaily — coverage of the MOU with the Korean Unwed Mothers’ Families Association",
      },
    },
    inset: {
      src: goraeReviews,
      alt: { ko: "고래코리안 수강생 실제 후기", en: "Reviews from Gorae Korean students" },
    },
  },
},
];

export type SideProject = {
  year: string;
  icon: StaticImageData;
  title: L;
  /** The project’s own horizontal logo, shown in place of the icon and the title text (the title stays as its alt). */
  wordmark?: StaticImageData;
  role: L;
  summary: L;
  /** Why it was made, a few lines shown in the card under the summary. */
  story?: L;
  /** The one-line result shown in the list. */
  facts: L;
  /** The full rows, shown when the project is opened. */
  highlights: { value: L; detail: L }[];
  /** Links shown in the card under the rows, like a stage's link row. */
  links?: { label: L; href: string }[];
  pictures: Picture[];
};

/** The side projects screen: one line above the list, in the shape of a stage title. */
export const sideProjectsIntro = {
  headline: {
    ko: "직접 겪은 문제에서 출발해 빠르게 실험해 봤습니다",
    en: "Quick experiments, each born from a problem I ran into myself",
  },
};

/** Small projects listed in one line each at the foot of the page; each opens into a short card. */
export const sideProjects: SideProject[] = [
  {
    year: "2026",
    icon: iconDancerly,
    title: { ko: "dancerly", en: "dancerly" },
    wordmark: dancerlyWordmark,
    role: { ko: "1인 사이드 프로젝트 · 진행 중", en: "Solo side project · in progress" },
    summary: {
      ko: "댄스팀의 안무 연습을 돕는 공간",
      en: "A space for dance teams to rehearse choreography",
    },
    story: {
      ko: "중학교 시절 직접 댄스팀에서 활동하며, 연습 피드백이 단톡방에 흩어져 어느 장면의 어떤 동작을 말하는지 알기 어려웠던 문제에서 출발. 피드백을 영상 속 정확한 순간에 남기고, 곡의 카운트에 맞춰 대형을 짜고 동선을 재생해 볼 수 있게 했으며, 팀의 연습 현황을 데이터로 관리하도록 돕는 서비스로 기획·개발",
      en: "It began with a problem from my own middle-school dance team: practice feedback got lost in the group chat, and no one could tell which moment or move it meant. So I designed and built a service that pins feedback to the exact moment in practice videos, lets the team plan formations on the music’s counts and play them back, and helps manage the team’s practice with data.",
    },
    facts: { ko: "진행 중", en: "In progress" },
    highlights: [
      {
        value: { ko: "주요 기능", en: "Key features" },
        // Each feature stays on one line: no-break spaces and word joiners inside, breaks only after a separator, never before it.
        detail: {
          ko: "시점\u2060·\u2060구간\u00a0피드백\u00a0· 음원\u00a0맞추기\u00a0· 대형\u2060·\u2060동선\u00a0짜기\u00a0· 구간\u00a0반복\u00a0· 거울\u00a0모드\u00a0· AI\u00a0요약\u00a0· 캘린더",
          en: "Feedback\u00a0on\u00a0a\u00a0moment\u00a0or\u00a0range\u00a0· music\u00a0sync\u00a0· formations\u00a0· section\u00a0looping\u00a0· mirror\u00a0mode\u00a0· AI\u00a0recaps\u00a0· calendar",
        },
      },
    ],
    links: [{ label: { ko: "dancerly.app", en: "dancerly.app" }, href: "https://dancerly.app" }],
    pictures: [
      {
        src: dancerlyApp,
        alt: { ko: "dancerly 주요 화면 모음", en: "dancerly’s main screens" },
      },
    ],
  },
  {
    year: "2025",
    icon: iconTeamnimals,
    title: { ko: "팀니멀즈", en: "Teamnimals" },
    role: { ko: "1인 사이드 프로젝트", en: "Solo side project" },
    summary: {
      ko: "16가지 동물 협업 성향 테스트 + AI 팀 궁합 분석 웹앱",
      en: "A teamwork personality test with 16 animal types, plus AI team-chemistry analysis",
    },
    story: {
      ko: "학생들이 왜 팀플을 힘들어하는지에 대한 고민에서 출발. 레이 달리오의 『원칙』에서 서로의 성향을 알고 맞는 역할을 맡는 것이 협업의 성패를 가른다는 통찰을 얻어, MBTI·DiSC·Big5를 바탕으로 실제 수업과 팀 프로젝트에서 쓰는 협업 도구로 기획·개발",
      en: "It began with a question: why do students find team projects so hard? Ray Dalio’s Principles gave the answer: teams succeed when people know each other’s tendencies and take the roles that fit them. Built on MBTI, DiSC and the Big Five, it became a teamwork tool used in real classes and team projects.",
    },
    facts: {
      ko: "광고 없이 1,000명+ 사용 · 정규 수업 10개+ 활용",
      en: "1,000+ users with no ad spend · used in 10+ courses",
    },
    highlights: [
      {
        value: { ko: "1,000명+", en: "1,000+ users" },
        detail: {
          ko: "광고 없이 재학생 약 1/8 사용 · 결과 공유 중심 바이럴 설계",
          en: "About 1 in 8 students on campus, with no ad spend · a viral loop built on sharing results",
        },
      },
      {
        value: { ko: "정규 수업 10개+", en: "Used in 10+ courses" },
        detail: {
          ko: "경영학과·영어영문학과 등 실제 수업에서 활용",
          en: "Adopted in real courses, from business to English literature",
        },
      },
    ],
    pictures: [
      {
        src: teamnimalsApp,
        alt: { ko: "팀니멀즈 서비스 소개 이미지", en: "Teamnimals service overview image" },
      },
      {
        src: teamnimalsReviews,
        alt: { ko: "팀니멀즈 SNS 공유 후기", en: "Teamnimals results shared on social media" },
      },
    ],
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
      en: "I want to bring technology into entertainment and fix what’s inefficient in the industry.",
    },
    {
      ko: "다음 10년을 함께할 열정 있는 동료를 찾고 있습니다.",
      en: "I’m looking for passionate people to build the next ten years with.",
    },
  ],
  /** What I believe, as short numbered statements between the vision and who I'd like to meet. */
  beliefs: {
    label: { ko: "믿는 것들", en: "What I believe" },
    items: [
      { ko: "모두가 크리에이터가 될 수 있지만, 모두가 스타가 될 수는 없다.", en: "Anyone can be a creator, but not everyone can be a star." },
      {
        ko: "아티스트는 점점 독립할 것이고, 기획사의 역할을 소프트웨어로 풀어내는 회사가 나올 것이다.",
        en: "Artists will keep going independent, and someone will turn what agencies do into software.",
      },
      { ko: "아티스트의 성장도 데이터로 읽을 수 있다.", en: "An artist’s growth can be read in data, too." },
      { ko: "AI 시대의 해자는 결국 사람과 커뮤니티다.", en: "In the age of AI, the moat is people and community." },
    ],
  },
  /** Who the invitation is for, shown as chips above the email button. */
  audience: {
    label: { ko: "이런 분과 이야기하고 싶습니다", en: "I’d love to hear from" },
    items: [
      { ko: "엔터테인먼트 업계 실무자 · 아티스트", en: "People in entertainment · Artists" },
      { ko: "창업 · 투자 · 협업을 함께 고민할 분", en: "Anyone thinking about startups, investment or collaboration" },
    ],
  },
  /** What "infrastructure for artists" covers, in the order an artist goes through it; scrolls as a band. */
  journey: [
    { ko: "A&R", en: "A&R" },
    { ko: "트레이닝", en: "Training" },
    { ko: "안무", en: "Choreography" },
    { ko: "제작", en: "Production" },
    { ko: "공연", en: "Performance" },
    { ko: "팬덤", en: "Fandom" },
    { ko: "커머스", en: "Commerce" },
    { ko: "IP", en: "IP" },
  ],
  email: "imjuyeongkang@gmail.com",
  linkedin: "https://www.linkedin.com/in/juyeong-kang-b82746304",
};
