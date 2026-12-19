import { courseIndex, questionIndex } from './data.ts';

export const storageKey = 'mathlab:learning';

export interface Attempt {
  attempts: number;
  wrong: number;
  mastered: boolean;
}

export interface LearningData {
  version: 1;
  last: string | null;
  visited: string[];
  favorites: string[];
  completed: string[];
  attempts: Record<string, Attempt>;
  theme: 'dark' | 'light';
  quality: 'low' | 'high';
}

export function emptyData(): LearningData {
  return {
    version: 1, last: null, visited: [], favorites: [], completed: [],
    attempts: {}, theme: 'dark', quality: 'low',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validCourseList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= courseIndex.size &&
    new Set(value).size === value.length && value.every(id => typeof id === 'string' && courseIndex.has(id));
}

function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function migrate(value: unknown): unknown {
  if (!isRecord(value) || value.version !== 0) return value;
  return { ...emptyData(), ...value, version: 1 };
}

export function parseBackup(json: string): LearningData {
  if (json.length > 250_000) throw new Error('备份文件过大。');
  const stored: unknown = migrate(JSON.parse(json));
  if (!isRecord(stored) || stored.version !== 1 ||
      (stored.last !== null && (typeof stored.last !== 'string' || !courseIndex.has(stored.last))) ||
      !validCourseList(stored.visited) || !validCourseList(stored.favorites) ||
      !validCourseList(stored.completed) || !isRecord(stored.attempts) ||
      (stored.theme !== 'dark' && stored.theme !== 'light') ||
      (stored.quality !== 'low' && stored.quality !== 'high')) {
    throw new Error('备份格式或版本无效。');
  }
  if ((stored.last && !stored.visited.includes(stored.last)) ||
      stored.completed.some(id => !(stored.visited as string[]).includes(id))) {
    throw new Error('备份中的课程进度不一致。');
  }
  const attempts: LearningData['attempts'] = {};
  for (const [id, stats] of Object.entries(stored.attempts)) {
    if (!questionIndex.has(id) || !isRecord(stats) ||
        !validCount(stats.attempts) || !validCount(stats.wrong) ||
        stats.attempts === 0 || stats.wrong > stats.attempts || typeof stats.mastered !== 'boolean') {
      throw new Error('备份含无效的答题记录。');
    }
    attempts[id] = { attempts: stats.attempts, wrong: stats.wrong, mastered: stats.mastered };
  }
  return {
    version: 1, last: stored.last, visited: stored.visited, favorites: stored.favorites,
    completed: stored.completed, attempts, theme: stored.theme, quality: stored.quality,
  };
}

export function readLearningData(storage: Pick<Storage, 'getItem'>) {
  const raw = storage.getItem(storageKey);
  return raw === null ? emptyData() : parseBackup(raw);
}

export function recordAttempt(data: LearningData, id: string, correct: boolean): LearningData {
  if (!questionIndex.has(id)) return data;
  const prior = data.attempts[id];
  const entry = {
    attempts: Math.min(Number.MAX_SAFE_INTEGER, (prior?.attempts ?? 0) + 1),
    wrong: Math.min(Number.MAX_SAFE_INTEGER, (prior?.wrong ?? 0) + Number(!correct)),
    mastered: correct ? (prior?.mastered ?? false) : false,
  };
  return { ...data, attempts: { ...data.attempts, [id]: entry } };
}
