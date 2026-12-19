export type Locale = 'zh' | 'en';

export interface BilingualText {
  zh: string;
  en: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  shortName: string;
  shortDesc: BilingualText;
  note?: BilingualText;
  summary: BilingualText;
  stack: string[];
  repoUrl: string;
  docsUrl?: string;
  lead?: boolean;
}

export interface HonorItem {
  year: string;
  title: BilingualText;
  result: BilingualText;
}

export const PROFILE = {
  name: 'Sakura Madoromi',
  handle: 'sakura-madoromi',
  domain: 'madoromi.dev',
  avatarUrl: 'https://avatars.githubusercontent.com/u/166839046?v=4&s=160',
  githubUrl: 'https://github.com/sakura-madoromi',
  email: 'sakuramadoromi@gmail.com',
  pgp: {
    fingerprint: 'A447 33CF F7E1 E7F0 E8BD 18BD 8FD9 36DE B084 DF7B',
    keyPath: '/pgp-key.asc',
    importCommand: 'curl -sL https://madoromi.dev/pgp-key.asc | gpg --import',
    algorithm: 'Ed25519',
  },
  epigraph: 'Face the Fear, Build the Future.',
  license: {
    code: 'CC BY-NC-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    urlZh: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans',
  },
  // Stream-of-consciousness minimal self-intro (2 short lines)
  introLines: {
    zh: [
      '云南红河，蒙自一中高二 · ex-OIer · Bisexual (homo-leaning) & a cute femboy.',
      '平时主要写 Rust 系统工具、Linux 桌面，还有本地 AI 推理的小项目。',
    ],
    en: [
      'Senior 2 at Mengzi No.1 High School, Yunnan · ex-OIer · Bisexual (homo-leaning) & a cute femboy.',
      'Mostly building Rust system tools, Linux desktop bits, and local AI projects.',
    ],
  },
};

export const NOW_ITEMS: { updated: string; lines: { zh: string[]; en: string[] } } = {
  updated: '2026.12',
  lines: {
    zh: [
      '在准备期末考，同时推进一个州教体局批准的教学研究课题。',
      '有空会继续打磨 Otoha 和手头几个 Linux 小工具。',
      '其余时间听听歌、打打游戏，想到什么再慢慢记进随笔。',
    ],
    en: [
      'Prepping for final exams while working on a prefecture-approved educational research project.',
      'Tinkering with Otoha IME and a few Linux tools whenever free.',
      'Listening to music, playing games, and jotting notes down occasionally.',
    ],
  },
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'otoha-ime',
    name: 'Otoha 音羽输入法',
    shortName: 'otoha-ime',
    shortDesc: {
      zh: 'Linux 本地神经网络拼音输入法',
      en: 'Local neural Chinese IME for Linux',
    },
    summary: {
      zh: '面向 Linux Fcitx5 的本地神经网络拼音输入法，纯 Rust SIMD 推理。',
      en: 'Local neural Chinese pinyin IME for Linux Fcitx5, running on pure Rust SIMD.',
    },
    stack: ['Rust', 'Native SIMD', 'Fcitx5', 'OMP v2.0'],
    repoUrl: 'https://github.com/sakura-madoromi/otoha-ime',
    docsUrl: 'https://otoha.madoromi.dev',
    lead: true,
  },
  {
    id: 'mechrevo-perfd',
    name: 'mechrevo-perfd',
    shortName: 'mechrevo-perfd',
    shortDesc: {
      zh: '机械革命笔记本 EC 功耗守护进程',
      en: 'MECHREVO laptop EC power daemon',
    },
    summary: {
      zh: '机械革命笔记本的 EC 功耗守护进程，带写回校验和防跳档。',
      en: 'EC power-mode daemon for MECHREVO laptops with readback checks and drift protection.',
    },
    stack: ['Rust', 'systemd', 'DBus', 'Linux EC'],
    repoUrl: 'https://github.com/sakura-madoromi/mechrevo-perfd',
  },
  {
    id: 'esp32-lightgate',
    name: 'LightGate (esp32-lightgate)',
    shortName: 'esp32-lightgate',
    shortDesc: {
      zh: 'ESP32-C6 光闸物理实验系统（NYSEC）',
      en: 'ESP32-C6 photogate physics system (NYSEC)',
    },
    note: {
      zh: 'NYSEC 竞赛作品组成部分',
      en: 'Part of NYSEC Entry',
    },
    summary: {
      zh: 'ESP32-C6 RISC-V 光闸物理实验系统，Embassy 固件与 Axum 上位机。',
      en: 'ESP32-C6 RISC-V optical photogate physics system — Embassy firmware & Axum host.',
    },
    stack: ['Rust no_std', 'ESP32-C6', 'Embassy', 'Axum'],
    repoUrl: 'https://github.com/sakura-madoromi/esp32-lightgate',
  },
];

