"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  EyeOff,
  Gem,
  Loader2,
  LogIn,
  PackageX,
  Plus,
  Sparkles,
  Tag,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { fetchItemById } from "@/models/repositories/itemRepository";
import { instantPurchaseItemWithGems } from "@/models/repositories/orderRepository";
import {
  isConsumableItem,
  priceVndToGems,
  type ItemCategory,
  type StoreItem,
} from "@/models/types";

const CATEGORY_THEME: Record<
  ItemCategory,
  { badge: string; glow: string; stroke: string; accent: string; fill: string }
> = {
  "Gói Vàng": {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    glow: "from-amber-500/25 via-amber-500/5 to-transparent",
    stroke: "#f59e0b",
    accent: "#fef08a",
    fill: "rgba(245, 158, 11, 0.16)",
  },
  "Skin Hình Học": {
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    glow: "from-cyan-500/25 via-cyan-500/5 to-transparent",
    stroke: "#22d3ee",
    accent: "#cffafe",
    fill: "rgba(34, 211, 238, 0.16)",
  },
  "Vũ Khí Đặc Biệt": {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    glow: "from-rose-500/25 via-rose-500/5 to-transparent",
    stroke: "#f43f5e",
    accent: "#fecdd3",
    fill: "rgba(244, 63, 94, 0.16)",
  },
  "Thẻ Tăng Sức Mạnh": {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    glow: "from-emerald-500/25 via-emerald-500/5 to-transparent",
    stroke: "#10b981",
    accent: "#a7f3d0",
    fill: "rgba(16, 185, 129, 0.16)",
  },
};

