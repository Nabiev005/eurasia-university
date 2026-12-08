import { useEffect, type RefObject } from 'react';

const SELECTOR = '.reveal:not(.is-visible), .reveal-group:not(.is-visible)';

/**
 * Скролл менен чыгуу анимациясы: контейнердин ичиндеги `.reveal` жана
 * `.reveal-group` элементтерине экранга киргенде `.is-visible` кошот.
 * Кийин жүктөлгөн мазмунду да (API'ден) MutationObserver аркылуу байкайт.
 */
export function useReveal(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const showAll = () => root.querySelectorAll(SELECTOR).forEach((el) => el.classList.add('is-visible'));

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showAll();
      const mo = new MutationObserver(showAll);
      mo.observe(root, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );

    const observeNew = () => root.querySelectorAll(SELECTOR).forEach((el) => io.observe(el));
    observeNew();
    const mo = new MutationObserver(observeNew);
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [rootRef]);
}
