import './FullPageLoader.css';
import { Logo } from './ui/Logo';

export function FullPageLoader() {
  return (
    <div className="full-loader" role="status" aria-busy="true">
      <Logo size={56} />
      <span className="full-loader__bar" />
    </div>
  );
}
