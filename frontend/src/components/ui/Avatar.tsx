import { useState } from 'react';
import './Avatar.css';

interface AvatarProps {
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  className?: string;
  title?: string;
}

/** Google профилинин сүрөтү; жок болсо же жүктөлбөсө — баш тамгалар. */
export function Avatar({ firstName, lastName, avatarUrl, className = 'avatar', title }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
  return (
    <span className={`${className} avatar-photo-wrap`} title={title}>
      {avatarUrl && !failed ? (
        <img className="avatar-photo" src={avatarUrl} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        initials
      )}
    </span>
  );
}
