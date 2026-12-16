"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Gauge,
  Heart,
  Lock,
  LogIn,
  Magnet,
  ShoppingBag,
  Sparkles,
  Swords,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { fetchShopItems } from "@/models/repositories/shopRepository";
import {
  buildShopViewItems,
  handlePurchaseUpgrade,
} from "@/controllers/shopController";
import {
  DEFAULT_SHOP_ITEMS,
  type ShopItem,
  type ShopItemWithLevel,
  type StatKey,
} from "@/models/types";

interface ToastState {
  type: "success" | "error";
  message: string;
}

interface StatVisualConfig {
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  badgeBg: string;
  barFill: string;
  label: string;
}

const STAT_VISUALS: Record<StatKey, StatVisualConfig> = {
  max_hp: {
    icon: Heart,
    iconColor: "text-rose-400",
    badgeBg: "bg-rose-500/10 border-rose-500/25",
    barFill: "bg-rose-400",
    label: "Sinh lực",
  },
  damage_pct: {
    icon: Swords,
    iconColor: "text-cyan-400",
    badgeBg: "bg-cyan-500/10 border-cyan-500/25",
    barFill: "bg-cyan-400",
    label: "Sức mạnh",
  },
  move_speed_pct: {
    icon: Gauge,
    iconColor: "text-sky-400",
    badgeBg: "bg-sky-500/10 border-sky-500/25",
    barFill: "bg-sky-400",
    label: "Linh hoạt",
  },
  magnet_pct: {
    icon: Magnet,
    iconColor: "text-purple-400",
    badgeBg: "bg-purple-500/10 border-purple-500/25",
    barFill: "bg-purple-400",
    label: "Từ trường",
  },
  gold_pct: {
    icon: Coins,
    iconColor: "text-amber-400",
    badgeBg: "bg-amber-500/10 border-amber-500/25",
    barFill: "bg-amber-400",
    label: "Tài phú",
  },
};

function formatStatBonus(item: ShopItem, level: number): string {
  const total = item.bonus_per_level * level;
  if (item.stat_key === "max_hp") {
    return `+${Math.round(total)} HP`;
  }
  return `+${Math.round(total * 100)}%`;
}

