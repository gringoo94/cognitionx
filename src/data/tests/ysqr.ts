import type { LikertOption, TestConfig } from "./types";
import { YSQR_QUESTIONS_F, YSQR_QUESTIONS_M, YSQR_SCHEMAS } from "./ysqrItems";

export const YSQR_SCALE: LikertOption[] = [
  { value: 1, label: "Абсолютно не соответствует мне" },
  { value: 2, label: "В основном не соответствует мне" },
  { value: 3, label: "Скорее соответствует, чем нет" },
  { value: 4, label: "В общем, соответствует" },
  { value: 5, label: "По большей части соответствует" },
  { value: 6, label: "Полностью соответствует мне" },
];

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

export interface YsqrSchemaResult {
  key: string;
  name: string;
  mean: number;
  /** Share of answers 5 or 6 (0–1) */
  highShare: number;
  elevated: boolean;
}

/**
 * Official YSQ-R-RU scorer V4.5 rule: a schema is "elevated" when its mean
 * is 4 or higher, or when at least half of its answers are 5 or 6.
 */
export const ysqrSchemaStatus = (answers: number[], items: number[]) => {
  const vals = items.map((q) => answers[q - 1] ?? 1);
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  const highShare = vals.filter((v) => v > 4).length / vals.length;
  return { mean, highShare, elevated: mean >= 4 || highShare >= 0.5 };
};

export const ysqrProfile = (answers: number[]): YsqrSchemaResult[] =>
  YSQR_SCHEMAS.map((s) => ({
    key: s.key,
    name: s.name,
    ...ysqrSchemaStatus(answers, range(s.from, s.to)),
  }));

const pct = (x: number) => `${Math.round(x * 100)}%`;

