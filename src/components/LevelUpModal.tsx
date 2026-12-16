"use client";

import React from "react";
import {
  Crosshair,
  Flame,
  Gauge,
  Heart,
  Magnet,
  Orbit,
  Radio,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import type { PassiveId, UpgradeOption, WeaponId } from "@/models/types";

interface LevelUpModalProps {
  level: number;
  options: UpgradeOption[];
  onSelect: (option: UpgradeOption) => void;
}

function getUpgradeIcon(
  key: WeaponId | PassiveId
): React.ComponentType<{ className?: string; style?: React.CSSProperties }> {
  switch (key) {
    case "pulse_bolt":
      return Crosshair;
    case "orbit_blades":
      return Orbit;
    case "shockwave_nova":
      return Radio;
    case "chain_spark":
      return Zap;
    case "might":
      return Flame;
    case "haste":
      return Gauge;
    case "magnet":
      return Magnet;
    case "cooldown":
      return Timer;
    case "vitality":
      return Heart;
  }
}

export function LevelUpModal({ level, options, onSelect }: LevelUpModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Lên Cấp {level}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Chọn nâng cấp sức mạnh
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Nhấp chọn một thẻ bên dưới hoặc nhấn nhanh phím{" "}
            <span className="font-mono text-cyan-300">1</span>,{" "}
            <span className="font-mono text-cyan-300">2</span>,{" "}
            <span className="font-mono text-cyan-300">3</span>
          </p>
        </div>

        {/* 3 Upgrade Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {options.map((option, index) => {
            const Icon = getUpgradeIcon(option.key);
            const isNewWeapon =
              option.kind === "weapon" && option.nextLevel === 1;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelect(option)}
                className="group relative flex flex-col items-start justify-between rounded-xl border border-slate-700/80 bg-slate-950/80 p-4 text-left transition-all duration-150 hover:-translate-y-1 hover:border-cyan-400/70 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
              >
                {/* Top Row: Tag & Shortcut Badge */}
                <div className="mb-3 flex w-full items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                      option.kind === "weapon"
                        ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                        : "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                    }`}
                  >
                    {option.kind === "weapon" ? "Vũ khí" : "Nội tại"}
                  </span>

                  <span className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-900 font-mono text-xs font-bold text-slate-300 transition group-hover:border-cyan-400/70 group-hover:text-cyan-300">
                    {index + 1}
                  </span>
                </div>

                {/* Icon + Title + Level Badge */}
                <div className="w-full">
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 transition group-hover:scale-105"
                      style={{
                        boxShadow: `0 0 20px ${option.accent}26`,
                        borderColor: `${option.accent}55`,
                      }}
                    >
                      <Icon
                        className="h-5 w-5"
                        style={{ color: option.accent }}
                      />
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                        isNewWeapon
                          ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                          : "bg-slate-800 text-slate-200 border border-slate-700"
                      }`}
                    >
                      {isNewWeapon ? "MỚI!" : `Lv.${option.nextLevel}`}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white transition group-hover:text-cyan-200">
                    {option.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {option.description}
                  </p>
                </div>

                {/* Bottom subtle accent bar */}
                <div
                  className="mt-4 h-1 w-full rounded-full opacity-55 transition group-hover:opacity-100"
                  style={{ backgroundColor: option.accent }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
