"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Crown,
  Gamepad2,
  Medal,
  RefreshCw,
  Skull,
  Terminal,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { fetchLeaderboard } from "@/models/repositories/leaderboardRepository";
import type { LeaderboardEntry, LeaderboardSortBy } from "@/models/types";

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatPlayedAt(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "—";
  }
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center gap-1 min-w-[2.25rem] px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono text-xs font-bold shadow-[0_0_12px_-4px_rgba(251,191,36,0.7)]">
        <Crown className="w-3.5 h-3.5 text-amber-400" />
        <span>1</span>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center gap-1 min-w-[2.25rem] px-2 py-1 rounded-lg bg-slate-300/10 border border-slate-300/35 text-slate-200 font-mono text-xs font-bold">
        <Medal className="w-3.5 h-3.5 text-slate-300" />
        <span>2</span>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center gap-1 min-w-[2.25rem] px-2 py-1 rounded-lg bg-orange-500/15 border border-orange-400/35 text-orange-300 font-mono text-xs font-bold">
        <Medal className="w-3.5 h-3.5 text-orange-400" />
        <span>3</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center min-w-[2.25rem] px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 font-mono text-xs font-semibold">
      #{rank}
    </span>
  );
}

export default function LeaderboardPage() {
  const { user, firebaseReady } = useAuth();

  const [sortBy, setSortBy] = useState<LeaderboardSortBy>("score");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(firebaseReady);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(
    async (sort: LeaderboardSortBy) => {
      if (!firebaseReady) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await fetchLeaderboard(sort, 50);
        setEntries(data);
      } catch (err) {
        console.error("[LeaderboardPage] Lỗi tải bảng xếp hạng:", err);
        setError("Không thể tải bảng xếp hạng. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    },
    [firebaseReady]
  );

  useEffect(() => {
    void loadLeaderboard(sortBy);
  }, [sortBy, loadLeaderboard]);

  return (
    <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
            <Trophy className="w-3.5 h-3.5" />
            <span>Top 50 Chiến Binh Toàn Cầu</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-100">
            Bảng Xếp Hạng
          </h1>
          <p className="text-sm text-slate-400">
            Vinh danh những người chơi có điểm số cao nhất và thời gian sinh tồn
            bền bỉ nhất.
          </p>
        </div>

        {/* Sort Tabs & Refresh */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Sắp xếp bảng xếp hạng"
            className="inline-flex p-1 rounded-xl bg-surface border border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sortBy === "score"}
              onClick={() => setSortBy("score")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                sortBy === "score"
                  ? "bg-panel text-cyan-300 border border-slate-700 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Điểm cao nhất</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={sortBy === "survival_seconds"}
              onClick={() => setSortBy("survival_seconds")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                sortBy === "survival_seconds"
                  ? "bg-panel text-cyan-300 border border-slate-700 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Sinh tồn lâu nhất</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadLeaderboard(sortBy)}
            disabled={loading || !firebaseReady}
            aria-label="Làm mới bảng xếp hạng"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface hover:bg-panel border border-slate-800 hover:border-slate-700 text-slate-300 text-xs sm:text-sm font-medium transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin text-cyan-400" : ""}`}
            />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>
      </div>

      {/* Firebase Not Configured State */}
      {!firebaseReady ? (
        <div className="rounded-2xl bg-surface border border-slate-800 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
            <Terminal className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-bold text-slate-100">
              Bảng xếp hạng yêu cầu kết nối Firebase
            </h2>
            <p className="text-sm text-slate-400">
              Hiện dự án đang chạy ở Chế độ Khách (chưa cấu hình{" "}
              <code className="font-mono text-xs text-cyan-300">.env.local</code>
              ). Hãy thiết lập Firebase để lưu và xem bảng xếp hạng toàn cầu.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/play"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Chơi ở Chế độ Khách</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-obsidian hover:bg-slate-900 border border-slate-800 text-slate-300 font-medium text-sm transition-colors"
            >
              Xem hướng dẫn cấu hình
            </Link>
          </div>
        </div>
      ) : (
        /* Leaderboard Table Container */
        <div className="rounded-2xl bg-surface border border-slate-800 overflow-hidden shadow-xl">
          {error ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-rose-400">{error}</p>
              <button
                type="button"
                onClick={() => void loadLeaderboard(sortBy)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-panel hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : loading ? (
            /* Loading Skeleton */
            <div className="p-4 sm:p-6 space-y-3" aria-busy="true">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-12 rounded-xl bg-slate-800/50 animate-pulse flex items-center justify-between px-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-6 rounded bg-slate-700/70" />
                    <div className="w-32 h-4 rounded bg-slate-700/70" />
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-4 rounded bg-slate-700/70" />
                    <div className="w-14 h-4 rounded bg-slate-700/70 hidden sm:block" />
                    <div className="w-20 h-4 rounded bg-slate-700/70 hidden md:block" />
                  </div>
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            /* Empty State */
            <div className="p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mx-auto">
                <Trophy className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-slate-200">
                  Chưa có lượt chơi nào — Hãy là người đầu tiên!
                </p>
                <p className="text-sm text-slate-400">
                  Đăng nhập và hoàn thành một trận đấu để ghi tên bạn vào Top 1.
                </p>
              </div>
              <Link
                href="/play"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Chơi ngay</span>
              </Link>
            </div>
          ) : (
            /* Responsive Mobile Cards + Desktop Table */
            <>
              {/* Mobile Cards (< md) — Zero horizontal overflow */}
              <div className="md:hidden divide-y divide-slate-800/70">
                {entries.map((entry) => {
                  const isCurrentUser = Boolean(
                    user && entry.user_id === user.uid
                  );
                  const isTopThree = entry.rank <= 3;

                  return (
                    <div
                      key={entry.id}
                      className={`p-3.5 space-y-2.5 transition-colors ${
                        isCurrentUser
                          ? "bg-cyan-500/10 border-l-2 border-cyan-400"
                          : isTopThree
                            ? "bg-amber-500/5"
                            : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <RankBadge rank={entry.rank} />
                          <span
                            className={`font-semibold text-sm truncate ${
                              isCurrentUser
                                ? "text-cyan-300"
                                : entry.rank === 1
                                  ? "text-amber-300"
                                  : "text-slate-100"
                            }`}
                          >
                            {entry.username}
                          </span>
                          {isCurrentUser && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/30 text-[10px] font-mono uppercase text-cyan-300 shrink-0">
                              Bạn
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-sm text-cyan-300 whitespace-nowrap shrink-0">
                          {entry.score.toLocaleString("vi-VN")} đ
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                        <div className="flex items-center gap-3">
                          <span
                            className={
                              sortBy === "survival_seconds"
                                ? "text-emerald-300 font-bold"
                                : "text-slate-300"
                            }
                          >
                            {formatDuration(entry.survival_seconds)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-300">
                            <Skull className="w-3 h-3 text-rose-400/80" />
                            {entry.kills.toLocaleString("vi-VN")}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-obsidian border border-slate-800 text-[11px] text-slate-300">
                            Lv.{entry.level_reached}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {formatPlayedAt(entry.played_at)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-obsidian/70 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      <th className="py-3.5 px-4 w-20">Hạng</th>
                      <th className="py-3.5 px-4">Người chơi</th>
                      <th className="py-3.5 px-4 text-right">Điểm số</th>
                      <th className="py-3.5 px-4 text-right">Thời gian sống</th>
                      <th className="py-3.5 px-4 text-right">Quái tiêu diệt</th>
                      <th className="py-3.5 px-4 text-center">Cấp độ</th>
                      <th className="py-3.5 px-4 text-right">Ngày chơi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {entries.map((entry) => {
                      const isCurrentUser = Boolean(
                        user && entry.user_id === user.uid
                      );
                      const isTopThree = entry.rank <= 3;

                      return (
                        <tr
                          key={entry.id}
                          className={`transition-colors ${
                            isCurrentUser
                              ? "bg-cyan-500/10 hover:bg-cyan-500/15"
                              : isTopThree
                                ? "bg-amber-500/5 hover:bg-amber-500/10"
                                : "hover:bg-panel/60"
                          }`}
                        >
                          <td
                            className={`py-3.5 px-4 whitespace-nowrap ${
                              isCurrentUser ? "border-l-2 border-cyan-400" : ""
                            }`}
                          >
                            <RankBadge rank={entry.rank} />
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-semibold ${
                                  isCurrentUser
                                    ? "text-cyan-300"
                                    : entry.rank === 1
                                      ? "text-amber-300"
                                      : "text-slate-100"
                                }`}
                              >
                                {entry.username}
                              </span>
                              {isCurrentUser && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/30 text-[10px] font-mono uppercase text-cyan-300">
                                  Bạn
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-slate-100">
                            <span
                              className={
                                sortBy === "score"
                                  ? "text-cyan-300"
                                  : "text-slate-200"
                              }
                            >
                              {entry.score.toLocaleString("vi-VN")}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono">
                            <span
                              className={
                                sortBy === "survival_seconds"
                                  ? "text-emerald-300 font-bold"
                                  : "text-slate-300"
                              }
                            >
                              {formatDuration(entry.survival_seconds)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono text-slate-300">
                            <span className="inline-flex items-center justify-end gap-1.5">
                              <Skull className="w-3.5 h-3.5 text-rose-400/80" />
                              <span>{entry.kills.toLocaleString("vi-VN")}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-obsidian border border-slate-800 font-mono text-xs text-slate-300">
                              Lv.{entry.level_reached}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs font-mono text-slate-500">
                            {formatPlayedAt(entry.played_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
