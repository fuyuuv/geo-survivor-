"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Gem,
  Info,
  Loader2,
  LogIn,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { fetchPublishedItems } from "@/models/repositories/itemRepository";
import { instantPurchaseItemWithGems } from "@/models/repositories/orderRepository";
import {
  isConsumableItem,
  ITEM_CATEGORIES,
  priceVndToGems,
  type ItemCategory,
  type StoreItem,
} from "@/models/types";

const CATEGORY_THEME: Record<
  ItemCategory,
  {
    badge: string;
    pillActive: string;
    glow: string;
    stroke: string;
    accent: string;
    fill: string;
  }
> = {
  "Gói Vàng": {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    pillActive: "bg-amber-500/20 text-amber-200 border-amber-400/50",
    glow: "from-amber-500/20 via-amber-500/5 to-transparent",
    stroke: "#f59e0b",
    accent: "#fef08a",
    fill: "rgba(245, 158, 11, 0.14)",
  },
  "Skin Hình Học": {
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    pillActive: "bg-cyan-500/20 text-cyan-200 border-cyan-400/50",
    glow: "from-cyan-500/20 via-cyan-500/5 to-transparent",
    stroke: "#22d3ee",
    accent: "#cffafe",
    fill: "rgba(34, 211, 238, 0.14)",
  },
  "Vũ Khí Đặc Biệt": {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    pillActive: "bg-rose-500/20 text-rose-200 border-rose-400/50",
    glow: "from-rose-500/20 via-rose-500/5 to-transparent",
    stroke: "#f43f5e",
    accent: "#fecdd3",
    fill: "rgba(244, 63, 94, 0.14)",
  },
  "Thẻ Tăng Sức Mạnh": {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    pillActive: "bg-emerald-500/20 text-emerald-200 border-emerald-400/50",
    glow: "from-emerald-500/20 via-emerald-500/5 to-transparent",
    stroke: "#10b981",
    accent: "#a7f3d0",
    fill: "rgba(16, 185, 129, 0.14)",
  },
};

