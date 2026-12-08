import { GraduationCap } from 'lucide-react';
import { useState } from 'react';
import './Logo.css';

/** Университеттин логотиби: frontend/public/logo.png. */
export const LOGO_SRC = '/logo.png';

// Файл жок болсо, ар бир жерде кайра-кайра сурабоо үчүн.
let logoMissing = false;

interface Props {
  size?: number;
  className?: string;
}

/** Логотип; файл табылбаса — бренд түсүндөгү иконка. */
export function Logo({ size = 40, className = '' }: Props) {
  const [failed, setFailed] = useState(logoMissing);

  if (failed) {
    return (
      <span className={`logo logo--fallback ${className}`} style={{ width: size, height: size }} aria-hidden>
        <GraduationCap size={Math.round(size * 0.55)} />
      </span>
    );
  }

  return (
    <img
      src={LOGO_SRC}
      alt=""
      width={size}
      height={size}
      className={`logo ${className}`}
      onError={() => {
        logoMissing = true;
        setFailed(true);
      }}
    />
  );
}
