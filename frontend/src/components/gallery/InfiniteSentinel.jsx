import { useEffect, useRef } from 'react';

/**
 * Invisible marker placed after a list. When it comes close to the visible area
 * (about 600px before the visitor reaches it), `onVisible` is called so the next
 * page can be loaded before the visitor hits the bottom.
 *
 * Props:
 *  - onVisible: () => void   Called when the marker is (almost) on screen.
 *  - disabled:  boolean      Stop watching, e.g. while loading, after an error,
 *                            or when there is nothing more to load.
 *  - watch:     any          Pass the number of loaded items. When it changes, the marker
 *                            is checked again. This matters when the list is short and the
 *                            marker is still on screen after a page has loaded: the browser
 *                            would otherwise not notify us a second time.
 */
export default function InfiniteSentinel({ onVisible, disabled = false, watch }) {
  const markerRef = useRef(null);
  const onVisibleRef = useRef(onVisible);

  // Always call the latest callback without restarting the observer
  useEffect(() => {
    onVisibleRef.current = onVisible;
  });

  useEffect(() => {
    const marker = markerRef.current;

    // Without IntersectionObserver (very old browsers), the "Voir plus" button
    // in LoadMoreFooter still lets visitors load more manually.
    if (disabled || !marker || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onVisibleRef.current();
        }
      },
      { rootMargin: '600px 0px' }
    );

    observer.observe(marker);

    return () => observer.disconnect();
  }, [disabled, watch]);

  return <div ref={markerRef} aria-hidden="true" className="h-px w-full" />;
}
