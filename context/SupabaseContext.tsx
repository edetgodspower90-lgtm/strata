'use client';

import React, { createContext, useEffect, useMemo, useState } from 'react';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export interface SupabaseContextValue {
  supabase: SupabaseClient | null;
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  isLoadingSession: boolean;
}

export const SupabaseContext = createContext<SupabaseContextValue | null>(null);

export function SupabaseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const client = useMemo(() => getSupabaseClient(), []);
  const configured = isSupabaseConfigured();

  const [session, setSession] = useState<Session | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(
    Boolean(client)
  );

  useEffect(() => {
    if (!client) return;

    let active = true;

    client.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setIsLoadingSession(false);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setIsLoadingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client]);

  const value = useMemo<SupabaseContextValue>(
    () => ({
      supabase: client,
      isConfigured: configured,
      session,
      user: session?.user ?? null,
      isLoadingSession,
    }),
    [client, configured, session, isLoadingSession]
  );

  return (
    <SupabaseContext.Provider value={value}>
      {children}
    </SupabaseContext.Provider>
  );
}
