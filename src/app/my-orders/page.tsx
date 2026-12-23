"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Gem,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useToast } from "@/components/ToastProvider";
import {
  cancelOwnPendingOrder,
  fetchOrdersByCustomer,
} from "@/models/repositories/orderRepository";
import {
  formatVnd,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
} from "@/models/types";

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  processing: "bg-cyan-500/15 text-cyan-300 border-cyan-500/35",
  completed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  cancelled: "bg-rose-500/15 text-rose-300 border-rose-500/35",
};

const TOPUP_PROGRESS_STEPS: {
  key: Exclude<OrderStatus, "cancelled">;
  label: string;
}[] = [
  { key: "pending", label: "Chờ tiếp nhận" },
  { key: "processing", label: "Đang xử lý" },
  { key: "completed", label: "Đã cộng Gem" },
];

function getStepIndex(status: OrderStatus): number {
  if (status === "pending") return 0;
  if (status === "processing") return 1;
  if (status === "completed") return 2;
  return -1;
}

function formatDateTimeVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function TopupProgressBar({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-rose-300">
        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
        <span>Lệnh nạp này đã bị hủy.</span>
      </div>
    );
  }

  const activeIdx = getStepIndex(status);

  return (
    <div className="rounded-xl bg-obsidian border border-slate-800/90 p-3.5 space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        {TOPUP_PROGRESS_STEPS.map((step, index) => {
          const isCompleted = index < activeIdx;
          const isCurrent = index === activeIdx;
          const isReached = index <= activeIdx;

          return (
            <div key={step.key} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  isCompleted
                    ? "bg-emerald-400"
                    : isCurrent
                      ? status === "completed"
                        ? "bg-emerald-400"
                        : status === "processing"
                          ? "bg-cyan-400"
                          : "bg-amber-400"
                      : "bg-slate-800"
                }`}
              />
              <div className="flex items-center gap-1.5">
                {isCompleted || (isCurrent && status === "completed") ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Clock
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isCurrent
                        ? status === "processing"
                          ? "text-cyan-400"
                          : "text-amber-400"
                        : "text-slate-600"
                    }`}
                  />
                )}
                <span
                  className={`text-[10px] sm:text-[11px] font-semibold leading-tight ${
                    isReached ? "text-slate-200" : "text-slate-500"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MyOrdersContent() {
  const { user, profile, refreshProfile } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadOrders = useCallback(
    async (showFeedback = false) => {
      if (!user) return;

      if (showFeedback) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const list = await fetchOrdersByCustomer(user.uid);
        setOrders(list);
        await refreshProfile();
        if (showFeedback) {
          toast.success("Đã cập nhật lịch sử giao dịch.");
        }
      } catch (err) {
        console.error("[MyOrdersPage] Lỗi tải đơn hàng:", err);
        toast.error("Không thể tải lịch sử giao dịch của bạn.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, toast, refreshProfile]
  );

  useEffect(() => {
    loadOrders(false);
  }, [loadOrders]);

  async function handleCancelOrder(orderId: string) {
    setCancellingId(orderId);
    try {
      await cancelOwnPendingOrder(orderId);
      toast.success("Đã hủy lệnh nạp thành công.");
      await loadOrders(false);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể hủy lệnh nạp. Vui lòng thử lại.";
      toast.error(message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <ShoppingBag className="w-4 h-4" />
            <span>Lịch sử nạp & mua vật phẩm</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 tracking-tight">
            Giao dịch của tôi
          </h1>
          <p className="text-sm text-slate-400">
            Theo dõi trạng thái các lệnh nạp{" "}
            <span className="text-fuchsia-300 font-semibold">GeoGem</span> và
            hóa đơn mua vật phẩm tức thì. Số dư hiện tại:{" "}
            <span className="font-mono font-bold text-fuchsia-300">
              {(profile?.gems ?? 0).toLocaleString("vi-VN")} GeoGem
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => loadOrders(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface hover:bg-panel border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-50 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>{refreshing ? "Đang tải..." : "Làm mới"}</span>
          </button>

          <Link
            href="/checkout"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nạp thêm GeoGem</span>
          </Link>

          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Cửa hàng Gem</span>
          </Link>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-surface border border-slate-800 p-6 space-y-4 animate-pulse"
            >
              <div className="flex justify-between gap-4">
                <div className="h-5 w-44 rounded bg-slate-800" />
                <div className="h-6 w-28 rounded-full bg-slate-800" />
              </div>
              <div className="h-14 w-full rounded-xl bg-obsidian" />
              <div className="h-12 w-full rounded-xl bg-obsidian" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-slate-800 p-12 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
            <Package className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-100">
              Bạn chưa có giao dịch nào
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Hãy nạp GeoGem hoặc ghé Cửa hàng Gem để mở khóa ngay gói vàng,
              skin hình học và vũ khí đặc biệt.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-sm transition-colors"
            >
              <Gem className="w-4 h-4" />
              <span>Nạp GeoGem</span>
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>Cửa hàng Gem</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isCancelling = cancellingId === order.id;
            const isItemPurchase = order.orderType === "item_purchase";
            const gemsAmount = order.gemsAmount ?? 0;

            return (
              <article
                key={order.id}
                className="rounded-2xl bg-surface border border-slate-800 p-5 sm:p-6 space-y-4 shadow-lg shadow-black/20"
              >
                {/* Top Row: ID, Type Pill, Date, Status Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-800/80">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                        Mã GD
                      </span>
                      <code className="font-mono text-xs sm:text-sm font-bold text-cyan-300 bg-obsidian px-2 py-0.5 rounded-md border border-slate-800">
                        #{order.id.slice(0, 10).toUpperCase()}
                      </code>

                      {isItemPurchase ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-rose-500/35 bg-rose-500/15 text-rose-300 font-mono text-xs font-bold">
                          <Gem className="w-3 h-3" />
                          <span>-{gemsAmount.toLocaleString("vi-VN")} GeoGem</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-300 font-mono text-xs font-bold">
                          <Gem className="w-3 h-3" />
                          <span>+{gemsAmount.toLocaleString("vi-VN")} GeoGem</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{formatDateTimeVi(order.createdAt)}</span>
                      </span>

                      {order.paymentMethod && (
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{order.paymentMethod}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {isItemPurchase ? (
                    <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                      <Zap className="w-3.5 h-3.5" />
                      <span>Nhận tức thì</span>
                    </span>
                  ) : (
                    <span
                      className={`self-start sm:self-center inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold ${STATUS_BADGE_STYLES[order.status]}`}
                    >
                      {order.status === "completed"
                        ? "Đã cộng Gem"
                        : ORDER_STATUS_LABELS[order.status]}
                    </span>
                  )}
                </div>

                {/* Topup 3-step approval tracker */}
                {!isItemPurchase && <TopupProgressBar status={order.status} />}

                {/* Items List */}
                <div className="space-y-2">
                  {order.items.map((entry, idx) => (
                    <div
                      key={`${order.id}-${entry.id}-${idx}`}
                      className="flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/80 text-sm"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        {isItemPurchase ? (
                          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                        ) : (
                          <Gem className="w-4 h-4 text-fuchsia-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-100 truncate">
                            {entry.title}
                          </p>
                          <p className="text-xs text-slate-400 font-mono">
                            {isItemPurchase
                              ? `${entry.price.toLocaleString("vi-VN")} GeoGem × ${entry.quantity}`
                              : `${formatVnd(entry.price)} × ${entry.quantity}`}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono font-bold shrink-0 ${
                          isItemPurchase ? "text-fuchsia-300" : "text-slate-200"
                        }`}
                      >
                        {isItemPurchase
                          ? `-${(entry.price * entry.quantity).toLocaleString("vi-VN")} Gem`
                          : formatVnd(entry.price * entry.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Optional Note */}
                {order.note && (
                  <p className="text-xs text-slate-300 bg-obsidian/60 border border-slate-800/70 rounded-xl px-3.5 py-2">
                    <span className="font-semibold text-slate-400">
                      Chi tiết:{" "}
                    </span>
                    {order.note}
                  </p>
                )}

                {/* Bottom Row: Total & Cancel Top-up Button */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {isItemPurchase ? (
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Chi phí GeoGem
                      </span>
                      <span className="font-mono text-lg font-extrabold text-fuchsia-300">
                        -{gemsAmount.toLocaleString("vi-VN")} GeoGem
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Số tiền nạp
                      </span>
                      <span className="font-mono text-xl font-extrabold text-amber-300">
                        {formatVnd(order.totalAmount)}
                      </span>
                    </div>
                  )}

                  {!isItemPurchase && order.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(order.id)}
                      disabled={isCancelling}
                      className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-slate-950 border border-rose-500/35 text-xs font-bold disabled:opacity-50 transition-colors"
                    >
                      {isCancelling ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang hủy...</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Hủy lệnh nạp</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={["customer", "user", "admin"]}>
      <MyOrdersContent />
    </ProtectedRoute>
  );
}