function CatalogItemVisual({ item }: { item: StoreItem }) {
  const [imgError, setImgError] = useState(false);
  const theme =
    CATEGORY_THEME[item.category] ?? CATEGORY_THEME["Skin Hình Học"];
  const showImage = Boolean(item.imageUrl?.trim()) && !imgError;

  if (showImage) {
    return (
      <div className="relative h-44 w-full overflow-hidden bg-obsidian border-b border-slate-800/80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imageUrl}
          alt={item.title}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div className="relative h-44 w-full overflow-hidden bg-obsidian border-b border-slate-800/80 flex items-center justify-center">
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
          backgroundSize: "24px 24px",
        }}
      />
      <svg
        viewBox="0 0 120 120"
        className="relative w-24 h-24 transition-transform duration-300 group-hover:scale-110"
        fill="none"
        aria-hidden="true"
      >
        {item.category === "Gói Vàng" && (
          <>
            <polygon
              points="60,12 102,36 102,84 60,108 18,84 18,36"
              stroke={theme.stroke}
              strokeWidth="2"
              fill={theme.fill}
            />
            <polygon
              points="60,28 88,44 88,76 60,92 32,76 32,44"
              stroke={theme.accent}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <circle cx="60" cy="60" r="14" fill={theme.stroke} />
            <circle cx="60" cy="60" r="6" fill="#0b1120" />
          </>
        )}
        {item.category === "Skin Hình Học" && (
          <>
            <polygon
              points="60,10 110,60 60,110 10,60"
              stroke={theme.stroke}
              strokeWidth="2"
              fill={theme.fill}
            />
            <rect
              x="34"
              y="34"
              width="52"
              height="52"
              rx="6"
              stroke={theme.accent}
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <circle cx="60" cy="60" r="13" fill={theme.stroke} />
            <circle cx="60" cy="60" r="5" fill="#0b1120" />
          </>
        )}
        {item.category === "Vũ Khí Đặc Biệt" && (
          <>
            <circle
              cx="60"
              cy="60"
              r="44"
              stroke={theme.stroke}
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <polygon
              points="60,14 96,88 24,88"
              stroke={theme.stroke}
              strokeWidth="2"
              fill={theme.fill}
            />
            <polygon
              points="60,104 90,42 30,42"
              stroke={theme.accent}
              strokeWidth="1.25"
              strokeOpacity="0.7"
            />
            <circle cx="60" cy="62" r="9" fill={theme.stroke} />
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
              stroke={theme.stroke}
              strokeWidth="2"
              fill={theme.fill}
            />
            <polyline
              points="40,74 60,52 80,74"
              stroke={theme.accent}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="40,56 60,34 80,56"
              stroke={theme.stroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="44"
              y1="88"
              x2="76"
              y2="88"
              stroke={theme.stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}

type CategoryFilter = "Tất cả" | ItemCategory;

export default function ExplorePage() {
  const {
    user,
    profile,
    firebaseReady,
    refreshProfile,
    setLocalGems,
    setLocalGold,
  } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("Tất cả");

  const loadCatalog = useCallback(
    async (showFeedback = false) => {
      if (!firebaseReady) {
        setItems([]);
        setLoading(false);
        return;
      }

      if (showFeedback) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const data = await fetchPublishedItems();
        setItems(data);
        if (showFeedback) {
          toast.success("Đã cập nhật danh mục vật phẩm.");
        }
      } catch (err) {
        console.error("[ExplorePage] Lỗi tải vật phẩm:", err);
        toast.error("Không thể tải danh sách vật phẩm từ máy chủ.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [firebaseReady, toast]
  );

  useEffect(() => {
    loadCatalog(false);
  }, [loadCatalog]);

  const handleInstantBuy = async (item: StoreItem) => {
    if (!user || purchasingId) return;

    setPurchasingId(item.id);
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
      setPurchasingId(null);
    }
  };

  const filteredItems = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "Tất cả" || item.category === selectedCategory;
      const matchesSearch =
        !keyword ||
        item.title.toLowerCase().includes(keyword) ||
        item.description.toLowerCase().includes(keyword);
      return matchesCategory && matchesSearch;
    });
  }, [items, searchQuery, selectedCategory]);

  const filterPills: CategoryFilter[] = ["Tất cả", ...ITEM_CATEGORIES];
  const playerGems = profile?.gems ?? 0;
  const ownedItems = profile?.ownedItems ?? [];

  return (
    <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Page Header + Ví GeoGem */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <Compass className="w-4 h-4" />
            <span>Cửa hàng GeoGem GeoSurvivor</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 tracking-tight">
            Khám phá vật phẩm
          </h1>
          <p className="text-sm text-slate-400">
            Mua vật phẩm tức thì bằng{" "}
            <span className="text-fuchsia-300 font-semibold">GeoGem</span> — mở
            khóa ngay lập tức, không cần chờ duyệt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          {/* Ví GeoGem Bar */}
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-surface border border-fuchsia-500/35 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-fuchsia-500/15 border border-fuchsia-500/30 flex items-center justify-center">
                <Gem className="w-4 h-4 text-fuchsia-400" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 leading-none">
                  Ví GeoGem
                </p>
                <p className="font-mono text-sm font-extrabold text-fuchsia-300 mt-0.5 leading-none">
                  {user ? `${playerGems.toLocaleString("vi-VN")} Gem` : "Chưa đăng nhập"}
                </p>
              </div>
            </div>

            <Link
              href="/checkout"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nạp GeoGem</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => loadCatalog(true)}
            disabled={refreshing || loading || !firebaseReady}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface hover:bg-panel border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-50 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>{refreshing ? "Đang tải..." : "Làm mới"}</span>
          </button>
        </div>
      </div>

      {/* Firebase not configured notice */}
      {!firebaseReady && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 text-sm text-amber-100">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Firebase chưa được cấu hình. Vui lòng thiết lập các biến môi trường{" "}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-obsidian text-amber-300">
              NEXT_PUBLIC_FIREBASE_*
            </code>{" "}
            trong tệp{" "}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-obsidian text-amber-300">
              .env.local
            </code>{" "}
            để kết nối kho vật phẩm Cloud Firestore.
          </p>
        </div>
      )}

      {/* Search & Category Filter Bar */}
      <div className="rounded-2xl bg-surface border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Tìm kiếm vật phẩm"
            placeholder="Tìm theo tên hoặc mô tả vật phẩm..."
            className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterPills.map((cat) => {
            const isActive = selectedCategory === cat;
            const activeClass =
              cat === "Tất cả"
                ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
                : CATEGORY_THEME[cat].pillActive;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                  isActive
                    ? activeClass
                    : "bg-obsidian text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {cat}
              </button>
            );
          })}
          <span className="ml-auto text-xs text-slate-500 font-mono">
            {filteredItems.length} vật phẩm
          </span>
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-surface border border-slate-800 overflow-hidden animate-pulse"
            >
              <div className="h-44 bg-panel/70" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-28 rounded bg-slate-800" />
                <div className="h-5 w-3/4 rounded bg-slate-800" />
                <div className="h-3.5 w-full rounded bg-slate-800" />
                <div className="h-3.5 w-2/3 rounded bg-slate-800" />
                <div className="pt-3 flex justify-between items-center">
                  <div className="h-6 w-24 rounded bg-slate-800" />
                  <div className="h-9 w-28 rounded-lg bg-slate-800" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-slate-800 p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
            <Package className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-100">
              {items.length === 0
                ? "Chưa có vật phẩm đang mở bán"
                : "Không tìm thấy vật phẩm phù hợp"}
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              {items.length === 0
                ? "Kho vật phẩm hiện đang trống. Quản trị viên có thể khởi tạo dữ liệu mẫu trong trang quản lý."
                : "Thử thay đổi từ khóa tìm kiếm hoặc chọn lại danh mục vật phẩm."}
            </p>
          </div>
          {(searchQuery || selectedCategory !== "Tất cả") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Tất cả");
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-panel hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 transition-colors"
            >
              <span>Đặt lại bộ lọc</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const badgeClass =
              CATEGORY_THEME[item.category]?.badge ??
              "bg-slate-800 text-slate-300 border-slate-700";
            const gemCost = priceVndToGems(item.price);
            const isOwned =
              Boolean(user) &&
              !isConsumableItem(item.category) &&
              ownedItems.includes(item.id);
            const isPurchasing = purchasingId === item.id;
            const insufficientGems = Boolean(user) && playerGems < gemCost;

            return (
              <article
                key={item.id}
                className="group rounded-2xl bg-surface border border-slate-800 hover:border-cyan-500/40 overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 shadow-lg shadow-black/20"
              >
                <Link href={`/items/${item.id}`} className="block">
                  <CatalogItemVisual item={item} />
                </Link>

                <div className="p-5 flex-1 flex flex-col gap-4">
                  <div className="space-y-2.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${badgeClass}`}
                      >
                        {item.category}
                      </span>
                      <Link
                        href={`/items/${item.id}`}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 transition-colors"
                      >
                        <span>Chi tiết</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    <Link
                      href={`/items/${item.id}`}
                      className="block text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-1"
                    >
                      {item.title}
                    </Link>

                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Giá quy đổi
                      </p>
                      <p className="inline-flex items-center gap-1.5 font-mono text-lg font-extrabold text-fuchsia-300">
                        <Gem className="w-4 h-4 text-fuchsia-400" />
                        <span>{gemCost.toLocaleString("vi-VN")} Gem</span>
                      </p>
                    </div>

                    {!user ? (
                      <Link
                        href="/login"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-panel hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Đăng nhập để mua</span>
                      </Link>
                    ) : isOwned ? (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Đã sở hữu</span>
                      </span>
                    ) : insufficientGems ? (
                      <Link
                        href="/checkout"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-500/40 text-fuchsia-200 font-bold text-xs transition-colors"
                      >
                        <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
                        <span>Thiếu Gem — Nạp ngay</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleInstantBuy(item)}
                        disabled={Boolean(purchasingId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition-colors shadow-sm"
                      >
                        {isPurchasing ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Đang xử lý...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Mua ngay ({gemCost} Gem)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
