export interface DayTestsSummary {
  count: number;
  correct: number;
  total: number;
  wrong: number;
  unknown: number;
  unanswered: number;
  elapsedSeconds: number;
}

export interface DailyStudyRecord {
  date: string;
  studyMinutes: number;
  notes?: string[];
  tests?: DayTestsSummary;
}

export interface SpecialDateItem {
  date: string;
  badge: string;
  type: 'upcoming-milestone' | 'target-goal' | 'completed-log';
  title: string;
  desc: string;
}

export type SkyPhase = 'dawn' | 'day' | 'dusk' | 'night';

export interface SeoulTimeInfo {
  dateKey: string;
  hour: number;
  minute: number;
  clockLabel: string;
  phase: SkyPhase;
}

const STUDY_DAY_OFFSET_MS = 5 * 60 * 60 * 1000;

export function getSeoulDate(date = new Date()): string {
  const shifted = new Date(date.getTime() - STUDY_DAY_OFFSET_MS);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(shifted);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '12';
  const day = parts.find((p) => p.type === 'day')?.value ?? '07';
  return `${year}-${month}-${day}`;
}

export function getSeoulTimeInfo(date = new Date()): SeoulTimeInfo {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  const totalMinutes = hour * 60 + minute;
  let phase: SkyPhase = 'night';
  if (totalMinutes >= 5 * 60 && totalMinutes < 8 * 60) {
    phase = 'dawn';
  } else if (totalMinutes >= 8 * 60 && totalMinutes < 17 * 60) {
    phase = 'day';
  } else if (totalMinutes >= 17 * 60 && totalMinutes < 19 * 60 + 30) {
    phase = 'dusk';
  }

  return {
    dateKey: getSeoulDate(date),
    hour,
    minute,
    clockLabel: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} KST`,
    phase,
  };
}

export function formatMonthHeading(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  return `${Number(match[1])}年 ${Number(match[2])}月`;
}

export function formatFullDate(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'UTC',
  }).format(date);
}

export function formatStudyMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${hours}時間 ${String(mins).padStart(2, '0')}分`;
}

export function formatClockSeconds(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
