"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  Package,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { fetchAllItems } from "@/models/repositories/itemRepository";
import { fetchAllOrders } from "@/models/repositories/orderRepository";
import {
  formatVnd,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
  type StoreItem,
} from "@/models/types";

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

function StaffDashboardContent() {
  const { profile, role } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [fetchedOrders, fetchedItems] = await Promise.all([
          fetchAllOrders(),
          fetchAllItems(),
        ]);
        setOrders(fetchedOrders);
        setItems(fetchedItems);
        if (isManualRefresh) {
          toast.success("Đã làm mới dữ liệu bàn làm việc.");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu từ Firestore.";
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const stats = useMemo(() => {
    let pending = 0;
    let processing = 0;
    let completed = 0;

    for (const order of orders) {
      if (order.status === "pending") pending += 1;
      else if (order.status === "processing") processing += 1;
      else if (order.status === "completed") completed += 1;
    }

    const publishedItems = items.filter((item) => item.isPublished).length;
    return {
      pending,
      processing,
      completed,
      publishedItems,
      totalItems: items.length,
    };
  }, [orders, items]);

  const actionableOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "pending" || order.status === "processing"
      ),
    [orders]
  );

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-mono font-semibold uppercase tracking-wider">
            <Briefcase className="w-3.5 h-3.5" />
            <span>
              {role === "admin"
                ? "Chế độ Nhân viên (Admin)"
                : "Bàn làm việc Nhân viên"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Xin chào, {profile?.fullName ?? "Nhân viên"}
          </h1>
          <p className="text-sm text-slate-400">
            Theo dõi nhanh các đơn hàng chờ tiếp nhận, đơn đang xử lý và kho vật
            phẩm đang hiển thị.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface hover:bg-panel border border-slate-800 text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>
          <Link
            href="/staff/items"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface hover:bg-panel border border-slate-800 hover:border-purple-500/40 text-slate-200 text-sm font-medium transition-colors"
          >
            <Package className="w-4 h-4 text-purple-400" />
            <span>Quản lý vật phẩm</span>
          </Link>
          <Link
            href="/staff/orders"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Xử lý đơn hàng</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-surface border border-slate-800 p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-28 rounded bg-slate-800" />
              <div className="h-8 w-20 rounded bg-slate-800" />
              <div className="h-3 w-36 rounded bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-surface border border-slate-800 hover:border-amber-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Đơn chờ tiếp nhận
              </span>
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-mono font-bold text-amber-300">
              {stats.pending}
            </div>
            <p className="text-xs text-slate-500">
              Cần xác nhận và chuyển sang xử lý sớm
            </p>
          </div>

          <div className="rounded-xl bg-surface border border-slate-800 hover:border-cyan-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Đơn đang xử lý
              </span>
              <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Wrench className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-mono font-bold text-cyan-300">
              {stats.processing}
            </div>
            <p className="text-xs text-slate-500">
              Đang giao vật phẩm hoặc chờ hoàn tất
            </p>
          </div>

          <div className="rounded-xl bg-surface border border-slate-800 hover:border-emerald-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Đơn hoàn thành
              </span>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-mono font-bold text-emerald-300">
              {stats.completed}
            </div>
            <p className="text-xs text-slate-500">
              Tổng số đơn đã xử lý thành công
            </p>
          </div>

          <div className="rounded-xl bg-surface border border-slate-800 hover:border-purple-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Vật phẩm đang hiển thị
              </span>
              <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-mono font-bold text-purple-300">
                {stats.publishedItems}
              </span>
              <span className="text-xs font-mono text-slate-500">
                / {stats.totalItems} tổng
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Đang mở bán trên trang Khám phá
            </p>
          </div>
        </div>
      )}

      {/* Actionable Work Queue Table */}
      <section className="rounded-2xl bg-surface border border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Danh sách đầu việc cần xử lý
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tất cả đơn hàng ở trạng thái Chờ tiếp nhận và Đang xử lý (
              {actionableOrders.length} đơn)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/staff/items"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300 hover:text-purple-200 transition-colors"
            >
              <span>Cập nhật vật phẩm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/staff/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              <span>Mở trang xử lý đơn</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 rounded-lg bg-panel/60 border border-slate-800/80 animate-pulse"
              />
            ))}
          </div>
        ) : actionableOrders.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-200">
                Tuyệt vời! Hiện không còn đơn hàng tồn đọng.
              </p>
              <p className="text-xs text-slate-400">
                Bạn có thể kiểm tra toàn bộ lịch sử đơn hoặc cập nhật thêm vật
                phẩm mới cho cửa hàng.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/staff/orders"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5 text-cyan-400" />
                <span>Xem tất cả đơn hàng</span>
              </Link>
              <Link
                href="/staff/items"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
              >
                <Package className="w-3.5 h-3.5 text-purple-400" />
                <span>Quản lý nội dung vật phẩm</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-obsidian/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Vật phẩm đặt mua</th>
                  <th className="py-3 px-4">Tổng tiền</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {actionableOrders.map((order) => {
                  const totalQty = order.items.reduce(
                    (acc, item) => acc + item.quantity,
                    0
                  );
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-panel/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-cyan-300 whitespace-nowrap">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-100">
                          {order.customerName}
                        </div>
                        {order.customerEmail && (
                          <div className="text-xs text-slate-500">
                            {order.customerEmail}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="text-xs text-slate-200 truncate">
                          {order.items
                            .map((entry) => `${entry.quantity}x ${entry.title}`)
                            .join(", ")}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Tổng {totalQty} sản phẩm
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-amber-300 whitespace-nowrap">
                        {formatVnd(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-semibold ${getStatusBadgeClass(order.status)}`}
                        >
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          href="/staff/orders"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition-colors"
                        >
                          <span>Xử lý ngay</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Workspace Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/staff/orders"
          className="group rounded-xl bg-surface border border-slate-800 hover:border-cyan-500/45 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">
                Trung tâm xử lý đơn hàng
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tiếp nhận, cập nhật tiến độ và hoàn tất đơn mua của khách hàng.
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 transition-colors shrink-0" />
        </Link>

        <Link
          href="/staff/items"
          className="group rounded-xl bg-surface border border-slate-800 hover:border-purple-500/45 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                Quản lý nội dung vật phẩm
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Thêm mới vật phẩm và chỉnh sửa mô tả, giá bán, trạng thái hiển
                thị.
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-300 transition-colors shrink-0" />
        </Link>
      </div>

      {refreshing && (
        <div className="fixed bottom-5 left-5 z-30 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface/95 border border-slate-700 text-xs text-slate-300 shadow-xl">
          <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
          <span>Đang đồng bộ Firestore...</span>
        </div>
      )}
    </div>
  );
}

export default function StaffDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["user", "admin"]}>
      <StaffDashboardContent />
    </ProtectedRoute>
  );
}
