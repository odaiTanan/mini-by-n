import { createMiddleware } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
// First-party bearer transport; every private handler revalidates it with Cloud Auth.
export const attachAuth = createMiddleware({type:'function'}).client(async ({ next }) => {
  const { data: { session } } = await supabase.auth.getSession();
  return next({ headers: session ? { Authorization: `Bearer ${session.access_token}` } : {} });
});
