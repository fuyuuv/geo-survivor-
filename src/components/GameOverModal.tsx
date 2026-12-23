"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Loader2,
  LogIn,
  RotateCcw,
  ShoppingBag,
  Skull,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { GameRunSummary } from "@/models/types";

export type SaveRunStatus =
  | { state: "idle" }
  | { state: "saving" }
  | { state: "saved"; newGold?: number }
  | { state: "guest" }
  | { state: "error"; message: string };

interface GameOverModalProps {
  summary: GameRunSummary;
  saveStatus: SaveRunStatus;
  onRetrySave: () => void;
  onPlayAgain: () => void;
}

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function GameOverModal({
  summary,
  saveStatus,
  onRetrySave,
  onPlayAgain,
}: GameOverModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900/95 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-2.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/15 text-rose-400">
            <Skull className="h-6 w-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Trận Đấu Kết Thúc
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Tổng kết thành tích sinh tồn của bạn
          </p>
        </div>

        {/* Stats Grid */}
        <div className="mb-5 grid grid-cols-2 gap-3">
          <div className="col-span-2 flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Award className="h-5 w-5 text-cyan-400" />
              <span className="text-sm font-medium text-slate-200">
                Tổng điểm
              </span>
            </div>
            <span className="font-mono text-2xl font-bold text-cyan-300 tabular-nums">
              {summary.score.toLocaleString("vi-VN")}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              Thời gian sống sót
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
              {formatTime(summary.survival_seconds)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Skull className="h-3.5 w-3.5 text-rose-400" />
              Quái đã tiêu diệt
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
              {summary.kills.toLocaleString("vi-VN")}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              Cấp độ đạt được
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
              Lv.{summary.level_reached}
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-amber-200/80">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              Vàng nhận được
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
              +{summary.gold_earned.toLocaleString("vi-VN")} G
            </div>
          </div>
        </div>

        {/* Save Status Banner */}
        <div className="mb-6">
          {saveStatus.state === "saving" && (
            <div className="flex items-center gap-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs sm:text-sm text-cyan-200">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
              <span>Đang lưu kết quả và cộng Vàng vào tài khoản...</span>
            </div>
          )}

          {saveStatus.state === "saved" && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Đã lưu lên bảng xếp hạng!</span>
              </div>
              {typeof saveStatus.newGold === "number" && (
                <span className="font-mono text-xs font-bold text-amber-300">
                  Tổng: {saveStatus.newGold.toLocaleString("vi-VN")} G
                </span>
              )}
            </div>
          )}

          {saveStatus.state === "guest" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <span>
                Đăng nhập để lưu điểm lên Bảng xếp hạng và tích lũy Vàng mua
                nâng cấp vĩnh viễn.
              </span>
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <LogIn className="h-3.5 w-3.5" />
                Đăng nhập
              </Link>
            </div>
          )}

          {saveStatus.state === "error" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{saveStatus.message}</span>
              </div>
              <button
                type="button"
                onClick={onRetrySave}
                className="shrink-0 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-100 transition hover:bg-rose-500/30"
              >
                Thử lưu lại
              </button>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(6,182,212,0.35)] transition hover:bg-cyan-400 active:scale-[0.99]"
          >
            <RotateCcw className="h-4 w-4" />
            Chơi lại
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/shop"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-amber-500/60 hover:text-amber-300"
            >
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              Cửa hàng
            </Link>

            <Link
              href="/leaderboard"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/60 hover:text-cyan-300"
            >
              <Trophy className="h-4 w-4 text-cyan-400" />
              Bảng xếp hạng
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
