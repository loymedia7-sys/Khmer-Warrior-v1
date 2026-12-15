'use client';

import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Plus, Save, Shield, Trash2, X } from 'lucide-react';
import {
  adminCreateAnnouncement,
  adminDeleteAnnouncement,
  adminDeleteLeaderboardEntry,
  adminFetchAllAnnouncements,
  adminFetchUsers,
  adminSaveGameConfig,
  adminToggleUserSuspended,
  fetchLeaderboard,
} from '@/lib/firebase/service';
import {
  AnnouncementRecord,
  GlobalGameConfig,
  LeaderboardRecord,
  UserAccountRecord,
} from '@/lib/game/types';

interface AdminModalProps {
  user: User | null;
  isAdmin: boolean;
  gameConfig: GlobalGameConfig;
  onConfigUpdated: (cfg: GlobalGameConfig) => void;
  onAnnouncementsUpdated: () => void;
  onClose: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  user,
  isAdmin,
  gameConfig,
  onConfigUpdated,
  onAnnouncementsUpdated,
  onClose,
}) => {
  const [tab, setTab] = useState<'settings' | 'players' | 'announcements' | 'leaderboard'>('settings');
  const [draftConfig, setDraftConfig] = useState<GlobalGameConfig>(gameConfig);
  const [users, setUsers] = useState<UserAccountRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [scores, setScores] = useState<LeaderboardRecord[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(isAdmin);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    Promise.all([
      adminFetchUsers().catch(() => []),
      adminFetchAllAnnouncements().catch(() => []),
      fetchLeaderboard('all').catch(() => []),
    ])
      .then(([u, a, s]) => {
        if (!active) return;
        setUsers(u);
        setAnnouncements(a);
        setScores(s);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setStatusMsg(null);
    try {
      await adminSaveGameConfig(user, draftConfig);
      onConfigUpdated(draftConfig);
      setStatusMsg('Global gameplay settings saved to Firestore.');
    } catch {
      setStatusMsg('Failed to save settings (admin permissions required).');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !newTitle.trim() || !newBody.trim()) return;
    setStatusMsg(null);
    try {
      await adminCreateAnnouncement(user, newTitle, newBody);
      setNewTitle('');
      setNewBody('');
      const updated = await adminFetchAllAnnouncements();
      setAnnouncements(updated);
      onAnnouncementsUpdated();
      setStatusMsg('Announcement published.');
    } catch {
      setStatusMsg('Failed to publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await adminDeleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      onAnnouncementsUpdated();
    } catch {
      setStatusMsg('Failed to delete announcement.');
    }
  };

  const handleToggleSuspend = async (u: UserAccountRecord) => {
    try {
      await adminToggleUserSuspended(u.uid, !u.suspended);
      setUsers((prev) =>
        prev.map((row) => (row.uid === u.uid ? { ...row, suspended: !row.suspended } : row))
      );
    } catch {
      setStatusMsg('Failed to update player account status.');
    }
  };

  const handleDeleteScore = async (id: string) => {
    try {
      await adminDeleteLeaderboardEntry(id);
      setScores((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setStatusMsg('Failed to remove score entry.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Console"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col border border-red-500/50 bg-[#0e1a14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-red-400" />
            <h2 className="font-display text-3xl font-bold tracking-wide text-stone-100">
              ADMIN COMMAND CONSOLE
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close admin console"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border border-stone-700 text-stone-300 hover:border-amber-400 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isAdmin ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-300 font-semibold">
              Access Restricted — Verified Admin authentication required.
            </p>
            <p className="mt-2 text-xs text-stone-400">
              Admin actions are protected by Firestore security rules. Sign in with an authorized administrator account.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5 border-b border-stone-800 bg-[#0b1410] px-6 py-3">
              {(['settings', 'players', 'announcements', 'leaderboard'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-3.5 py-1.5 text-xs font-semibold capitalize border cursor-pointer ${
                    tab === t
                      ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                      : 'border-stone-700 text-stone-300 hover:border-amber-500/60'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {statusMsg && (
              <div className="border-b border-amber-500/30 bg-[#14231b] px-6 py-2 text-xs text-amber-300">
                {statusMsg}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="py-10 text-center text-sm text-stone-400">Loading admin data...</div>
              ) : tab === 'settings' ? (
                <form onSubmit={handleSaveConfig} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-semibold text-stone-300">
                      Enemy Difficulty Multiplier (0.5 – 3.0)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      max="3.0"
                      value={draftConfig.difficultyMultiplier}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, difficultyMultiplier: Number(e.target.value) })
                      }
                      className="mt-1 w-full border border-stone-700 bg-[#0b1410] px-3 py-2 font-mono text-sm text-stone-100"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-stone-300">
                      Weapon Damage Scale (0.5 – 3.0)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      max="3.0"
                      value={draftConfig.weaponDamageScale}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, weaponDamageScale: Number(e.target.value) })
                      }
                      className="mt-1 w-full border border-stone-700 bg-[#0b1410] px-3 py-2 font-mono text-sm text-stone-100"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-stone-300">
                      Hero Max HP (50 – 500)
                    </span>
                    <input
                      type="number"
                      min="50"
                      max="500"
                      value={draftConfig.heroMaxHp}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, heroMaxHp: Number(e.target.value) })
                      }
                      className="mt-1 w-full border border-stone-700 bg-[#0b1410] px-3 py-2 font-mono text-sm text-stone-100"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-stone-300">
                      Starting Grenades (1 – 20)
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={draftConfig.startingGrenades}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, startingGrenades: Number(e.target.value) })
                      }
                      className="mt-1 w-full border border-stone-700 bg-[#0b1410] px-3 py-2 font-mono text-sm text-stone-100"
                    />
                  </label>

                  <div className="sm:col-span-2 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 bg-amber-500 px-5 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      Save Global Configuration
                    </button>
                  </div>
                </form>
              ) : tab === 'players' ? (
                <div className="space-y-2">
                  <div className="text-xs text-stone-400 mb-2">
                    Registered Players: <strong className="font-mono text-stone-100">{users.length}</strong>
                  </div>
                  {users.length === 0 ? (
                    <div className="text-sm text-stone-400">No player accounts recorded yet.</div>
                  ) : (
                    users.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-3 border border-stone-800 bg-[#14231b] p-3 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-stone-100">{u.displayName}</div>
                          <div className="text-xs text-stone-400">
                            {u.email} · {u.role} · {u.suspended ? 'Suspended' : 'Active'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleSuspend(u)}
                          className={`px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                            u.suspended
                              ? 'border-emerald-500 text-emerald-300'
                              : 'border-red-500 text-red-300'
                          }`}
                        >
                          {u.suspended ? 'Restore' : 'Suspend'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ) : tab === 'announcements' ? (
                <div className="space-y-5">
                  <form onSubmit={handleCreateAnnouncement} className="space-y-3 border border-stone-800 bg-[#14231b] p-4">
                    <div className="text-xs font-bold text-amber-300 uppercase">Publish Announcement</div>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      placeholder="Headline (e.g., Double Coin Weekend)"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full border border-stone-700 bg-[#0b1410] px-3 py-2 text-sm text-stone-100"
                    />
                    <textarea
                      required
                      maxLength={500}
                      rows={2}
                      placeholder="Short briefing shown on the title screen..."
                      value={newBody}
                      onChange={(e) => setNewBody(e.target.value)}
                      className="w-full border border-stone-700 bg-[#0b1410] px-3 py-2 text-sm text-stone-100"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Publish
                    </button>
                  </form>

                  <div className="space-y-2">
                    {announcements.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 border border-stone-800 bg-[#14231b] p-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-stone-100">{a.title}</div>
                          <div className="text-xs text-stone-400">{a.body}</div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete announcement ${a.title}`}
                          onClick={() => handleDeleteAnnouncement(a.id)}
                          className="p-2 text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {scores.length === 0 ? (
                    <div className="text-sm text-stone-400">No leaderboard entries to moderate.</div>
                  ) : (
                    scores.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 border border-stone-800 bg-[#14231b] p-3 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-stone-100">
                            {s.displayName} · <span className="font-mono text-amber-300">{s.score.toLocaleString()}</span>
                          </div>
                          <div className="text-xs text-stone-400">
                            M{s.missionId} ({s.missionName}) · {s.kills} kills · {s.clearTimeSec}s
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove score by ${s.displayName}`}
                          onClick={() => handleDeleteScore(s.id)}
                          className="inline-flex items-center gap-1 border border-red-500/60 px-2.5 py-1.5 text-xs font-bold text-red-300 hover:bg-red-950 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
