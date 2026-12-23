"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Gem,
  Info,
  Keyboard,
  Package,
  Play,
  ShoppingBag,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { fetchPublishedItems } from "@/models/repositories/itemRepository";
import {
  priceVndToGems,
  type ItemCategory,
  type StoreItem,
} from "@/models/types";

const CATEGORY_STYLES: Record<
  ItemCategory,
  { badge: string; glow: string; stroke: string; accent: string; fill: string }
> = {
  "Gói Vàng": {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    glow: "from-amber-500/20 via-amber-500/5 to-transparent",
    stroke: "#f59e0b",
    accent: "#fef08a",
    fill: "rgba(245, 158, 11, 0.14)",
  },
  "Skin Hình Học": {
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    glow: "from-cyan-500/20 via-cyan-500/5 to-transparent",
    stroke: "#22d3ee",
    accent: "#cffafe",
    fill: "rgba(34, 211, 238, 0.14)",
  },
  "Vũ Khí Đặc Biệt": {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    glow: "from-rose-500/20 via-rose-500/5 to-transparent",
    stroke: "#f43f5e",
    accent: "#fecdd3",
    fill: "rgba(244, 63, 94, 0.14)",
  },
  "Thẻ Tăng Sức Mạnh": {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    glow: "from-emerald-500/20 via-emerald-500/5 to-transparent",
    stroke: "#10b981",
    accent: "#a7f3d0",
    fill: "rgba(16, 185, 129, 0.14)",
  },
};

