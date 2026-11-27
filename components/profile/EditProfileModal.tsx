'use client';

import React, { useState } from 'react';
import { Link2, Plus, Trash2, X } from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import type { ProfileLink } from '@/types/blip';

export function EditProfileModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { profile } = useBlip();
  if (!isOpen) return null;
  return (
    <EditProfileForm
      key={`${profile.displayName}-${profile.username}-${profile.bio}-${profile.links.length}`}
      onClose={onClose}
    />
  );
}

function EditProfileForm({ onClose }: { onClose: () => void }) {
  const { profile, updateProfile, updateProfileLinks } = useBlip();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [links, setLinks] = useState<ProfileLink[]>(profile.links);
  const [error, setError] = useState<string | null>(null);

  const handleAddLink = () => {
    setLinks((prev) => [
      ...prev,
      { id: `link-${Date.now()}`, label: '', url: '' },
    ]);
  };

  const handleUpdateLink = (
    id: string,
    field: 'label' | 'url',
    value: string
  ) => {
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, [field]: value } : l))
    );
  };

  const handleRemoveLink = (id: string) => {
    setLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanUsername = username.replace(/^@/, '').replace(/[^a-zA-Z0-9._-]/g, '').trim();

    if (!cleanName) {
      setError('Display name cannot be empty.');
      return;
    }
    if (!cleanUsername) {
      setError('Username must contain letters or numbers.');
      return;
    }

    const validLinks = links
      .filter((l) => l.url.trim())
      .map((l) => ({
        ...l,
        label: l.label.trim() || l.url.trim(),
        url: l.url.trim().startsWith('http')
          ? l.url.trim()
          : `https://${l.url.trim()}`,
      }));

    updateProfile({
      displayName: cleanName,
      username: cleanUsername.toLowerCase(),
      bio: bio.trim(),
    });
    updateProfileLinks(validLinks);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e0e16] overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Edit Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label
              htmlFor="edit-display-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="edit-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={48}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-username"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Username
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                @
              </span>
              <input
                id="edit-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={30}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] pl-8 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-bio"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Biography
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={220}
              placeholder="Tell people what you build, explore, or care about..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          {/* Profile Links */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Profile Links
              </span>
              <button
                type="button"
                onClick={handleAddLink}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Link</span>
              </button>
            </div>

            {links.map((link) => (
              <div key={link.id} className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={link.label}
                  onChange={(e) =>
                    handleUpdateLink(link.id, 'label', e.target.value)
                  }
                  placeholder="Label (e.g. Portfolio)"
                  className="w-1/3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={link.url}
                  onChange={(e) =>
                    handleUpdateLink(link.id, 'url', e.target.value)
                  }
                  placeholder="https://example.com"
                  className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveLink(link.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                  aria-label="Remove link"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {error ? (
            <p className="text-xs font-medium text-rose-500">{error}</p>
          ) : null}

          <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
