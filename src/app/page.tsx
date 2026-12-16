"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Info, Keyboard, Play, Trophy } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function HomePage() {
  const { supabaseReady } = useAuth();

  return (
    <div className="relative flex-1 overflow-hidden">
      {/* Subtle Minimalist Geometric Background Grid & Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(34,211,238,0.12),transparent_55%),radial-gradient(circle_at_85%_35%,rgba(16,185,129,0.07),transparent_45%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 10%, black 40%, transparent 100%)",
        }}
      />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        {/* Non-intrusive Guest / Supabase Setup Notice */}
        {!supabaseReady && (
          <div className="rounded-xl border border-slate-800 bg-surface/90 backdrop-blur px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 text-sm text-slate-300">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5 sm:mt-0" />
              <p>
                <span className="font-semibold text-slate-100">
                  Chế độ Khách:
                </span>{" "}
                Chơi thử ngay hoặc cấu hình{" "}
                <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                  .env.local
                </code>{" "}
                để bật Đăng nhập, Bảng xếp hạng và Cửa hàng.
              </p>
            </div>
            <Link
              href="/auth"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 shrink-0 inline-flex items-center gap-1"
            >
              <span>Hướng dẫn</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Minimalist Hero Section */}
        <section className="text-center max-w-xl mx-auto space-y-6 pt-2">
          {/* Geometric Animated Emblem */}
          <div className="flex justify-center">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-cyan-500/15 blur-2xl" />
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full relative"
                fill="none"
                aria-hidden="true"
              >
                <g className="origin-center animate-[spin_24s_linear_infinite]">
                  <polygon
                    points="60,8 105,34 105,86 60,112 15,86 15,34"
                    stroke="#334155"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                </g>
                <polygon
                  points="60,22 98,60 60,98 22,60"
                  stroke="#22d3ee"
                  strokeWidth="2"
                  fill="rgba(34,211,238,0.06)"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="24"
                  stroke="#10b981"
                  strokeWidth="1.5"
                  strokeOpacity="0.6"
                />
                <circle cx="60" cy="36" r="3.5" fill="#10b981" />
                <circle cx="84" cy="60" r="3" fill="#f59e0b" />
                <circle cx="36" cy="60" r="3" fill="#a855f7" />
                <circle
                  cx="60"
                  cy="60"
                  r="11"
                  fill="#22d3ee"
                  className="animate-pulse"
                />
                <circle cx="60" cy="60" r="5" fill="#0b1120" />
              </svg>
            </div>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-50">
            Geo<span className="text-cyan-400">Survivor</span>
          </h1>

          {/* Only 2 Clean CTAs: Chơi ngay & Bảng xếp hạng */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href="/play"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-base transition-all shadow-[0_0_28px_-6px_rgba(34,211,238,0.75)] hover:scale-[1.02]"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>Chơi ngay</span>
            </Link>

            <Link
              href="/leaderboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-surface hover:bg-panel border border-slate-800 hover:border-slate-700 text-slate-200 font-semibold text-sm transition-colors"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Bảng xếp hạng</span>
            </Link>
          </div>
        </section>

        {/* Controls & Characters / Enemies Guide */}
        <section
          aria-label="Điều khiển nhanh và Nhân vật, Quái vật"
          className="rounded-2xl bg-surface/85 border border-slate-800 p-6 sm:p-7"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Controls Column */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400">
                  <Keyboard className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-100">
                  Điều khiển nhanh
                </h2>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
                  <span className="text-slate-300">Di chuyển</span>
                  <div className="flex items-center gap-1 font-mono text-xs">
                    <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-cyan-300">
                      WASD
                    </kbd>
                    <span className="text-slate-600">/</span>
                    <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-cyan-300">
                      ↑↓←→
                    </kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
                  <span className="text-slate-300">Tạm dừng / Tiếp tục</span>
                  <div className="flex items-center gap-1 font-mono text-xs">
                    <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200">
                      Esc
                    </kbd>
                    <span className="text-slate-600">/</span>
                    <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200">
                      P
                    </kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
                  <span className="text-slate-300">Chọn kỹ năng lên cấp</span>
                  <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 font-mono text-xs text-emerald-300">
                    1 / 2 / 3
                  </kbd>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
                  <span className="text-slate-300">Bật / Tắt âm thanh</span>
                  <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 font-mono text-xs text-slate-200">
                    M
                  </kbd>
                </div>
              </div>
            </div>

            {/* Characters & Enemies Column (renamed cleanly) */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-bold text-slate-100 leading-8">
                Nhân vật &amp; Quái vật
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Player: Cyan Circle */}
                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-obsidian border border-slate-800/90">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
                      <circle
                        cx="16"
                        cy="16"
                        r="10"
                        fill="#22d3ee"
                        stroke="#cffafe"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cyan-300">
                      Người chơi
                    </p>
                    <p className="text-xs text-slate-400">
                      Tự động bắn mục tiêu gần nhất
                    </p>
                  </div>
                </div>

                {/* Swarmer: Red Triangle */}
                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-obsidian border border-slate-800/90">
                  <div className="w-10 h-10 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
                      <polygon
                        points="16,5 27,25 5,25"
                        fill="#f43f5e"
                        stroke="#fecdd3"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-rose-400">
                      Swarmer
                    </p>
                    <p className="text-xs text-slate-400">
                      Chạy nhanh, đi theo bầy đàn
                    </p>
                  </div>
                </div>

                {/* Brute: Orange Square */}
                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-obsidian border border-slate-800/90">
                  <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
                      <rect
                        x="6"
                        y="6"
                        width="20"
                        height="20"
                        rx="2"
                        fill="#f97316"
                        stroke="#fed7aa"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-orange-400">
                      Brute
                    </p>
                    <p className="text-xs text-slate-400">
                      Máu dày, sát thương lớn
                    </p>
                  </div>
                </div>

                {/* Dasher: Purple Diamond */}
                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-obsidian border border-slate-800/90">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
                      <polygon
                        points="16,4 28,16 16,28 4,16"
                        fill="#a855f7"
                        stroke="#e9d5ff"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-purple-400">
                      Dasher
                    </p>
                    <p className="text-xs text-slate-400">
                      Lao nhanh bất ngờ theo đợt
                    </p>
                  </div>
                </div>

                {/* Boss: Hexagon */}
                <div className="sm:col-span-2 flex items-center gap-3.5 p-3 rounded-xl bg-obsidian border border-amber-500/25">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
                      <polygon
                        points="16,3 27,9.5 27,22.5 16,29 5,22.5 5,9.5"
                        fill="#f59e0b"
                        stroke="#fef08a"
                        strokeWidth="1.75"
                      />
                      <circle cx="16" cy="16" r="4" fill="#0b1120" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-300">
                      Boss
                    </p>
                    <p className="text-xs text-slate-400">
                      Xuất hiện mỗi 60 giây — Hạ gục để nhận nhiều XP &amp; Vàng
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