export const ysqr: TestConfig = {
  slug: "ysq-r",
  code: "YSQ-R",
  title: "Опросник схем Янга YSQ-R онлайн — 20 ранних дезадаптивных схем",
  tagline: "Переработанный опросник схем Янга: 116 утверждений, профиль 20 схем по шаблону авторов.",
  seoTitle: "Опросник схем Янга YSQ-R онлайн — 116 вопросов, 20 схем",
  seoDescription:
    "Переработанный опросник схем Янга YSQ-R на русском: 116 утверждений, средний балл и % ответов 5–6 по 20 схемам, PDF для психолога. Бесплатно.",
  cluster: "personality",
  clusterLabel: "Схема-терапия",
  authorNote:
    "Yalcin, Marais, Lee & Correia, 2022 · русская адаптация: Ялтонская А.В. и соавт. (Московский институт схема-терапии), V4.5",
  durationMin: 20,
  audience:
    "Для тех, кто проходит или планирует схема-терапию и хочет увидеть, какие повторяющиеся жизненные темы откликаются сильнее всего.",
  intro: [
    "YSQ-R — переработанная версия опросника схем Янга. Авторы проверили пункты длинной формы YSQ-L3 методом Раша и оставили 116 утверждений. Вместо 18 оценивается 20 схем: «Подавление эмоций» разделено на эмоциональную скованность и страх потери контроля над эмоциями, а «Пунитивность» — на направленную на себя и на других.",
    "Прочитайте каждое утверждение и оцените, насколько точно оно вас описывает. Если сомневаетесь, отвечайте по тому, что чувствуете, а не по тому, что считаете правильным. Сначала выберите формулировки в мужском или женском роде — вопросы и подсчёт от этого не меняются.",
  ],
  about: [
    "По каждой схеме считается средний балл от 1 до 6 и доля ответов «5» и «6». В шаблоне подсчёта авторов схема отмечается как «повышенная», если средний балл не ниже 4 или хотя бы половина ответов по ней — «5» или «6». Общий балл по всему опроснику не интерпретируется.",
    "Схемы относятся к пяти доменам: нарушение связи и отвержение; нарушение автономии; нарушенные границы; направленность на других; сверхбдительность и подавление. Профиль показывает, какие темы стоит исследовать, но не ставит диагноз и не описывает личность целиком.",
    "Опросник предназначен для использования как часть более широкого обследования со специалистом. Повышенная схема — это гипотеза для обсуждения: важно, в каких ситуациях она включается, как вы с ней справляетесь и к чему это приводит.",
  ],
  sources: [
    {
      label:
        "Yalcin O, Marais I, Lee C, Correia H. Revisions to the Young Schema Questionnaire using Rasch analysis: the YSQ-R. Australian Psychologist. 2022;57(1):8-20.",
      url: "https://doi.org/10.1080/00050067.2021.1979885",
    },
    { label: "YSQ-R и шаблон подсчёта (ANIMA, Dr Oz Yalcin)", url: "https://www.anima.com.au/schema" },
    { label: "Русская адаптация YSQ-R-RU — Московский институт схема-терапии", url: "https://schema-therapy.ru" },
  ],
  scale: YSQR_SCALE,
  questions: YSQR_QUESTIONS_M,
  questionVariants: [
    { key: "f", label: "Женский род", questions: YSQR_QUESTIONS_F },
    { key: "m", label: "Мужской род", questions: YSQR_QUESTIONS_M },
  ],
  subscales: YSQR_SCHEMAS.map((s) => ({ key: s.key, name: s.name, items: range(s.from, s.to) })),
  subscaleStatus: (answers, items) => {
    const st = ysqrSchemaStatus(answers, items);
    return {
      elevated: st.elevated,
      label: `${st.elevated ? "Повышена" : "Не повышена"} · 5–6: ${pct(st.highShare)}`,
    };
  },
  scoreRangesMode: "contextual",
  scoreDisplay: "subscale-means",
  layout: "paged",
  scoring: (answers) => {
    const profile = ysqrProfile(answers);
    const elevated = profile.filter((p) => p.elevated).sort((a, b) => b.mean - a.mean);
    const total = answers.reduce((s, v) => s + (v ?? 0), 0);
    const list = elevated
      .map((p) => `${p.name} (среднее ${p.mean.toFixed(2)}, ответов 5–6: ${pct(p.highShare)})`)
      .join("; ");
    return {
      score: total,
      maxScore: 116 * 6,
      level: "normal",
      tone: "info",
      levelLabel:
        elevated.length === 0
          ? "Повышенных схем не выявлено"
          : `Повышено схем: ${elevated.length} из 20`,
      interpretation:
        elevated.length === 0
          ? "Ни одна схема не достигла критерия авторов (средний балл 4 и выше или не менее половины ответов «5» и «6»). Это не значит, что трудностей нет: посмотрите на схемы с наибольшими средними — они могут проявляться в отдельных ситуациях."
          : `По критерию авторов (средний балл 4 и выше или не менее половины ответов «5» и «6») повышены: ${list}. Это темы, которые сейчас откликаются сильнее всего, а не диагноз.`,
      recommendation:
        "Выберите 2–3 схемы с наибольшими баллами и понаблюдайте, в каких ситуациях они включаются, что вы чувствуете и как обычно реагируете. Профиль удобно обсудить с психологом, работающим в схема-терапии: скачайте PDF и возьмите его на консультацию.",
    };
  },
  related: ["ecr-r-12", "rosenberg-self-esteem", "fmps-perfectionism", "cips-impostor"],
  faq: [
    {
      q: "Чем YSQ-R отличается от YSQ-S3 и YSQ-L3?",
      a: "YSQ-L3 содержит 232 пункта, YSQ-S3 — 90 пунктов по 18 схемам. YSQ-R получен из длинной формы с помощью анализа Раша: 116 пунктов, от 4 до 8 на схему, и 20 схем вместо 18 — эмоциональное подавление и пунитивность разделены на две шкалы каждая.",
    },
    {
      q: "Сколько схем оценивает опросник?",
      a: "20: эмоциональная депривация, покинутость, недоверие, социальная отчуждённость, дефективность, неуспешность, зависимость, уязвимость, спутанность идентичности, покорность, самопожертвование, страх потери контроля над эмоциями, эмоциональная скованность, жёсткие стандарты, привилегированность, недостаточность самоконтроля, поиск одобрения, негативизм и пунитивность — отдельно к себе и к другим.",
    },
    {
      q: "Когда схема считается повышенной?",
      a: "В шаблоне подсчёта авторов — если средний балл по схеме 4 или выше либо если не менее половины ответов по ней «5» или «6». Других официальных пороговых значений или «норм» для онлайн-результата нет.",
    },
    {
      q: "Это диагноз?",
      a: "Нет. Схемы — не диагнозы и не черты характера. Результат помогает сформулировать гипотезы для работы в схема-терапии; окончательное понимание складывается из беседы со специалистом.",
    },
    {
      q: "Чем этот опросник отличается от экспресс-теста на схемы?",
      a: "Экспресс-тест на сайте — 36 утверждений для быстрого знакомства с моделью. YSQ-R — полный опубликованный опросник с ключом подсчёта авторов; он дольше, но точнее показывает профиль.",
    },
  ],
};
