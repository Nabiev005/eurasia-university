import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import './Toast.css';

export type ToastTone = 'success' | 'error' | 'info';
export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

const ICONS = { success: CheckCircle2, error: XCircle, info: Info };

export function ToastViewport({ items, onDismiss }: { items: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="toast-viewport" aria-live="polite">
      {items.map((t) => {
        const Icon = ICONS[t.tone];
        return (
          <div key={t.id} className={`toast toast--${t.tone}`} role="status">
            <Icon size={18} className="toast__icon" />
            <span className="toast__message">{t.message}</span>
            <button type="button" className="toast__close" onClick={() => onDismiss(t.id)} aria-label="×">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
