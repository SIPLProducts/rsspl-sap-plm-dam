import { useEffect } from 'react';
import { useTheme } from 'next-themes';

/** Glass look builds on the dark colors, so keep the dark class on while Glass is active. */
export function GlassDarkSync() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme === 'glass') document.documentElement.classList.add('dark');
  }, [resolvedTheme]);
  return null;
}
