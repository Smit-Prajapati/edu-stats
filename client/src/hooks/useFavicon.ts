import { useEffect } from 'react';
import logoSvg from '@/assets/logo.svg?raw';

/** Draws the logo in the given colour as the browser tab icon (the file in `index.html` is only the first-paint default). */
export function useFavicon(color: string) {
  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/svg+xml';
    link.href = `data:image/svg+xml,${encodeURIComponent(logoSvg.replace(/currentColor/g, color))}`;
  }, [color]);
}