function DetailItemVisual({ item }: { item: StoreItem }) {
  const [imgError, setImgError] = useState(false);
  const theme =
    CATEGORY_THEME[item.category] ?? CATEGORY_THEME["Skin Hình Học"];
  const showImage = Boolean(item.imageUrl?.trim()) && !imgError;

  if (showImage) {
    return (
      <div className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden rounded-2xl bg-obsidian border border-slate-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imageUrl}
          alt={item.title}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden rounded-2xl bg-obsidian border border-slate-800 flex items-center justify-center">
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-br ${theme.glow}`}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <svg
        viewBox="0 0 160 160"
        className="relative w-40 h-40 sm:w-48 sm:h-48"
        fill="none"
        aria-hidden="true"
      >
        {item.category === "Gói Vàng" && (
          <>
            <polygon
              points="80,14 138,47 138,113 80,146 22,113 22,47"
              stroke={theme.stroke}
              strokeWidth="2.5"
              fill={theme.fill}
            />
            <polygon
              points="80,36 118,58 118,102 80,124 42,102 42,58"
              stroke={theme.accent}
              strokeWidth="1.75"
              strokeDasharray="6 4"
            />
            <circle cx="80" cy="80" r="20" fill={theme.stroke} />
            <circle cx="80" cy="80" r="8" fill="#0b1120" />
          </>
        )}
        {item.category === "Skin Hình Học" && (
          <>
            <polygon
              points="80,12 148,80 80,148 12,80"
              stroke={theme.stroke}
              strokeWidth="2.5"
              fill={theme.fill}
            />
            <rect
              x="44"
              y="44"
              width="72"
              height="72"
              rx="8"
              stroke={theme.accent}
              strokeWidth="1.75"
              strokeDasharray="6 4"
            />
            <circle cx="80" cy="80" r="18" fill={theme.stroke} />
            <circle cx="80" cy="80" r="7" fill="#0b1120" />
          </>
        )}
        {item.category === "Vũ Khí Đặc Biệt" && (
          <>
            <circle
              cx="80"
              cy="80"
              r="60"
              stroke={theme.stroke}
              strokeWidth="1.75"
              strokeDasharray="8 5"
            />
            <polygon
              points="80,18 130,118 30,118"
              stroke={theme.stroke}
              strokeWidth="2.5"
              fill={theme.fill}
            />
            <polygon
              points="80,140 120,56 40,56"
              stroke={theme.accent}
              strokeWidth="1.5"
              strokeOpacity="0.75"
            />
            <circle cx="80" cy="82" r="12" fill={theme.stroke} />
          </>
        )}
        {item.category === "Thẻ Tăng Sức Mạnh" && (
          <>
            <rect
              x="30"
              y="18"
              width="100"
              height="124"
              rx="14"
              stroke={theme.stroke}
              strokeWidth="2.5"
              fill={theme.fill}
            />
            <polyline
              points="52,98 80,68 108,98"
              stroke={theme.accent}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="52,74 80,44 108,74"
              stroke={theme.stroke}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="56"
              y1="118"
              x2="104"
              y2="118"
              stroke={theme.stroke}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}

function formatDateVi(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function ItemDetailPage() {
  const params = useParams<{ id: string }>();
  const itemId = typeof params?.id === "string" ? params.id : "";
  const {
    user,
    profile,
    firebaseReady,
    refreshProfile,
    setLocalGems,
    setLocalGold,
  } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState<StoreItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [purchasing, setPurchasing] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function loadItem() {
      if (!firebaseReady || !itemId) {
        if (active) {
          setItem(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const fetched = await fetchItemById(itemId);
        if (active) {
          setItem(fetched);
        }
      } catch (err) {
        console.error("[ItemDetailPage] Lỗi tải chi tiết vật phẩm:", err);
        toast.error("Không thể tải thông tin vật phẩm.");
        if (active) {
          setItem(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadItem();
    return () => {
      active = false;
    };
  }, [firebaseReady, itemId, toast]);

  const handleInstantBuy = async () => {
    if (!user || !item || purchasing) return;

    setPurchasing(true);
    try {
      const displayName =
        profile?.fullName?.trim() ||
        user.email.split("@")[0] ||
        "Người chơi";
      const result = await instantPurchaseItemWithGems(
        user.uid,
        displayName,
        profile?.email ?? user.email,
        item
      );

      if (!result.ok) {
        toast.error(result.error ?? "Không thể hoàn tất giao dịch mua vật phẩm.");
        return;
      }

      if (typeof result.remainingGems === "number") {
        setLocalGems(result.remainingGems);
      }
      if (typeof result.newGold === "number") {
        setLocalGold(result.newGold);
      }
      await refreshProfile();

      if ((result.goldGranted ?? 0) > 0) {
        toast.success(
          `Mua thành công ${item.title}! Đã cộng +${(result.goldGranted ?? 0).toLocaleString("vi-VN")} Vàng vào tài khoản.`
        );
      } else {
        toast.success(`Đã mở khóa ngay ${item.title}!`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Lỗi mua vật phẩm bằng GeoGem."
      );
    } finally {
      setPurchasing(false);
    }
  };

  const playerGems = profile?.gems ?? 0;
  const ownedItems = profile?.ownedItems ?? [];
  const gemCost = item ? priceVndToGems(item.price) : 0;
  const isOwned =
    Boolean(user && item) &&
    !isConsumableItem(item!.category) &&
    ownedItems.includes(item!.id);
  const insufficientGems = Boolean(user && item) && playerGems < gemCost;

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh mục vật phẩm</span>
        </Link>

        {/* Current GeoGem Balance Pill */}
        <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-surface border border-fuchsia-500/35">
          <div className="flex items-center gap-1.5 text-xs">
            <Gem className="w-4 h-4 text-fuchsia-400" />
            <span className="text-slate-400">Số dư hiện tại:</span>
            <span className="font-mono font-extrabold text-fuchsia-300">
              {user ? `${playerGems.toLocaleString("vi-VN")} Gem` : "Chưa đăng nhập"}
            </span>
          </div>
          <Link
            href="/checkout"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-[11px] transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Nạp Gem</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-surface border border-slate-800 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-5 aspect-square sm:aspect-[4/3] rounded-2xl bg-panel/70" />
          <div className="lg:col-span-7 space-y-4">
            <div className="h-6 w-32 rounded bg-slate-800" />
            <div className="h-8 w-3/4 rounded bg-slate-800" />
            <div className="h-9 w-40 rounded bg-slate-800" />
            <div className="space-y-2 pt-2">
              <div className="h-4 w-full rounded bg-slate-800" />
              <div className="h-4 w-5/6 rounded bg-slate-800" />
              <div className="h-4 w-2/3 rounded bg-slate-800" />
            </div>
            <div className="h-12 w-52 rounded-xl bg-slate-800 mt-4" />
          </div>
        </div>
      ) : !item ? (
        <div className="rounded-2xl bg-surface border border-slate-800 p-12 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
            <PackageX className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-slate-100">
              Không tìm thấy vật phẩm
            </h1>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Vật phẩm này có thể đã bị xóa hoặc mã vật phẩm không tồn tại trên
              hệ thống.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Xem các vật phẩm khác</span>
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl bg-surface border border-slate-800 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-2xl shadow-black/20">
          {/* Left Visual */}
          <div className="lg:col-span-5">
            <DetailItemVisual item={item} />
          </div>

          {/* Right Info */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold ${
                    CATEGORY_THEME[item.category]?.badge ??
                    "bg-slate-800 text-slate-300 border-slate-700"
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>{item.category}</span>
                </span>

                {item.isPublished ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mở khóa tức thì</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-700 bg-slate-800 text-slate-400 text-xs font-semibold">
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Tạm ngừng bán</span>
                  </span>
                )}

                {isOwned && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã sở hữu</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 tracking-tight">
                {item.title}
              </h1>

              {/* GeoGem Price & Balance Box */}
              <div className="rounded-xl bg-obsidian border border-slate-800 px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Giá bán GeoGem
                  </span>
                  <div className="mt-1 inline-flex items-center gap-2 font-mono text-2xl sm:text-3xl font-extrabold text-fuchsia-300">
                    <Gem className="w-6 h-6 text-fuchsia-400" />
                    <span>{gemCost.toLocaleString("vi-VN")} Gem</span>
                  </div>
                </div>

                {user && (
                  <div className="text-right">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Ví của bạn
                    </span>
                    <span
                      className={`mt-1 inline-block font-mono text-sm font-bold ${
                        insufficientGems ? "text-rose-300" : "text-emerald-300"
                      }`}
                    >
                      {playerGems.toLocaleString("vi-VN")} Gem
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Mô tả chi tiết
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                  {item.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90 text-xs text-slate-300">
                  <Zap className="w-4 h-4 text-fuchsia-400 shrink-0" />
                  <span>Nhận vật phẩm tức thì (0 giây chờ duyệt)</span>
                </div>
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90 text-xs text-slate-300">
                  <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Ngày phát hành: {formatDateVi(item.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {!item.isPublished ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 text-slate-500 font-bold text-sm cursor-not-allowed"
                >
                  <EyeOff className="w-4 h-4" />
                  <span>Vật phẩm tạm ẩn</span>
                </button>
              ) : !user ? (
                <Link
                  href="/login"
                  className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-all"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Đăng nhập để mua</span>
                </Link>
              ) : isOwned ? (
                <div className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Đã sở hữu vật phẩm này</span>
                </div>
              ) : insufficientGems ? (
                <Link
                  href="/checkout"
                  className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-sm transition-all shadow-[0_0_24px_-6px_rgba(217,70,239,0.75)]"
                >
                  <Gem className="w-4 h-4" />
                  <span>
                    Thiếu {gemCost - playerGems} Gem — Nạp ngay
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleInstantBuy}
                  disabled={purchasing}
                  className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition-all shadow-[0_0_24px_-6px_rgba(34,211,238,0.7)]"
                >
                  {purchasing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang mở khóa tức thì...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Mua ngay ({gemCost.toLocaleString("vi-VN")} Gem)</span>
                    </>
                  )}
                </button>
              )}

              <Link
                href="/explore"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-panel hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Danh mục</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