function FeaturedItemVisual({ item }: { item: StoreItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const style =
    CATEGORY_STYLES[item.category] ?? CATEGORY_STYLES["Skin Hình Học"];
  const hasImage = Boolean(item.imageUrl?.trim()) && !imgFailed;

  if (hasImage) {
    return (
      <div className="relative h-36 w-full overflow-hidden bg-obsidian border-b border-slate-800/80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imageUrl}
          alt={item.title}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div className="relative h-36 w-full overflow-hidden bg-obsidian border-b border-slate-800/80 flex items-center justify-center">
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-br ${style.glow}`}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <svg
        viewBox="0 0 120 120"
        className="relative w-20 h-20 transition-transform duration-300 group-hover:scale-110"
        fill="none"
        aria-hidden="true"
      >
        {item.category === "Gói Vàng" && (
          <>
            <polygon
              points="60,12 102,36 102,84 60,108 18,84 18,36"
              stroke={style.stroke}
              strokeWidth="2"
              fill={style.fill}
            />
            <polygon
              points="60,28 88,44 88,76 60,92 32,76 32,44"
              stroke={style.accent}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <circle cx="60" cy="60" r="14" fill={style.stroke} />
            <circle cx="60" cy="60" r="6" fill="#0b1120" />
          </>
        )}
        {item.category === "Skin Hình Học" && (
          <>
            <polygon
              points="60,10 110,60 60,110 10,60"
              stroke={style.stroke}
              strokeWidth="2"
              fill={style.fill}
            />
            <rect
              x="34"
              y="34"
              width="52"
              height="52"
              rx="6"
              stroke={style.accent}
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <circle cx="60" cy="60" r="13" fill={style.stroke} />
            <circle cx="60" cy="60" r="5" fill="#0b1120" />
          </>
        )}
        {item.category === "Vũ Khí Đặc Biệt" && (
          <>
            <circle
              cx="60"
              cy="60"
              r="44"
              stroke={style.stroke}
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <polygon
              points="60,14 96,88 24,88"
              stroke={style.stroke}
              strokeWidth="2"
              fill={style.fill}
            />
            <polygon
              points="60,104 90,42 30,42"
              stroke={style.accent}
              strokeWidth="1.25"
              strokeOpacity="0.7"
            />
            <circle cx="60" cy="62" r="9" fill={style.stroke} />
          </>
        )}
        {item.category === "Thẻ Tăng Sức Mạnh" && (
          <>
            <rect
              x="22"
              y="14"
              width="76"
              height="92"
              rx="10"
              stroke={style.stroke}
              strokeWidth="2"
              fill={style.fill}
            />
            <polyline
              points="40,74 60,52 80,74"
              stroke={style.accent}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="40,56 60,34 80,56"
              stroke={style.stroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="44"
              y1="88"
              x2="76"
              y2="88"
              stroke={style.stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}

export default function HomePage() {
  const { firebaseReady } = useAuth();
  const [featuredItems, setFeaturedItems] = useState<StoreItem[]>([]);
  const [loadingItems, setLoadingItems] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function loadFeatured() {
      if (!firebaseReady) {
        if (active) {
          setFeaturedItems([]);
          setLoadingItems(false);
        }
        return;
      }

      setLoadingItems(true);
      try {
        const items = await fetchPublishedItems();
        if (active) {
          setFeaturedItems(items.slice(0, 4));
        }
      } catch (err) {
        console.error("[HomePage] Lỗi tải vật phẩm nổi bật:", err);
        if (active) {
          setFeaturedItems([]);
        }
      } finally {
        if (active) {
          setLoadingItems(false);
        }
      }
    }

    loadFeatured();
    return () => {
      active = false;
    };
  }, [firebaseReady]);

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

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {/* Non-intrusive Firebase Setup Notice */}
        {!firebaseReady && (
          <div className="rounded-xl border border-slate-800 bg-surface/90 backdrop-blur px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 text-sm text-slate-300">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5 sm:mt-0" />
              <p>
                <span className="font-semibold text-slate-100">
                  Chế độ Khách:
                </span>{" "}
                Chơi thử ngay hoặc cấu hình Firebase trong{" "}
                <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                  .env.local
                </code>{" "}
                để bật Đăng nhập, Cửa hàng vật phẩm và Bảng xếp hạng.
              </p>
            </div>
            <Link
              href="/login"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 shrink-0 inline-flex items-center gap-1"
            >
              <span>Đăng nhập</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Minimalist Hero Section */}
        <section className="text-center max-w-2xl mx-auto space-y-6 pt-2">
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

          <div className="space-y-2.5">
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-50">
              Geo<span className="text-cyan-400">Survivor</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-lg mx-auto">
              Đấu trường sinh tồn hình học tối giản kết hợp cửa hàng vật phẩm,
              nâng cấp vĩnh viễn và bảng xếp hạng trực tuyến.
            </p>
          </div>

          {/* 3 Clean CTAs: Chơi ngay, Khám phá vật phẩm, Bảng xếp hạng */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href="/play"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-base transition-all shadow-[0_0_28px_-6px_rgba(34,211,238,0.75)] hover:scale-[1.02]"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>Chơi ngay</span>
            </Link>

            <Link
              href="/explore"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-surface hover:bg-panel border border-emerald-500/30 hover:border-emerald-400/50 text-emerald-300 font-semibold text-sm transition-colors"
            >
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>Khám phá vật phẩm</span>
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

        {/* Featured Store Items Section */}
        <section aria-label="Vật phẩm nổi bật" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-100">
                  Vật phẩm nổi bật
                </h2>
                <p className="text-xs text-slate-400">
                  Gói vàng, skin hình học và mô-đun sức mạnh mới nhất
                </p>
              </div>
            </div>

            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-cyan-400 hover:text-cyan-300 transition-colors shrink-0"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingItems ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-2xl bg-surface border border-slate-800 overflow-hidden animate-pulse"
                >
                  <div className="h-36 bg-panel/70" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 w-24 rounded bg-slate-800" />
                    <div className="h-4 w-3/4 rounded bg-slate-800" />
                    <div className="h-5 w-1/2 rounded bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : featuredItems.length === 0 ? (
            <div className="rounded-2xl bg-surface/85 border border-slate-800 p-8 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
                <Package className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-200">
                  Chưa có vật phẩm nào được mở bán
                </p>
                <p className="text-xs text-slate-400">
                  {firebaseReady
                    ? "Hãy ghé trang Khám phá để cập nhật danh mục vật phẩm mới nhất."
                    : "Cấu hình Firebase để tải danh sách vật phẩm từ Cloud Firestore."}
                </p>
              </div>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-panel hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Mở danh mục vật phẩm</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredItems.map((item) => {
                const badgeStyle =
                  CATEGORY_STYLES[item.category]?.badge ??
                  "bg-slate-800 text-slate-300 border-slate-700";
                return (
                  <div
                    key={item.id}
                    className="group rounded-2xl bg-surface/90 border border-slate-800 hover:border-cyan-500/40 overflow-hidden flex flex-col transition-all hover:-translate-y-0.5"
                  >
                    <Link href={`/items/${item.id}`} className="block">
                      <FeaturedItemVisual item={item} />
                    </Link>
                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <div className="space-y-2 flex-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badgeStyle}`}
                        >
                          {item.category}
                        </span>
                        <Link
                          href={`/items/${item.id}`}
                          className="block text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-1"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-fuchsia-300">
                          <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
                          <span>{priceVndToGems(item.price)} Gem</span>
                        </span>
                        <Link
                          href={`/items/${item.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/30 text-xs font-semibold transition-colors"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Mua ngay</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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

            {/* Characters & Enemies Column */}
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
