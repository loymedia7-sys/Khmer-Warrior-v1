'use client';

import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Save } from 'lucide-react';
import {
  AdminDatasetBundle,
  adminSaveMissionOverride,
  adminSaveOutfitOverride,
  adminSaveWeaponOverride,
} from '@/lib/firebase/service';
import { OutfitId, WeaponId } from '@/lib/game/types';
import { WEAPON_ORDER } from '@/lib/game/weapons';
import { computeMissionAnalytics, mergeCatalogs } from '@/lib/platform/analytics';

interface CatalogViewProps {
  actor: User;
  data: AdminDatasetBundle;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

export const AdminMissionsView: React.FC<CatalogViewProps> = ({
  actor,
  data,
  onRefresh,
  onNotify,
}) => {
  const merged = useMemo(
    () => mergeCatalogs(data.missionOverrides, data.weaponOverrides, data.outfitOverrides),
    [data.missionOverrides, data.weaponOverrides, data.outfitOverrides]
  );

  const analytics = useMemo(
    () => computeMissionAnalytics(merged.missions, data.sessions, data.missionProgress),
    [merged.missions, data.sessions, data.missionProgress]
  );

  const [drafts, setDrafts] = useState<
    Record<
      number,
      {
        code: string;
        name: string;
        subtitle: string;
        description: string;
        objectiveText: string;
        rewardCoins: number;
        difficulty: number;
        enabled: boolean;
      }
    >
  >({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const getDraft = (id: number) => {
    const existing = drafts[id];
    if (existing) return existing;
    const m = merged.missions.find((item) => item.id === id)!;
    return {
      code: m.code,
      name: m.name,
      subtitle: m.subtitle,
      description: m.description,
      objectiveText: m.objectiveText,
      rewardCoins: m.rewardCoins,
      difficulty: m.difficulty,
      enabled: m.enabled,
    };
  };

  const patchDraft = (id: number, patch: Partial<ReturnType<typeof getDraft>>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...getDraft(id), ...patch },
    }));
  };

  const handleSave = async (missionId: number) => {
    const d = getDraft(missionId);
    setSavingId(missionId);
    try {
      await adminSaveMissionOverride(actor, {
        missionId,
        code: d.code,
        name: d.name,
        subtitle: d.subtitle,
        description: d.description,
        objectiveText: d.objectiveText,
        rewardCoins: Number(d.rewardCoins) || 0,
        difficulty: Number(d.difficulty) || 1,
        enabled: d.enabled,
        updatedBy: actor.uid,
      });
      await onRefresh();
      onNotify(`Saved Mission ${missionId} (${d.name}) to live catalog.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save mission.', 'err');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-purple-900/50 bg-[#130c22] p-5">
        <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
          CAMPAIGN MISSIONS MANAGER
        </h2>
        <p className="text-xs text-stone-400">
          Enable/disable sectors, tune difficulty multipliers &amp; coin rewards, and edit briefing
          metadata live on both /home and /game-play.
        </p>
      </div>

      <div className="space-y-4">
        {merged.missions.map((m) => {
          const d = getDraft(m.id);
          const stat = analytics.find((a) => a.missionId === m.id);
          return (
            <div
              key={m.id}
              className="border border-purple-900/50 bg-[#130c22] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-950/70 pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-amber-400">
                    MISSION {m.id} · {d.code}
                  </span>
                  <span className="text-xs text-stone-400">
                    Boss: <strong className="text-red-300">{m.bossName}</strong>
                  </span>
                  {stat && (
                    <span className="font-mono text-xs text-emerald-300">
                      {stat.plays} plays · {stat.completionRate}% clear
                    </span>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={d.enabled}
                    onChange={(e) => patchDraft(m.id, { enabled: e.target.checked })}
                    className="h-4 w-4 accent-amber-500"
                  />
                  {d.enabled ? 'Enabled' : 'Disabled'}
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-stone-400">Title</span>
                  <input
                    type="text"
                    value={d.name}
                    onChange={(e) => patchDraft(m.id, { name: e.target.value })}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">Sector Subtitle</span>
                  <input
                    type="text"
                    value={d.subtitle}
                    onChange={(e) => patchDraft(m.id, { subtitle: e.target.value })}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">Reward Coins</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={d.rewardCoins}
                    onChange={(e) => patchDraft(m.id, { rewardCoins: Number(e.target.value) })}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 font-mono text-amber-300"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">Difficulty (0.5 – 4.0)</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.5}
                    max={4.0}
                    value={d.difficulty}
                    onChange={(e) => patchDraft(m.id, { difficulty: Number(e.target.value) })}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 font-mono text-stone-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-stone-400">Mission Description</span>
                  <textarea
                    rows={2}
                    value={d.description}
                    onChange={(e) => patchDraft(m.id, { description: e.target.value })}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">HUD Objective Text</span>
                  <textarea
                    rows={2}
                    value={d.objectiveText}
                    onChange={(e) => patchDraft(m.id, { objectiveText: e.target.value })}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-2 text-stone-100"
                  />
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingId === m.id}
                  onClick={() => handleSave(m.id)}
                  className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingId === m.id ? 'Saving...' : `Save Mission ${m.id}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdminWeaponsItemsView: React.FC<CatalogViewProps> = ({
  actor,
  data,
  onRefresh,
  onNotify,
}) => {
  const merged = useMemo(
    () => mergeCatalogs(data.missionOverrides, data.weaponOverrides, data.outfitOverrides),
    [data.missionOverrides, data.weaponOverrides, data.outfitOverrides]
  );

  const [weaponDrafts, setWeaponDrafts] = useState<
    Partial<
      Record<
        WeaponId,
        {
          name: string;
          shortName: string;
          role: string;
          unlockCost: number;
          upgradeCostBase: number;
          damage: number;
          requiredMission: number;
          enabled: boolean;
        }
      >
    >
  >({});

  const [outfitDrafts, setOutfitDrafts] = useState<
    Partial<
      Record<
        OutfitId,
        {
          name: string;
          description: string;
          unlockCost: number;
          requiredMission: number;
          enabled: boolean;
        }
      >
    >
  >({});

  const [savingKey, setSavingKey] = useState<string | null>(null);

  const getWeaponDraft = (id: WeaponId) => {
    const existing = weaponDrafts[id];
    if (existing) return existing;
    const w = merged.weapons[id];
    return {
      name: w.name,
      shortName: w.shortName,
      role: w.role,
      unlockCost: w.unlockCost,
      upgradeCostBase: w.upgradeCostBase,
      damage: w.damage,
      requiredMission: w.requiredMission,
      enabled: w.enabled,
    };
  };

  const getOutfitDraft = (id: OutfitId) => {
    const existing = outfitDrafts[id];
    if (existing) return existing;
    const o = merged.outfits.find((item) => item.id === id)!;
    return {
      name: o.name,
      description: o.description,
      unlockCost: o.unlockCost,
      requiredMission: o.requiredMission,
      enabled: o.enabled,
    };
  };

  return (
    <div className="space-y-6">
      {/* Weapons Catalog */}
      <section className="space-y-3">
        <div className="border border-purple-900/50 bg-[#130c22] p-5">
          <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
            ARSENAL &amp; WEAPONS CATALOG
          </h2>
          <p className="text-xs text-stone-400">
            Configure weapon availability, pricing, base damage, and mission unlock gates.
          </p>
        </div>

        <div className="space-y-3">
          {WEAPON_ORDER.map((id) => {
            const d = getWeaponDraft(id);
            return (
              <div key={id} className="border border-purple-900/50 bg-[#130c22] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs font-bold uppercase text-amber-400">
                    WEAPON ID: {id}
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={d.enabled}
                      onChange={(e) =>
                        setWeaponDrafts((prev) => ({
                          ...prev,
                          [id]: { ...d, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-amber-500"
                    />
                    {d.enabled ? 'Available in Armory' : 'Disabled'}
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-stone-400">Weapon Name</span>
                    <input
                      type="text"
                      value={d.name}
                      onChange={(e) =>
                        setWeaponDrafts((prev) => ({ ...prev, [id]: { ...d, name: e.target.value } }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Unlock Cost</span>
                    <input
                      type="number"
                      min={0}
                      value={d.unlockCost}
                      onChange={(e) =>
                        setWeaponDrafts((prev) => ({
                          ...prev,
                          [id]: { ...d, unlockCost: Number(e.target.value) },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-amber-300"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Upgrade Base</span>
                    <input
                      type="number"
                      min={10}
                      value={d.upgradeCostBase}
                      onChange={(e) =>
                        setWeaponDrafts((prev) => ({
                          ...prev,
                          [id]: { ...d, upgradeCostBase: Number(e.target.value) },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Base Damage</span>
                    <input
                      type="number"
                      min={1}
                      value={d.damage}
                      onChange={(e) =>
                        setWeaponDrafts((prev) => ({
                          ...prev,
                          [id]: { ...d, damage: Number(e.target.value) },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Req. Mission</span>
                    <select
                      value={d.requiredMission}
                      onChange={(e) =>
                        setWeaponDrafts((prev) => ({
                          ...prev,
                          [id]: { ...d, requiredMission: Number(e.target.value) },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-stone-100"
                    >
                      {[1, 2, 3, 4, 5].map((m) => (
                        <option key={m} value={m}>
                          Mission {m}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <input
                    type="text"
                    aria-label={`${d.name} role description`}
                    value={d.role}
                    onChange={(e) =>
                      setWeaponDrafts((prev) => ({ ...prev, [id]: { ...d, role: e.target.value } }))
                    }
                    className="flex-1 min-w-[220px] border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-300"
                  />
                  <button
                    type="button"
                    disabled={savingKey === `w_${id}`}
                    onClick={async () => {
                      setSavingKey(`w_${id}`);
                      try {
                        await adminSaveWeaponOverride(actor, {
                          weaponId: id,
                          ...d,
                          updatedBy: actor.uid,
                        });
                        await onRefresh();
                        onNotify(`Saved weapon settings for ${d.name}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Save failed.', 'err');
                      } finally {
                        setSavingKey(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-amber-500 px-3.5 py-1.5 font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingKey === `w_${id}` ? 'Saving...' : 'Save Weapon'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Outfits / Uniforms Catalog */}
      <section className="space-y-3">
        <div className="border border-purple-900/50 bg-[#130c22] p-5">
          <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
            KHMER TACTICAL UNIFORMS &amp; ITEMS
          </h2>
          <p className="text-xs text-stone-400">
            Control uniform availability, coin unlock cost, and required mission tier.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {merged.outfits.map((o) => {
            const d = getOutfitDraft(o.id);
            return (
              <div key={o.id} className="border border-purple-900/50 bg-[#130c22] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold uppercase text-amber-400">
                    UNIFORM: {o.id}
                  </span>
                  <label className="inline-flex items-center gap-2 font-semibold text-stone-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={d.enabled}
                      onChange={(e) =>
                        setOutfitDrafts((prev) => ({
                          ...prev,
                          [o.id]: { ...d, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-amber-500"
                    />
                    {d.enabled ? 'Enabled' : 'Disabled'}
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="space-y-1 sm:col-span-1">
                    <span className="text-stone-400">Name</span>
                    <input
                      type="text"
                      value={d.name}
                      onChange={(e) =>
                        setOutfitDrafts((prev) => ({
                          ...prev,
                          [o.id]: { ...d, name: e.target.value },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Unlock Cost</span>
                    <input
                      type="number"
                      min={0}
                      value={d.unlockCost}
                      onChange={(e) =>
                        setOutfitDrafts((prev) => ({
                          ...prev,
                          [o.id]: { ...d, unlockCost: Number(e.target.value) },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-amber-300"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Req. Mission</span>
                    <select
                      value={d.requiredMission}
                      onChange={(e) =>
                        setOutfitDrafts((prev) => ({
                          ...prev,
                          [o.id]: { ...d, requiredMission: Number(e.target.value) },
                        }))
                      }
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-stone-100"
                    >
                      {[1, 2, 3, 4, 5].map((m) => (
                        <option key={m} value={m}>
                          Mission {m}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <input
                  type="text"
                  aria-label={`${d.name} description`}
                  value={d.description}
                  onChange={(e) =>
                    setOutfitDrafts((prev) => ({
                      ...prev,
                      [o.id]: { ...d, description: e.target.value },
                    }))
                  }
                  className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-300"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingKey === `o_${o.id}`}
                    onClick={async () => {
                      setSavingKey(`o_${o.id}`);
                      try {
                        await adminSaveOutfitOverride(actor, {
                          outfitId: o.id,
                          ...d,
                          updatedBy: actor.uid,
                        });
                        await onRefresh();
                        onNotify(`Saved uniform settings for ${d.name}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Save failed.', 'err');
                      } finally {
                        setSavingKey(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-amber-500 px-3.5 py-1.5 font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingKey === `o_${o.id}` ? 'Saving...' : 'Save Uniform'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
