/** backend/src/utils/gpaCalculator.ts менен шайкеш келет (жандуу алдын ала көрүү үчүн). */
export const MODULE_MAX = { module1: 30, module2: 30, exam: 40 } as const;

export const GRADE_SCALE = [
  { letter: 'A', min: 87, max: 100, points: 4.0 },
  { letter: 'B', min: 80, max: 86, points: 3.33 },
  { letter: 'C', min: 74, max: 79, points: 3.0 },
  { letter: 'D', min: 68, max: 73, points: 2.33 },
  { letter: 'E', min: 61, max: 67, points: 2.0 },
  { letter: 'F', min: 0, max: 60, points: 0 },
] as const;

export type Letter = (typeof GRADE_SCALE)[number]['letter'];

export function letterFor(total: number): Letter {
  return (GRADE_SCALE.find((s) => total >= s.min) ?? GRADE_SCALE[GRADE_SCALE.length - 1]).letter;
}

export function letterTone(letter: string): 'success' | 'primary' | 'warning' | 'danger' {
  if (letter === 'A') return 'success';
  if (letter === 'B' || letter === 'C') return 'primary';
  if (letter === 'D' || letter === 'E') return 'warning';
  return 'danger';
}

export const clampScore = (value: number, max: number) => Math.min(max, Math.max(0, Number.isFinite(value) ? value : 0));
