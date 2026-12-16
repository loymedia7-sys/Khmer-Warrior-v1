'use client';

import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bell,
  Megaphone,
  Save,
  Shield,
  ShieldCheck,
  Sliders,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  adminCreateAnnouncement,
  AdminDatasetBundle,
  adminDeleteAnnouncement,
  adminSaveGameConfig,
  adminToggleAnnouncementActive,
  superAdminRevokeAdmin,
  superAdminUpsertAdmin,
} from '@/lib/firebase/service';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '@/lib/firebase/firebase';
import { AdminRole, GlobalGameConfig } from '@/lib/game/types';
import { toMillis } from '@/lib/platform/analytics';

interface AdminSettingsViewProps {
  actor: User;
  isSuperAdmin: boolean;
  data: AdminDatasetBundle;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

function fmtTime(ts: unknown): string {
  const ms = toMillis(ts);
  if (!ms) return '—';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  actor,
  isSuperAdmin,
  data,
  onRefresh,
  onNotify,
}) => {
  const [config, setConfig] = useState<GlobalGameConfig>(data.gameConfig);
  const [savingConfig, setSavingConfig] = useState(false);

  // Super-Admin add admin form
  const [selectedCandidateUid, setSelectedCandidateUid] = useState('');
  const [manualUid, setManualUid] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualUsername, setManualUsername] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('admin');
  const [savingAdmin, setSavingAdmin] = useState(false);

  // Announcements form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [savingAnn, setSavingAnn] = useState(false);

  const sortedLogs = useMemo(
    () => [...data.adminLogs].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)),
    [data.adminLogs]
  );

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await adminSaveGameConfig(actor, config);
      await onRefresh();
      onNotify('Saved global gameplay configuration.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save config.', 'err');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const pickedUser = data.users.find((u) => u.uid === selectedCandidateUid);
    const uid = pickedUser ? pickedUser.uid : manualUid.trim();
    const email = pickedUser ? pickedUser.email : manualEmail.trim();
    const username = pickedUser
      ? pickedUser.username || pickedUser.displayName
      : manualUsername.trim() || email.split('@')[0] || 'Admin';

    if (!uid || !email) {
      onNotify('Select an existing player or enter both UID and email.', 'err');
      return;
    }

    setSavingAdmin(true);
    try {
      await superAdminUpsertAdmin(actor, { uid, email, username, role: newAdminRole });
      setSelectedCandidateUid('');
      setManualUid('');
      setManualEmail('');
      setManualUsername('');
      await onRefresh();
      onNotify(`Granted ${newAdminRole} role to ${email}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add admin.', 'err');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setSavingAnn(true);
    try {
      await adminCreateAnnouncement(actor, annTitle.trim(), annBody.trim());
      setAnnTitle('');
      setAnnBody('');
      await onRefresh();
      onNotify('Published live announcement.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to publish announcement.', 'err');
    } finally {
      setSavingAnn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Multi-Admin Role Management */}
      <section className="border border-purple-900/50 bg-[#130c22] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-red-400" />
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
                ADMIN ACCOUNTS &amp; ROLE CONTROL
              </h2>
              <p className="text-xs text-stone-400">
                Bootstrapped Super Admin:{' '}
                <span className="font-mono text-amber-300">{BOOTSTRAPPED_ADMIN_EMAIL}</span> · Only
                Super Admins can add, edit, or revoke administrators.
              </p>
            </div>
          </div>
          <span
            className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
              isSuperAdmin
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                : 'border-purple-700 bg-[#0d0818] text-stone-300'
            }`}
          >
            Your Role: {isSuperAdmin ? 'Super Admin' : 'Admin (Read-Only Here)'}
          </span>
        </div>

        {/* Existing Admins Table */}
        <div className="overflow-x-auto border border-purple-950 bg-[#0d0818]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-900/60 text-[11px] uppercase tracking-wider text-stone-400">
                <th className="px-4 py-2.5">Username</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">UID</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-950/60">
              {data.adminUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-stone-500">
                    No delegated admins added yet. Super Admin ({BOOTSTRAPPED_ADMIN_EMAIL}) is
                    active by default.
                  </td>
                </tr>
              ) : (
                data.adminUsers.map((adm) => (
                  <tr key={adm.uid}>
                    <td className="px-4 py-2.5 font-semibold text-stone-100">{adm.username}</td>
                    <td className="px-4 py-2.5 text-stone-300">{adm.email}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-stone-400">{adm.uid}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          adm.role === 'super_admin'
                            ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                            : 'border-red-500/50 bg-red-950/50 text-red-300'
                        }`}
                      >
                        {adm.role}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {isSuperAdmin ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await superAdminRevokeAdmin(actor, adm);
                              await onRefresh();
                              onNotify(`Revoked admin role for ${adm.email}.`);
                            } catch (err) {
                              onNotify(err instanceof Error ? err.message : 'Revoke failed.', 'err');
                            }
                          }}
                          className="inline-flex items-center gap-1 border border-red-500/60 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Revoke
                        </button>
                      ) : (
                        <span className="text-stone-500">Super Admin only</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Add / Promote Admin Form (Super Admin Only) */}
        {isSuperAdmin && (
          <form
            onSubmit={handleGrantAdmin}
            className="border border-purple-900/60 bg-[#0d0818] p-4 space-y-3 text-xs"
          >
            <div className="flex items-center gap-1.5 font-display text-lg font-bold text-amber-300">
              <UserPlus className="h-4 w-4" />
              ADD OR PROMOTE ADMINISTRATOR
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-stone-400">Pick Existing Registered Player</span>
                <select
                  value={selectedCandidateUid}
                  onChange={(e) => setSelectedCandidateUid(e.target.value)}
                  className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                >
                  <option value="">-- Or enter UID/email manually below --</option>
                  {data.users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.username || u.displayName} ({u.email})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-stone-400">Admin Role</span>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                  className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                >
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </label>
            </div>

            {!selectedCandidateUid && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Firebase Auth UID"
                  value={manualUid}
                  onChange={(e) => setManualUid(e.target.value)}
                  className="border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                />
                <input
                  type="email"
                  placeholder="Verified Email Address"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  className="border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                />
                <input
                  type="text"
                  placeholder="Display Username"
                  value={manualUsername}
                  onChange={(e) => setManualUsername(e.target.value)}
                  className="border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={savingAdmin}
              className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" />
              {savingAdmin ? 'Granting...' : 'Grant Admin Role'}
            </button>
          </form>
        )}
      </section>

      {/* Global Game Configuration & Announcements Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Global Gameplay Balance */}
        <form
          onSubmit={handleSaveConfig}
          className="border border-purple-900/50 bg-[#130c22] p-5 space-y-4 text-xs"
        >
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-stone-100">
                GLOBAL GAMEPLAY CONFIG
              </h3>
              <p className="text-stone-400">Live balance parameters loaded by /game-play</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-stone-400">Difficulty Multiplier (0.5 – 3.0)</span>
              <input
                type="number"
                step={0.1}
                min={0.5}
                max={3.0}
                value={config.difficultyMultiplier}
                onChange={(e) =>
                  setConfig({ ...config, difficultyMultiplier: Number(e.target.value) })
                }
                className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 font-mono text-stone-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-400">Weapon Damage Scale (0.5 – 3.0)</span>
              <input
                type="number"
                step={0.1}
                min={0.5}
                max={3.0}
                value={config.weaponDamageScale}
                onChange={(e) =>
                  setConfig({ ...config, weaponDamageScale: Number(e.target.value) })
                }
                className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 font-mono text-stone-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-400">Hero Max HP (50 – 500)</span>
              <input
                type="number"
                min={50}
                max={500}
                value={config.heroMaxHp}
                onChange={(e) => setConfig({ ...config, heroMaxHp: Number(e.target.value) })}
                className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 font-mono text-stone-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-stone-400">Starting Grenades (1 – 20)</span>
              <input
                type="number"
                min={1}
                max={20}
                value={config.startingGrenades}
                onChange={(e) =>
                  setConfig({ ...config, startingGrenades: Number(e.target.value) })
                }
                className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 font-mono text-stone-100"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-stone-400">New Player Starting Coins (0 – 10,000)</span>
              <input
                type="number"
                min={0}
                max={10000}
                value={config.startingCoins}
                onChange={(e) => setConfig({ ...config, startingCoins: Number(e.target.value) })}
                className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 font-mono text-amber-300"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {savingConfig ? 'Saving...' : 'Save Global Config'}
          </button>
        </form>

        {/* Broadcast Announcements */}
        <div className="border border-purple-900/50 bg-[#130c22] p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-stone-100">
                PLATFORM ANNOUNCEMENTS
              </h3>
              <p className="text-stone-400">Broadcast messages shown on the Khmer Warrior title screen</p>
            </div>
          </div>

          <form onSubmit={handleCreateAnnouncement} className="space-y-2.5">
            <input
              type="text"
              placeholder="Announcement title (e.g. Weekend Boss Rush)"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 text-stone-100"
            />
            <textarea
              rows={2}
              placeholder="Message body..."
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full border border-purple-900/70 bg-[#0a0613] px-3 py-2 text-stone-100"
            />
            <button
              type="submit"
              disabled={savingAnn}
              className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5" />
              {savingAnn ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </form>

          <div className="space-y-2 max-h-48 overflow-y-auto pt-2 border-t border-purple-950">
            {data.announcements.length === 0 ? (
              <p className="text-center text-stone-500 py-3">No announcements created yet.</p>
            ) : (
              data.announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-2 border border-purple-950 bg-[#0a0613] p-3"
                >
                  <div>
                    <div className="font-semibold text-stone-100">{a.title}</div>
                    <p className="text-stone-400 mt-0.5">{a.body}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminToggleAnnouncementActive(actor, a, !a.active);
                        await onRefresh();
                        onNotify(`Announcement "${a.title}" ${a.active ? 'paused' : 'activated'}.`);
                      }}
                      className={`border px-2 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                        a.active
                          ? 'border-emerald-500/50 text-emerald-300'
                          : 'border-stone-700 text-stone-400'
                      }`}
                    >
                      {a.active ? 'Live' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete announcement ${a.title}`}
                      onClick={async () => {
                        await adminDeleteAnnouncement(a.id, actor);
                        await onRefresh();
                        onNotify(`Deleted announcement "${a.title}".`);
                      }}
                      className="border border-red-500/50 p-1 text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Immutable Admin Audit Logs */}
      <section className="border border-purple-900/50 bg-[#130c22]">
        <div className="border-b border-purple-900/60 px-5 py-4">
          <h3 className="font-display text-xl font-bold tracking-wide text-stone-100">
            IMMUTABLE ADMIN AUDIT LOGS
          </h3>
          <p className="text-xs text-stone-400">
            Append-only security record enforced by Cloud Firestore rules
          </p>
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-900/60 bg-[#0d0818] text-[11px] uppercase tracking-wider text-stone-400">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-950/60">
              {sortedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    No admin actions logged yet.
                  </td>
                </tr>
              ) : (
                sortedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#19102c]">
                    <td className="px-4 py-2.5 font-mono text-stone-400 whitespace-nowrap">
                      {fmtTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 text-stone-300">{log.actorEmail}</td>
                    <td className="px-4 py-2.5 font-mono text-amber-300">{log.action}</td>
                    <td className="px-4 py-2.5 font-semibold text-stone-100">{log.targetLabel}</td>
                    <td className="px-4 py-2.5 text-stone-400">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