export default function ShopPage() {
  const {
    user,
    profile,
    upgrades,
    metaBonuses,
    supabaseReady,
    refreshProfile,
    setLocalGold,
  } = useAuth();

  const [items, setItems] = useState<ShopItem[]>(DEFAULT_SHOP_ITEMS);
  const [loadingItems, setLoadingItems] = useState<boolean>(supabaseReady);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!supabaseReady) {
        setItems(DEFAULT_SHOP_ITEMS);
        setLoadingItems(false);
        return;
      }
      setLoadingItems(true);
      try {
        const fetched = await fetchShopItems();
        if (active && fetched.length > 0) {
          setItems(fetched);
        }
      } catch (err) {
        console.error("[ShopPage] Lỗi tải danh sách vật phẩm:", err);
      } finally {
        if (active) {
          setLoadingItems(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [supabaseReady]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const viewItems = useMemo<ShopItemWithLevel[]>(
    () => buildShopViewItems(items, upgrades),
    [items, upgrades]
  );

  const currentGold = profile?.gold ?? 0;

  const onUpgradeClick = async (item: ShopItemWithLevel) => {
    if (!user || !supabaseReady || item.is_maxed || purchasingId) return;

    setPurchasingId(item.id);
    setToast(null);
    try {
      const result = await handlePurchaseUpgrade(
        item.id,
        currentGold,
        viewItems
      );

      if (!result.ok) {
        setToast({
          type: "error",
          message: result.error ?? "Không thể nâng cấp vật phẩm. Vui lòng thử lại.",
        });
        return;
      }

      if (typeof result.remainingGold === "number") {
        setLocalGold(result.remainingGold);
      }

      await refreshProfile();

      setToast({
        type: "success",
        message: `Đã nâng cấp ${item.name} lên Cấp ${result.newLevel ?? item.current_level + 1}!`,
      });
    } catch {
      setToast({
        type: "error",
        message: "Lỗi kết nối khi mua nâng cấp. Vui lòng thử lại.",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  return (
    <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md flex items-start gap-3 ${
            toast.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/40 text-emerald-200"
              : "bg-rose-950/90 border-rose-500/40 text-rose-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <p className="text-sm font-medium flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Đóng thông báo"
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Gold Balance Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Nâng Cấp Meta Vĩnh Viễn</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-100">
            Cửa Hàng Nâng Cấp
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Sử dụng Vàng kiếm được từ các trận đấu để tăng vĩnh viễn chỉ số khởi
            đầu cho mọi lượt chơi sau này.
          </p>
        </div>

        {/* Gold Balance or Guest Prompt */}
        {user ? (
          <div className="rounded-2xl bg-surface border border-amber-500/30 px-5 py-3.5 flex items-center gap-4 shadow-[0_0_24px_-10px_rgba(251,191,36,0.45)] shrink-0">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
              <Coins className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Số dư Vàng hiện tại
              </p>
              <p className="text-2xl font-mono font-extrabold text-amber-300 leading-tight">
                {currentGold.toLocaleString("vi-VN")}{" "}
                <span className="text-sm font-semibold text-amber-400/80">
                  Vàng
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-surface border border-slate-800 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5 shrink-0">
            <div className="text-sm">
              <p className="font-semibold text-slate-200">
                Đang xem trước (Chế độ Khách)
              </p>
              <p className="text-xs text-slate-400">
                {supabaseReady
                  ? "Đăng nhập để tích lũy Vàng và mua nâng cấp vĩnh viễn."
                  : "Cấu hình Supabase (.env.local) để lưu Vàng & nâng cấp."}
              </p>
            </div>
            <Link
              href="/auth"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{supabaseReady ? "Đăng nhập" : "Cấu hình"}</span>
            </Link>
          </div>
        )}
      </div>

      {/* Active Meta Bonuses Summary Bar */}
      <div className="rounded-2xl bg-surface/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
          Tổng chỉ số vĩnh viễn đang kích hoạt:
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-slate-800 text-rose-300">
            Máu +{metaBonuses.bonusMaxHp}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-slate-800 text-cyan-300">
            Sát thương +{Math.round((metaBonuses.damageMultiplier - 1) * 100)}%
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-slate-800 text-sky-300">
            Tốc độ +{Math.round((metaBonuses.speedMultiplier - 1) * 100)}%
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-slate-800 text-purple-300">
            Hút XP +{Math.round((metaBonuses.magnetMultiplier - 1) * 100)}%
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-slate-800 text-amber-300">
            Vàng +{Math.round((metaBonuses.goldMultiplier - 1) * 100)}%
          </span>
        </div>
      </div>

      {/* Upgrade Cards Grid */}
      {loadingItems ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-surface border border-slate-800 animate-pulse p-6"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {viewItems.map((item) => {
            const visual = STAT_VISUALS[item.stat_key];
            const Icon = visual.icon;
            const currentBonusText = formatStatBonus(item, item.current_level);
            const nextBonusText = item.is_maxed
              ? null
              : formatStatBonus(item, item.current_level + 1);
            const canAfford =
              item.next_cost !== null && currentGold >= item.next_cost;
            const isBuyingThis = purchasingId === item.id;
            const disabled =
              !user ||
              !supabaseReady ||
              item.is_maxed ||
              !canAfford ||
              purchasingId !== null;

            return (
              <article
                key={item.id}
                className={`rounded-2xl bg-surface border p-6 flex flex-col justify-between gap-5 transition-all ${
                  item.is_maxed
                    ? "border-emerald-500/35 shadow-[0_0_24px_-12px_rgba(16,185,129,0.45)]"
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="space-y-4">
                  {/* Top Row: Icon + Level Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center ${visual.badgeBg}`}
                    >
                      <Icon className={`w-5 h-5 ${visual.iconColor}`} />
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border ${
                        item.is_maxed
                          ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                          : "bg-obsidian border-slate-800 text-slate-300"
                      }`}
                    >
                      Cấp {item.current_level}/{item.max_level}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-100">
                        {item.name}
                      </h2>
                      <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-900 text-slate-400">
                        {visual.label}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Segmented Level Progress Bar (0/5 -> 5/5) */}
                  <div className="space-y-1.5">
                    <div
                      className="grid gap-1.5"
                      style={{
                        gridTemplateColumns: `repeat(${item.max_level}, minmax(0, 1fr))`,
                      }}
                      aria-label={`Tiến độ nâng cấp ${item.current_level} trên ${item.max_level}`}
                    >
                      {Array.from({ length: item.max_level }).map((_, idx) => {
                        const filled = idx < item.current_level;
                        return (
                          <div
                            key={idx}
                            className={`h-2 rounded-full transition-all ${
                              filled ? visual.barFill : "bg-slate-800"
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Current Bonus vs Next Bonus */}
                    <div className="flex items-center justify-between text-xs font-mono pt-1">
                      <span className="text-slate-400">
                        Hiện tại:{" "}
                        <strong className="text-slate-100">
                          {currentBonusText}
                        </strong>
                      </span>
                      {nextBonusText ? (
                        <span className="text-emerald-400">
                          Kế tiếp: <strong>{nextBonusText}</strong>
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-semibold">
                          Tối đa
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Cost + Purchase Button */}
                <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
                  {item.is_maxed ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ĐÃ TỐI ĐA</span>
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 font-mono">
                      <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                      <span
                        className={`text-base font-bold ${
                          !user || canAfford ? "text-amber-300" : "text-rose-400"
                        }`}
                      >
                        {(item.next_cost ?? 0).toLocaleString("vi-VN")}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void onUpgradeClick(item)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      item.is_maxed
                        ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 cursor-default"
                        : !user || !supabaseReady
                          ? "bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed"
                          : canAfford
                            ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_16px_-6px_rgba(34,211,238,0.65)] disabled:opacity-60"
                            : "bg-slate-900 text-slate-400 border border-slate-800 cursor-not-allowed"
                    }`}
                  >
                    {isBuyingThis ? (
                      <span>Đang mua...</span>
                    ) : item.is_maxed ? (
                      <span>Hoàn tất</span>
                    ) : !user || !supabaseReady ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Cần đăng nhập</span>
                      </>
                    ) : !canAfford ? (
                      <span>Thiếu Vàng</span>
                    ) : (
                      <>
                        <span>Nâng cấp</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Phase 2 Roadmap Preview Card: Gold Top-up / Payment Gateway */}
      <section
        aria-label="Lộ trình Phase 2"
        className="rounded-2xl bg-gradient-to-br from-surface via-surface to-slate-900 border border-dashed border-slate-700/90 p-6 sm:p-7"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-mono font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Phase 2 — Sắp ra mắt</span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-cyan-400" />
              <span>Nạp Vàng & Cổng Thanh Toán Trực Tuyến</span>
            </h2>

            <p className="text-sm text-slate-400 leading-relaxed">
              Trong giai đoạn mở rộng tiếp theo, GeoSurvivor sẽ tích hợp cổng
              thanh toán thử nghiệm{" "}
              <span className="text-slate-200 font-medium">VNPay Sandbox</span>{" "}
              và{" "}
              <span className="text-slate-200 font-medium">Stripe Sandbox</span>{" "}
              để hỗ trợ gói nạp Vàng, lịch sử giao dịch và mở khóa giao diện hình
              học đặc biệt (Skins).
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 text-xs font-mono text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400/60" />
              <span>VNPay Sandbox</span>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 text-xs font-mono text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400/60" />
              <span>Stripe Sandbox</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
