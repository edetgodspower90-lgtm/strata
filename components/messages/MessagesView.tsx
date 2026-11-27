'use client';

import React, { useMemo, useState } from 'react';
import {
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn } from '@/lib/utils';

export function MessagesView() {
  const {
    conversations,
    creators,
    profile,
    startConversation,
    sendMessage,
    markConversationRead,
  } = useBlip();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    conversations[0]?.id ?? null
  );
  const [selectedUsername, setSelectedUsername] = useState<string | null>(
    conversations[0]?.participantUsername ?? null
  );
  const [search, setSearch] = useState('');
  const [composerText, setComposerText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentType, setAttachmentType] = useState<'image' | 'video' | null>(
    null
  );
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [targetName, setTargetName] = useState('');
  const [targetUsername, setTargetUsername] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.participantName.toLowerCase().includes(q) ||
        c.participantUsername.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === selectedConvId) ??
      (selectedUsername
        ? conversations.find(
            (c) =>
              c.participantUsername.toLowerCase() ===
              selectedUsername.toLowerCase()
          )
        : undefined) ??
      conversations[0] ??
      null,
    [conversations, selectedConvId, selectedUsername]
  );

  const handleAttachmentPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentUrl(reader.result);
        setAttachmentType(isVideo ? 'video' : 'image');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    if (!composerText.trim() && !attachmentUrl) return;
    sendMessage(
      activeConversation.id,
      composerText,
      attachmentUrl,
      attachmentType
    );
    setComposerText('');
    setAttachmentUrl(null);
    setAttachmentType(null);
  };

  const handleCreateConversation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUsername.trim() && !targetName.trim()) return;
    const conv = startConversation(
      targetName || targetUsername,
      targetUsername || targetName
    );
    setSelectedConvId(conv.id);
    setSelectedUsername(conv.participantUsername);
    setTargetName('');
    setTargetUsername('');
    setNewChatOpen(false);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px]">
        {/* Left Conversations List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200/80 dark:border-white/[0.08] flex flex-col">
          <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Conversations
              </h2>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New</span>
              </button>
            </div>

            <div className="relative">
              <Search
                className="h-3.5 w-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/60 dark:divide-white/[0.05]">
            {filteredConversations.length > 0 ? (
              filteredConversations.map((conv) => {
                const lastMsg = conv.messages[conv.messages.length - 1];
                const isSelected = activeConversation?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setSelectedUsername(conv.participantUsername);
                      markConversationRead(conv.id);
                    }}
                    className={cn(
                      'w-full p-3.5 flex items-center gap-3 text-left transition-colors',
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-600/15 via-violet-500/10 to-transparent'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    )}
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        src={conv.participantAvatarUrl}
                        name={conv.participantName}
                        size="sm"
                      />
                      {conv.isOnline ? (
                        <span
                          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0e0e18]"
                          title="Online"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {conv.participantName}
                        </p>
                        {conv.unreadCount > 0 ? (
                          <span className="font-mono-tabular text-xs font-semibold text-sky-500">
                            {conv.unreadCount}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {lastMsg
                          ? lastMsg.text || 'Media attachment'
                          : `@${conv.participantUsername}`}
                      </p>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-6 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {search
                    ? 'No matching conversations'
                    : 'No conversations yet'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Chat Thread */}
        <div className="md:col-span-8 flex flex-col">
          {activeConversation ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    src={activeConversation.participantAvatarUrl}
                    name={activeConversation.participantName}
                    size="sm"
                  />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {activeConversation.participantName}
                    </h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      @{activeConversation.participantUsername} ·{' '}
                      {activeConversation.isOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-3">
                {activeConversation.messages.length > 0 ? (
                  activeConversation.messages.map((msg) => {
                    const isMe = msg.senderId === profile.id;
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          'flex flex-col max-w-[78%]',
                          isMe ? 'ml-auto items-end' : 'mr-auto items-start'
                        )}
                      >
                        <div
                          className={cn(
                            'rounded-2xl px-4 py-2.5 text-sm space-y-2',
                            isMe
                              ? 'bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-[#181828] text-slate-900 dark:text-white'
                          )}
                        >
                          {msg.attachmentUrl && msg.attachmentType === 'image' ? (
                            failedImages[msg.attachmentUrl] ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/20 px-3 py-2 text-xs">
                                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Image unavailable</span>
                              </span>
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={msg.attachmentUrl}
                                alt="Message attachment"
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) =>
                                    msg.attachmentUrl && !prev[msg.attachmentUrl]
                                      ? { ...prev, [msg.attachmentUrl]: true }
                                      : prev
                                  )
                                }
                                className="max-h-56 rounded-xl object-cover"
                              />
                            )
                          ) : null}
                          {msg.attachmentUrl && msg.attachmentType === 'video' ? (
                            failedVideos[msg.attachmentUrl] ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/20 px-3 py-2 text-xs">
                                <span>Video attachment unavailable</span>
                              </span>
                            ) : (
                              <video
                                src={msg.attachmentUrl}
                                controls
                                onError={() =>
                                  setFailedVideos((prev) =>
                                    msg.attachmentUrl && !prev[msg.attachmentUrl]
                                      ? { ...prev, [msg.attachmentUrl]: true }
                                      : prev
                                  )
                                }
                                className="max-h-56 rounded-xl"
                              />
                            )
                          ) : null}
                          {msg.text ? <p>{msg.text}</p> : null}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-full flex items-center justify-center text-center py-12">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Send a message or attach media to start chatting with{' '}
                      {activeConversation.participantName}.
                    </p>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200/80 dark:border-white/[0.08] space-y-2.5"
              >
                {attachmentUrl ? (
                  <div className="relative inline-block">
                    {attachmentType === 'image' ? (
                      failedImages[attachmentUrl] ? (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 text-xs">
                          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Image preview unavailable</span>
                        </span>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={attachmentUrl}
                          alt="Selected attachment"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) =>
                              !prev[attachmentUrl]
                                ? { ...prev, [attachmentUrl]: true }
                                : prev
                            )
                          }
                          className="h-20 rounded-xl object-cover border border-slate-200 dark:border-white/10"
                        />
                      )
                    ) : (
                      <span className="inline-block rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 text-xs">
                        Video attached
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAttachmentUrl(null);
                        setAttachmentType(null);
                      }}
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-slate-900 text-white flex items-center justify-center"
                      aria-label="Remove attachment"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}

                <div className="flex items-center gap-2">
                  <label
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sky-500 hover:bg-sky-500/10 cursor-pointer transition-colors"
                    title="Attach image or video"
                  >
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleAttachmentPick}
                      className="sr-only"
                    />
                  </label>

                  <input
                    type="text"
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={!composerText.trim() && !attachmentUrl}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-40 transition-all"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-indigo-500/[0.06] via-violet-500/[0.05] to-sky-500/[0.06]">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center mb-4">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Direct Messages
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-sm">
                Start a direct thread by entering a recipient handle or messaging your own saved notes thread.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Start Conversation</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {newChatOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setNewChatOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-indigo-500/25 bg-white dark:bg-[#0e0e18] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                New Conversation
              </h3>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {creators.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Quick Select Creator
                </p>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {creators.map((creator) => (
                    <button
                      key={creator.id}
                      type="button"
                      onClick={() => {
                        const conv = startConversation(
                          creator.displayName,
                          creator.username,
                          creator.id
                        );
                        setSelectedConvId(conv.id);
                        setSelectedUsername(conv.participantUsername);
                        setNewChatOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] p-2 text-left hover:border-indigo-500/40 hover:bg-indigo-500/5 transition-colors"
                    >
                      <UserAvatar
                        src={creator.avatarUrl}
                        name={creator.displayName}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {creator.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          @{creator.username}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <form onSubmit={handleCreateConversation} className="space-y-3">
              <div>
                <label
                  htmlFor="msg-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Display Name
                </label>
                <input
                  id="msg-name"
                  type="text"
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  placeholder="Recipient name"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151524] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="msg-handle"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Username
                </label>
                <input
                  id="msg-handle"
                  type="text"
                  value={targetUsername}
                  onChange={(e) => setTargetUsername(e.target.value)}
                  placeholder="@handle"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151524] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewChatOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                >
                  Open Chat
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
