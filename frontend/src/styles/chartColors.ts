/**
 * Recharts SVG атрибуттарына CSS өзгөрмөлөрүн бере албайт, ошондуктан
 * tokens.css'теги маанилер бул жерде кайталанат. Өзгөртсөңүз — экөөнү тең өзгөртүңүз.
 */
export const CHART = {
  primary: '#0284C7',
  primaryLight: '#38BDF8',
  grid: '#E2E8F0',
  axis: '#64748B',
} as const;

/** Абалдарга (катышуу, справка) туруктуу семантикалык түстөр. */
export const STATUS_COLORS: Record<string, string> = {
  PRESENT: '#16A34A',
  LATE: '#D97706',
  EXCUSED: '#64748B',
  ABSENT: '#DC2626',
  APPROVED: '#16A34A',
  PENDING: '#D97706',
  REJECTED: '#DC2626',
};
