"use client";

import React from "react";
import {
  Coins,
  Crosshair,
  Flame,
  Heart,
  Orbit,
  Pause,
  Play,
  Radio,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  DIFFICULTY_CONFIGS,
  getModuleMeta,
  type GameHudSnapshot,
  type WeaponId,
} from "@/models/types";

interface GameHUDProps {
  hud: GameHudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface WeaponBadgeConfig {
  id: WeaponId;
  label: string;
  accentClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const WEAPON_BADGES: WeaponBadgeConfig[] = [
  {
    id: "pulse_bolt",
    label: "Tia Xung",
    accentClass: "text-cyan-400 border-cyan-500/35 bg-cyan-500/10",
    Icon: Crosshair,
  },
  {
    id: "orbit_blades",
    label: "Lưỡi Xoay",
    accentClass: "text-sky-400 border-sky-500/35 bg-sky-500/10",
    Icon: Orbit,
  },
  {
    id: "shockwave_nova",
    label: "Sóng Nova",
    accentClass: "text-indigo-400 border-indigo-500/35 bg-indigo-500/10",
    Icon: Radio,
  },
  {
    id: "chain_spark",
    label: "Tia Sét",
    accentClass: "text-teal-300 border-teal-400/35 bg-teal-400/10",
    Icon: Zap,
  },
];

export function GameHUD({
  hud,
  onTogglePause,
  onToggleMute,
}: GameHUDProps) {
  const xpPct = Math.min(
    100,
    Math.max(0, (hud.xp / Math.max(1, hud.xpToNext)) * 100)
  );
  const hpPct = Math.min(
    100,
    Math.max(0, (hud.hp / Math.max(1, hud.maxHp)) * 100)
  );

  const unlockedWeapons = WEAPON_BADGES.filter(
    (w) => (hud.weapons[w.id] ?? 0) > 0
  );
  const diffConfig = DIFFICULTY_CONFIGS[hud.difficulty];
  const activeModuleMeta = getModuleMeta(hud.equippedModule);

  const bannerToneClass =
    hud.bannerTone === "emerald"
      ? "border-emerald-500/45 bg-emerald-950/90 text-emerald-200"
      : hud.bannerTone === "rose"
        ? "border-rose-500/45 bg-rose-950/90 text-rose-200"
        : hud.bannerTone === "amber"
          ? "border-amber-500/45 bg-amber-950/90 text-amber-200"
          : "border-fuchsia-500/45 bg-purple-950/90 text-fuchsia-200";

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
      {/* Top Bar Area */}
      <div className="w-full">
        {/* Full-width XP Progress Bar */}
        <div className="relative h-2.5 w-full bg-slate-900/90 border-b border-slate-800/80 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-sky-400 transition-[width] duration-150 ease-out shadow-[0_0_12px_rgba(34,211,238,0.65)]"
            style={{ width: `${xpPct}%` }}
          />
        </div>

        {/* Main HUD Row */}
        <div className="flex items-start justify-between gap-2 px-3 sm:px-5 pt-3">
          {/* Top-Left: Level, HP, Difficulty & Enemy Level Scaling */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-slate-950/75 px-3 py-1.5 backdrop-blur-md shadow-lg">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  LV
                </span>
                <span className="font-mono text-base font-bold text-white tabular-nums">
                  {hud.level}
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-800/90 bg-slate-950/75 px-3 py-1.5 backdrop-blur-md">
                <Heart className="h-4 w-4 text-rose-400 fill-rose-500/30" />
                <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      hpPct > 50
                        ? "bg-emerald-400"
                        : hpPct > 25
                          ? "bg-amber-400"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
            </div>

            {/* Difficulty + Enemy Level Scaling Pills */}
            <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span
                className={`px-2 py-0.5 rounded-md border font-semibold backdrop-blur-md ${diffConfig.accentClass}`}
              >
                {diffConfig.label}
              </span>
              {hud.enemyHpBonusPct > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-500/30 bg-slate-950/75 text-rose-300 backdrop-blur-md">
                  <Flame className="w-3 h-3 text-rose-400" />
                  Quái +{hud.enemyHpBonusPct}% HP / +{hud.enemyDmgBonusPct}% ST
                </span>
              )}
              {hud.secretRelicCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-fuchsia-500/40 bg-purple-950/80 text-fuchsia-200 backdrop-blur-md">
                  <Sparkles className="w-3 h-3 text-fuchsia-400" />
                  Cổ Vật ×{hud.secretRelicCount}
                </span>
              )}
              {activeModuleMeta && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border backdrop-blur-md ${activeModuleMeta.accentBadge}`}
                >
                  <Radio className="w-3 h-3" />
                  {activeModuleMeta.shortLabel}
                </span>
              )}
              {hud.xpBoostActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/45 bg-emerald-950/80 text-emerald-200 backdrop-blur-md">
                  <Zap className="w-3 h-3 text-emerald-400" />
                  2× XP
                </span>
              )}
            </div>
          </div>

          {/* Top-Center: Survival Timer, Score & 5-Min Portal Countdown */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-1.5 backdrop-blur-md shadow-lg text-center">
              <div className="font-mono text-xl sm:text-2xl font-bold tracking-wider text-white tabular-nums leading-none">
                {formatTime(hud.elapsedSeconds)}
              </div>
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-slate-400">
                <span>Điểm</span>
                <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                  {hud.score.toLocaleString("vi-VN")}
                </span>
              </div>
            </div>

            {/* Hidden Boss Portal Timer / Status */}
            {hud.inSecretArena ? (
              <div className="rounded-full border border-fuchsia-500/50 bg-purple-950/85 px-3 py-0.5 text-[11px] font-mono font-bold text-fuchsia-200 backdrop-blur-md">
                KHÔNG GIAN KÍN • ĐẤU BOSS ẨN
              </div>
            ) : hud.portalActive ? (
              <div className="rounded-full border border-fuchsia-400/70 bg-purple-950/90 px-3 py-0.5 text-[11px] font-mono font-bold text-fuchsia-200 animate-pulse backdrop-blur-md">
                CỔNG BOSS ẨN ĐANG MỞ ({hud.portalTimeLeft}s)
              </div>
            ) : (
              <div className="rounded-full border border-slate-800 bg-slate-950/70 px-2.5 py-0.5 text-[10px] font-mono text-slate-400 backdrop-blur-md">
                Cổng Boss ẩn sau: {formatTime(hud.nextPortalInSeconds)}
              </div>
            )}
          </div>

          {/* Top-Right: Kills, Gold, Mute & Pause Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden md:flex items-center gap-3 rounded-xl border border-slate-800/90 bg-slate-950/75 px-3 py-1.5 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-slate-200">
                <Skull className="h-4 w-4 text-rose-400" />
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {hud.kills}
                </span>
              </div>
              <div className="h-3.5 w-px bg-slate-800" />
              <div className="flex items-center gap-1.5 text-amber-300">
                <Coins className="h-4 w-4 text-amber-400" />
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {hud.goldEarned}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              title={hud.muted ? "Bật âm thanh (M)" : "Tắt âm thanh (M)"}
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/80 text-slate-200 backdrop-blur-md transition hover:border-cyan-500/60 hover:text-cyan-300 active:scale-95"
            >
              {hud.muted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-cyan-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              title={hud.phase === "paused" ? "Tiếp tục (Esc)" : "Tạm dừng (Esc)"}
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/80 text-slate-200 backdrop-blur-md transition hover:border-cyan-500/60 hover:text-cyan-300 active:scale-95"
            >
              {hud.phase === "paused" ? (
                <Play className="h-4 w-4 text-emerald-400" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile compact Kills & Gold strip */}
        <div className="mt-2 flex md:hidden justify-end px-3">
          <div className="flex items-center gap-3 rounded-lg border border-slate-800/80 bg-slate-950/70 px-2.5 py-1 text-xs backdrop-blur-md">
            <span className="flex items-center gap-1 text-slate-200 font-mono">
              <Skull className="h-3.5 w-3.5 text-rose-400" />
              {hud.kills}
            </span>
            <span className="flex items-center gap-1 text-amber-300 font-mono">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              {hud.goldEarned}
            </span>
          </div>
        </div>

        {/* Hidden Boss HP Banner (Inside Closed Secret Arena) */}
        {hud.secretBossActive && (
          <div className="mx-auto mt-3 w-full max-w-lg px-4">
            <div className="rounded-xl border border-fuchsia-500/50 bg-purple-950/90 px-4 py-2.5 backdrop-blur-md shadow-[0_0_28px_rgba(192,132,252,0.35)]">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-fuchsia-300">
                  <Sparkles className="h-3.5 w-3.5 text-fuchsia-400 animate-pulse" />
                  BOSS ẨN: HƯ KHÔNG VƯƠNG (KHÔNG GIAN KÍN)
                </span>
                <span className="font-mono text-fuchsia-100 tabular-nums">
                  {Math.ceil(hud.secretBossHpRatio * 100)}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-400 transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.secretBossHpRatio * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Regular 60s Boss Active HP Banner */}
        {hud.bossActive && !hud.secretBossActive && (
          <div className="mx-auto mt-3 w-full max-w-md px-4">
            <div className="rounded-xl border border-amber-500/40 bg-slate-950/85 px-3.5 py-2 backdrop-blur-md shadow-[0_0_24px_rgba(245,158,11,0.2)]">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-amber-400">
                  <Skull className="h-3.5 w-3.5 text-rose-500 animate-pulse" />
                  APEX HEXAGON BOSS
                </span>
                <span className="font-mono text-amber-200 tabular-nums">
                  {Math.ceil(hud.bossHpRatio * 100)}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, hud.bossHpRatio * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Event Banner (Portal open, Hidden Reward, Ejected at 30% HP) */}
        {hud.bannerMessage && (
          <div className="mx-auto mt-2.5 w-full max-w-2xl px-4">
            <div
              className={`rounded-xl border px-4 py-2 text-center text-xs sm:text-sm font-semibold backdrop-blur-md shadow-xl ${bannerToneClass}`}
            >
              {hud.bannerMessage}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Area: Active Weapons & Early Controls Hint */}
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 sm:px-5 pb-4">
        <div className="flex flex-col gap-2">
          {hud.phase === "playing" && hud.elapsedSeconds < 10 && (
            <>
              <div className="inline-flex sm:hidden w-fit items-center gap-1.5 rounded-lg border border-cyan-500/25 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-md whitespace-nowrap">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  Chạm & kéo
                </span>
                <span>để di chuyển • Boss ẩn mỗi 5p</span>
              </div>
              <div className="hidden sm:inline-flex w-fit items-center gap-2 rounded-lg border border-cyan-500/25 bg-slate-950/75 px-3 py-1.5 text-xs text-slate-300 backdrop-blur-md">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-300 whitespace-nowrap">
                  WASD
                </span>
                <span>hoặc</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-300 whitespace-nowrap">
                  Phím mũi tên
                </span>
                <span className="text-slate-400">
                  để di chuyển • Cổng Boss ẩn mở mỗi 5 phút
                </span>
              </div>
            </>
          )}

          {/* Active Weapon Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {unlockedWeapons.map(({ id, label, accentClass, Icon }) => {
              const level = hud.weapons[id];
              return (
                <div
                  key={id}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 backdrop-blur-md ${accentClass}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-semibold text-slate-100">
                    {label}
                  </span>
                  <span className="rounded-md bg-slate-950/70 px-1.5 py-0.5 font-mono text-[11px] font-bold">
                    Lv.{level}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
