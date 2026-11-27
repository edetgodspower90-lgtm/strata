'use client';

import React, { useMemo, useState } from 'react';
import {
  AtSign,
  Bell,
  CheckCheck,
  Globe2,
  Heart,
  MessageCircle,
  MessageSquare,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import type { NotificationType } from '@/types/blip';
import { cn } from '@/lib/utils';

type FilterTab = 'all' | NotificationType;

const ICON_MAP: Record<
  NotificationType,
  {
    icon: React.ComponentType<{ className?: string }>;
    gradient: string;
  }
> = {
  like: { icon: Heart, gradient: 'from-rose-500 to-pink-600' },
  comment: { icon: MessageCircle, gradient: 'from-sky-500 to-blue-600' },
  follow: { icon: UserPlus, gradient: 'from-violet-600 to-purple-600' },
  mention: { icon: AtSign, gradient: 'from-cyan-500 to-indigo-600' },
  message: { icon: MessageSquare, gradient: 'from-indigo-500 to-violet-600' },
  world: { icon: Globe2, gradient: 'from-emerald-500 to-teal-600' },
};

export function NotificationsView() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    setActiveSection,
  } = useBlip();

  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'like', label: 'Likes' },
              { id: 'comment', label: 'Comments' },
              { id: 'follow', label: 'Followers' },
              { id: 'mention', label: 'Mentions' },
              { id: 'message', label: 'Messages' },
              { id: 'world', label: 'Community' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
                filter === tab.id
                  ? 'bg-gradient-to-r from-rose-500 via-fuchsia-600 to-violet-600 text-white'
                  : 'bg-white dark:bg-[#0e0e18] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {notifications.length > 0 ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05]"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 px-3 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        ) : null}
      </div>

      {filtered.length > 0 ? (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] divide-y divide-slate-200/70 dark:divide-white/[0.06]">
          {filtered.map((item) => {
            const meta = ICON_MAP[item.type];
            const Icon = meta.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (!item.read) {
                    markNotificationRead(item.id);
                  }
                  if (item.targetSection) {
                    setActiveSection(item.targetSection);
                  }
                }}
                className={cn(
                  'w-full p-4 flex items-start gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors',
                  !item.read && 'bg-violet-500/[0.06]'
                )}
              >
                <div
                  className={cn(
                    'h-9 w-9 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shrink-0',
                    meta.gradient
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    {!item.read ? (
                      <span
                        className="h-2 w-2 rounded-full bg-violet-500 shrink-0"
                        title="Unread"
                      />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {item.body}
                  </p>
                  <p suppressHydrationWarning className="mt-1 text-[11px] text-slate-400">
                    @{item.actorUsername} ·{' '}
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-rose-500/20 bg-gradient-to-br from-rose-500/10 via-violet-500/10 to-sky-500/10 px-6 py-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 text-white flex items-center justify-center mb-4">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            All caught up
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Likes, comments, new followers, mentions, direct messages, and Worlds community updates will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
