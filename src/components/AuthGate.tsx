import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { ensureDemoAdminSession } from '@/lib/demoAdminSession';
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings } from '@/lib/sapConfig';

export const AuthGate = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) ensureDemoAdminSession().catch(() => {});
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) return;
    fetchSapConfigs().catch(() => {});
    fetchSapSystems().catch(() => {});
    fetchMiddlewareSettings().catch(() => {});
  }, [session?.user.id]);
  if (session === undefined) return null;
  if (!session && localStorage.getItem('demo_session') !== '1') return <Navigate to="/login" replace />;
  return <>{children}</>;
};
