import './Skeleton.css';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  radius?: string;
  className?: string;
}

export function Skeleton({ width = '100%', height = 16, radius, className = '' }: SkeletonProps) {
  return <span className={`skeleton ${className}`} style={{ width, height, borderRadius: radius }} aria-hidden />;
}

/** Таблица же тизме жүктөлүп жатканда көрсөтүлөт. */
export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton-rows" role="status" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={44} radius="var(--radius-md)" />
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 4, height = 120 }: { count?: number; height?: number }) {
  return (
    <div className="grid-kpi" role="status" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={height} radius="var(--radius-lg)" />
      ))}
    </div>
  );
}
