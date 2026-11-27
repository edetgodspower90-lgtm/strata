'use client';

import { useContext } from 'react';
import {
  SupabaseContext,
  type SupabaseContextValue,
} from '@/context/SupabaseContext';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export function useSupabase(): SupabaseContextValue {
  const ctx = useContext(SupabaseContext);
  if (ctx) {
    return ctx;
  }

  return {
    supabase: getSupabaseClient(),
    isConfigured: isSupabaseConfigured(),
    session: null,
    user: null,
    isLoadingSession: false,
  };
}
