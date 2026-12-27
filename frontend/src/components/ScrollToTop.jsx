import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls to the top of the page whenever the visitor goes to another page.
 * Renders nothing. Place it once, inside <BrowserRouter>.
 *
 * It only reacts to a change of page (the path), not to a change of the address
 * options such as ?theme=culture or ?photo=3, so filtering the circuits or opening
 * a photo does not jump the page back to the top.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
