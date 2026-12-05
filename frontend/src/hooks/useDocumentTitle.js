import { useEffect } from 'react';

/**
 * Sets the browser tab title while the component is on screen,
 * and restores the previous title when the component is removed.
 *
 * Usage: useDocumentTitle('Galerie | Malaso Voyageurs');
 *
 * Pass a falsy value (e.g. while data is still loading) to leave the title untouched.
 */
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (!title) return undefined;

    const previousTitle = document.title;
    document.title = title;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