export const HONORS: HonorItem[] = [
  {
    year: '2025',
    title: {
      zh: 'National Olympiad in Informatics in Provinces (NOIP)',
      en: '(China) National Olympiad in Informatics in Provinces (NOIP)',
    },
    result: { zh: '一等奖', en: 'First Prize' },
  },
  {
    year: '2025',
    title: {
      zh: 'Certified Software Professional — Senior (CSP-S)',
      en: '(China) Certified Software Professional — Senior (CSP-S)',
    },
    result: { zh: '一等奖', en: 'First Prize' },
  },
  {
    year: '2025',
    title: {
      zh: 'Certified Software Professional — Junior (CSP-J)',
      en: '(China) Certified Software Professional — Junior (CSP-J)',
    },
    result: { zh: '一等奖', en: 'First Prize' },
  },
  {
    year: '2026',
    title: {
      zh: 'Large Model Competence Certification — Teenager, National Exchange (LMCC-T)',
      en: '(China) Large Model Competence Certification — Teenager, National Exchange (LMCC-T)',
    },
    result: { zh: 'A 级', en: 'Level A' },
  },
];

export const UI_COPY = {
  nav: {
    home: { zh: '首页', en: 'Home' },
    projects: { zh: '项目', en: 'Works' },
    notes: { zh: '随笔', en: 'Notes' },
    about: { zh: '记录', en: 'Index' },
  },
  hero: {
    ctaProjects: { zh: '项目', en: 'Works' },
    ctaNotes: { zh: '随笔', en: 'Notes' },
  },
  sections: {
    nowTitle: { zh: '近况', en: 'Now' },
    worksIndexTitle: { zh: '在做', en: 'Index' },
    worksDetails: { zh: '详细', en: 'Details' },
    projectsTitle: { zh: '项目', en: 'Works' },
    allRepos: { zh: 'GitHub', en: 'GitHub' },
    notesTitle: { zh: '随笔', en: 'Notes' },
    notesSubtitle: {
      zh: '偶尔写下的工程记录与碎片想法。',
      en: 'Occasional engineering notes and quiet fragments.',
    },
    allNotes: { zh: '全部', en: 'All' },
    aboutTitle: { zh: '记录与来信', en: 'Records & Mail' },
    honorsHeading: { zh: '竞赛与认证', en: 'Contests & Certifications' },
    contactHeading: { zh: '联系', en: 'Contact' },
    copyEmail: { zh: '复制', en: 'Copy' },
    copied: { zh: '已复制', en: 'Copied' },
    sendEmail: { zh: '写信', en: 'Mail' },
    pgpLabel: { zh: 'OpenPGP 公钥', en: 'OpenPGP Key' },
    copyFingerprint: { zh: '复制指纹', en: 'Copy FPR' },
    copyImport: { zh: 'gpg --import', en: 'gpg --import' },
    downloadKey: { zh: '公钥 .asc', en: 'Key .asc' },
  },
  notFound: {
    title: { zh: '这里什么也没有', en: 'Nothing here' },
    desc: {
      zh: '大概是走丢了，或者这一页还没建好。',
      en: "Either this page wandered off, or it hasn't been written yet.",
    },
    backHome: { zh: '回到首页', en: 'Back home' },
  },
  notesPage: {
    allTags: { zh: '全部', en: 'All' },
    readTime: { zh: '分钟', en: 'min' },
    backToNotes: { zh: '返回随笔', en: 'Back to notes' },
    prevPost: { zh: '上一篇', en: 'Previous' },
    nextPost: { zh: '下一篇', en: 'Next' },
    notFound: { zh: '找不到这篇文章。', en: 'Note not found.' },
    fallbackNotice: {
      zh: '本文目前仅提供英文正文。',
      en: 'Currently written in Chinese only; showing the original text.',
    },
    emptyAll: {
      zh: '还没有文章，想到什么再慢慢写。',
      en: 'No posts yet — writing things down whenever inspiration strikes.',
    },
    emptyFilter: {
      zh: '当前标签下暂无随笔。',
      en: 'No notes under this tag.',
    },
    licensePrefix: {
      zh: '本文采用 ',
      en: 'Licensed under ',
    },
    licenseSuffix: {
      zh: ' 协议共享，转载请注明出处。',
      en: '.',
    },
  },
  controls: {
    switchThemeToLight: { zh: '樱花白昼', en: 'Sakura Daylight' },
    switchThemeToDark: { zh: '深色星空', en: 'Starry Night' },
    pauseSky: { zh: '暂停星空', en: 'Pause sky' },
    playSky: { zh: '恢复星空', en: 'Resume sky' },
    switchLang: { zh: 'Switch to English', en: '切换为中文' },
  },
};
