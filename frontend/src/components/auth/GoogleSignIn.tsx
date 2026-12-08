import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '../ui/Skeleton';
import './GoogleSignIn.css';

/* Google Identity Services (GIS) үчүн минималдуу типтер */
interface GsiButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number;
  locale?: string;
}

interface GsiApi {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    use_fedcm_for_button?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: GsiButtonOptions) => void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GsiApi } };
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let loader: Promise<GsiApi> | null = null;

/** GIS скриптин бир гана жолу жүктөйт. */
function loadGsi(): Promise<GsiApi> {
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  loader ??= new Promise<GsiApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      const api = window.google?.accounts?.id;
      if (api) resolve(api);
      else reject(new Error('GSI unavailable'));
    };
    script.onerror = () => {
      loader = null;
      script.remove();
      reject(new Error('GSI failed to load'));
    };
    document.head.appendChild(script);
  });
  return loader;
}

interface Props {
  clientId: string;
  /** Google кайтарган ID-токен — серверге жөнөтүлөт */
  onCredential: (credential: string) => void;
  onLoadError: () => void;
  locale: string;
}

/** Google'дун расмий "Sign in with Google" баскычы. */
export function GoogleSignIn({ clientId, onCredential, onLoadError, locale }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const errorRef = useRef(onLoadError);
  errorRef.current = onLoadError;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGsi()
      .then((gsi) => {
        const el = ref.current;
        if (cancelled || !el) return;
        gsi.initialize({
          client_id: clientId,
          callback: ({ credential }) => credential && callbackRef.current(credential),
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          use_fedcm_for_button: true,
        });
        el.replaceChildren();
        gsi.renderButton(el, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          logo_alignment: 'left',
          width: Math.max(220, Math.min(400, Math.floor(el.clientWidth))),
          locale,
        });
        setReady(true);
      })
      .catch(() => !cancelled && errorRef.current());
    return () => {
      cancelled = true;
    };
  }, [clientId, locale]);

  return (
    <div className="google-signin">
      {!ready && (
        <div className="google-signin__placeholder" aria-hidden>
          <Skeleton height={44} radius="var(--radius-full)" />
        </div>
      )}
      <div ref={ref} className="google-signin__button" />
    </div>
  );
}
