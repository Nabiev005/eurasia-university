/**
 * Модулдук-рейтингдик система:
 *   1-модуль — 30 упай, 2-модуль — 30 упай, жыйынтык экзамен — 40 упай. Жалпы — 100.
 * Тамгалык баа жана GPA (4.0 шкаласы) кредиттерге салмакталып эсептелет.
 */
export const MODULE_MAX = { module1: 30, module2: 30, exam: 40 } as const;
export const PASSING_SCORE = 61;

export interface ScoreParts {
  module1: number;
  module2: number;
  exam: number;
}

export interface LetterGrade {
  letter: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  points: number;
}

const SCALE: Array<{ min: number } & LetterGrade> = [
  { min: 87, letter: 'A', points: 4.0 },
  { min: 80, letter: 'B', points: 3.33 },
  { min: 74, letter: 'C', points: 3.0 },
  { min: 68, letter: 'D', points: 2.33 },
  { min: 61, letter: 'E', points: 2.0 },
  { min: 0, letter: 'F', points: 0 },
];

const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits;

export function totalScore({ module1, module2, exam }: ScoreParts): number {
  return round(module1 + module2 + exam, 1);
}

export function letterGrade(total: number): LetterGrade {
  const row = SCALE.find((s) => total >= s.min) ?? SCALE[SCALE.length - 1];
  return { letter: row.letter, points: row.points };
}

export function isPassed(total: number): boolean {
  return total >= PASSING_SCORE;
}

/** Кредиттерге салмакталган GPA. Баасы жок (жалпы 0) предметтер эсепке кирбейт. */
export function calculateGpa(items: Array<{ total: number; credits: number }>): number {
  const graded = items.filter((i) => i.total > 0 && i.credits > 0);
  const credits = graded.reduce((sum, i) => sum + i.credits, 0);
  if (credits === 0) return 0;
  const weighted = graded.reduce((sum, i) => sum + letterGrade(i.total).points * i.credits, 0);
  return round(weighted / credits);
}

export function enrichGrade<T extends ScoreParts>(grade: T) {
  const total = totalScore(grade);
  return { ...grade, total, ...letterGrade(total), passed: isPassed(total) };
}
