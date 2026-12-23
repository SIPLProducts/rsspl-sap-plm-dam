import { createContext, useCallback, useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate, useNavigationType, type Location } from 'react-router-dom';

type History = { entries: Location[]; index: number };
const AppHistory = createContext<React.MutableRefObject<History> | null>(null);

/** Only track entries observed by this app, never external browser history. */
export function AppNavigationProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const action = useNavigationType();
  const history = useRef<History>({ entries: [location], index: 0 });
  useLayoutEffect(() => {
    const h = history.current;
    if (h.entries[h.index]?.key === location.key) return;
    if (action === 'PUSH') {
      h.entries = [...h.entries.slice(0, h.index + 1), location];
      h.index += 1;
    } else if (action === 'REPLACE') {
      h.entries[h.index] = location;
    } else {
      const index = h.entries.findIndex(entry => entry.key === location.key);
      if (index >= 0) h.index = index;
      else { h.entries = [location]; h.index = 0; }
    }
  }, [location, action]);
  return <AppHistory.Provider value={history}>{children}</AppHistory.Provider>;
}

export function useAppBack(fallback: string) {
  const history = useContext(AppHistory);
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(() => {
    const h = history?.current;
    if (h && h.entries[h.index]?.key === location.key) {
      // Filter/query edits on the same screen are not a previous page.
      let previous = h.index - 1;
      while (previous >= 0 && h.entries[previous].pathname === location.pathname) previous -= 1;
      if (previous >= 0 && h.entries[previous].pathname !== '/login') {
        navigate(previous - h.index);
        return;
      }
    }
    navigate(fallback, { replace: true });
  }, [history, navigate, location, fallback]);
}