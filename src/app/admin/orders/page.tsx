"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Gem,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Zap,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import {
  deleteOrder,
  fetchAllOrders,
  updateOrderStatus,
} from "@/models/repositories/orderRepository";
import {
  formatVnd,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
} from "@/models/types";

type StatusFilter = "all" | OrderStatus;

const FILTER_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ tiếp nhận" },
  { key: "processing", label: "Đang xử lý" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "processing",
  "completed",
  "cancelled",
];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case "pending":
      return "bg-amber-500/15 border-amber-500/35 text-amber-300";
    case "processing":
      return "bg-cyan-500/15 border-cyan-500/35 text-cyan-300";
    case "completed":
      return "bg-emerald-500/15 border-emerald-500/35 text-emerald-300";
    case "cancelled":
      return "bg-rose-500/15 border-rose-500/35 text-rose-300";
  }
}

function AdminOrdersContent() {
  const { user } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [confirmDeleteOrder, setConfirmDeleteOrder] =
    useState<OrderRecord | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadOrders = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const fetched = await fetchAllOrders();
        setOrders(fetched);
        if (isManual) {
          toast.success("Đã làm mới toàn bộ đơn hàng.");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách đơn hàng.";
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadOrders(false);
  }, [loadOrders]);

  const countsByStatus = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: orders.length,
      pending: 0,
      processing: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const order of orders) {
      counts[order.status] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        order.id.toLowerCase().includes(keyword) ||
        order.customerName.toLowerCase().includes(keyword) ||
        (order.customerEmail?.toLowerCase().includes(keyword) ?? false)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const handleStatusChange = async (
    order: OrderRecord,
    nextStatus: OrderStatus
  ) => {
    if (!user) {
      toast.error("Phiên đăng nhập không hợp lệ.");
      return;
    }
    if (order.status === nextStatus) return;

    setUpdatingOrderId(order.id);
    try {
      const result = await updateOrderStatus(order.id, nextStatus, user.uid);
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? {
                ...item,
                status: nextStatus,
                updatedBy: user.uid,
                ...(result.gemsCreditedNow > 0 ? { gemsCredited: true } : {}),
              }
            : item
        )
      );
      if (result.gemsCreditedNow > 0) {
        toast.success(
          `Đã duyệt hoàn thành và tự động cộng +${result.gemsCreditedNow} GeoGem vào ví người chơi!`
        );
      } else {
        toast.success(
          `Đã cập nhật đơn #${order.id.slice(0, 8).toUpperCase()} sang "${ORDER_STATUS_LABELS[nextStatus]}".`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể cập nhật trạng thái đơn hàng.";
      toast.error(message);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteOrder) return;
    setDeleting(true);
    try {
      await deleteOrder(confirmDeleteOrder.id);
      setOrders((prev) =>
        prev.filter((item) => item.id !== confirmDeleteOrder.id)
      );
      toast.success(
        `Đã xóa đơn hàng #${confirmDeleteOrder.id.slice(0, 8).toUpperCase()}.`
      );
      setConfirmDeleteOrder(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Không thể xóa đơn hàng.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-mono font-semibold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Quản trị Đơn Hàng Toàn Hệ Thống</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Quản lý &amp; xử lý sâu đơn hàng
          </h1>
          <p className="text-sm text-slate-400">
            Tra cứu giao dịch nạp GeoGem &amp; mua vật phẩm tức thì, điều phối
            mọi trạng thái (tự động cộng Gem khi hoàn thành) và xóa đơn lỗi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders(true)}
          disabled={loading || refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface hover:bg-panel border border-slate-800 text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="rounded-xl bg-surface border border-slate-800 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên khách hàng, email hoặc mã đơn..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                      : "bg-obsidian border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[11px] opacity-80">
                    ({countsByStatus[tab.key]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <section className="rounded-2xl bg-surface border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 rounded-xl bg-panel/60 border border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-200">
                Không có đơn hàng nào khớp tiêu chí.
              </p>
              <p className="text-xs text-slate-400">
                Thử đổi từ khóa tìm kiếm hoặc chọn bộ lọc trạng thái khác.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-obsidian/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Mã đơn &amp; Loại</th>
                  <th className="py-3.5 px-4">Khách hàng</th>
                  <th className="py-3.5 px-4">Chi tiết giao dịch</th>
                  <th className="py-3.5 px-4">Giá trị &amp; GeoGem</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Quản trị</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredOrders.map((order) => {
                  const isBusy = updatingOrderId === order.id;
                  const isItemPurchase = order.orderType === "item_purchase";
                  const gemsAmount = order.gemsAmount ?? 0;

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-panel/40 transition-colors align-top"
                    >
                      <td className="py-4 px-4 whitespace-nowrap space-y-1.5">
                        <div className="font-mono text-xs font-bold text-cyan-300">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </div>
                        <div>
                          {isItemPurchase ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/35 text-violet-300 text-[11px] font-semibold">
                              <Zap className="w-3 h-3" />
                              <span>Mua tức thì</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-fuchsia-500/15 border border-fuchsia-500/35 text-fuchsia-300 text-[11px] font-semibold">
                              <Gem className="w-3 h-3" />
                              <span>Nạp GeoGem</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDateTime(order.createdAt)}
                        </div>
                      </td>

                      <td className="py-4 px-4 min-w-[180px]">
                        <div className="font-semibold text-slate-100">
                          {order.customerName}
                        </div>
                        {order.customerEmail && (
                          <div className="text-xs text-slate-400 mt-0.5">
                            {order.customerEmail}
                          </div>
                        )}
                        {order.customerPhone && (
                          <div className="text-xs font-mono text-slate-500 mt-0.5">
                            {order.customerPhone}
                          </div>
                        )}
                        {order.note && (
                          <div className="mt-1.5 text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-md px-2 py-1">
                            Ghi chú: {order.note}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 min-w-[220px]">
                        <ul className="space-y-1 text-xs text-slate-300">
                          {order.items.map((entry, idx) => (
                            <li
                              key={`${entry.id}-${idx}`}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                <span className="font-mono text-cyan-300">
                                  {entry.quantity}x
                                </span>{" "}
                                {entry.title}
                              </span>
                              <span className="font-mono text-slate-400 shrink-0">
                                {isItemPurchase
                                  ? `${entry.price * entry.quantity} Gem`
                                  : formatVnd(entry.price * entry.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap space-y-1.5">
                        {isItemPurchase ? (
                          <>
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 font-mono text-xs font-bold">
                                <Gem className="w-3.5 h-3.5" />
                                <span>-{gemsAmount} Gem</span>
                              </span>
                            </div>
                            {order.paymentMethod && (
                              <div className="text-[11px] text-slate-400">
                                {order.paymentMethod}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="font-mono font-bold text-amber-300">
                              {formatVnd(order.totalAmount)}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-fuchsia-500/15 border border-fuchsia-500/35 text-fuchsia-300 font-mono text-[11px] font-bold">
                                <Gem className="w-3 h-3" />
                                <span>+{gemsAmount} Gem</span>
                              </span>
                              {order.gemsCredited && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Đã cộng Gem</span>
                                </span>
                              )}
                            </div>
                            {order.paymentMethod && (
                              <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                <CreditCard className="w-3 h-3 text-slate-500" />
                                <span>{order.paymentMethod}</span>
                              </div>
                            )}
                          </>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-semibold ${getStatusBadgeClass(order.status)}`}
                        >
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex flex-col items-end gap-2">
                          <div className="inline-flex items-center gap-1.5">
                            {isBusy && (
                              <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                            )}
                            <select
                              aria-label={`Điều chỉnh trạng thái đơn ${order.id}`}
                              value={order.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleStatusChange(
                                  order,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-obsidian border border-slate-700 focus:border-cyan-500/60 focus:outline-none text-xs font-medium text-slate-100 disabled:opacity-50"
                            >
                              {STATUS_OPTIONS.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {ORDER_STATUS_LABELS[statusOption]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteOrder(order)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa đơn lỗi</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete Order Confirmation Modal */}
      {confirmDeleteOrder && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-order-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface border border-rose-500/35 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2
                  id="delete-order-title"
                  className="text-base font-bold text-slate-100"
                >
                  Xác nhận xóa đơn hàng lỗi
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Bạn có chắc muốn xóa vĩnh viễn đơn hàng{" "}
                  <strong className="font-mono text-cyan-300">
                    #{confirmDeleteOrder.id.slice(0, 8).toUpperCase()}
                  </strong>{" "}
                  của khách{" "}
                  <strong className="text-slate-100">
                    {confirmDeleteOrder.customerName}
                  </strong>{" "}
                  (
                  {confirmDeleteOrder.orderType === "item_purchase"
                    ? `-${confirmDeleteOrder.gemsAmount ?? 0} Gem`
                    : `${formatVnd(confirmDeleteOrder.totalAmount)} · +${confirmDeleteOrder.gemsAmount ?? 0} Gem`}
                  )? Hành động này không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOrder(null)}
                className="px-4 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 text-sm font-bold transition-colors disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Xóa đơn lỗi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminOrdersContent />
    </ProtectedRoute>
  );
}
