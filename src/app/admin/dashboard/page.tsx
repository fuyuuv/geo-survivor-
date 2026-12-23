"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Coins,
  LayoutDashboard,
  Package,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useToast } from "@/components/ToastProvider";
import { fetchAllItems } from "@/models/repositories/itemRepository";
import { fetchAllOrders } from "@/models/repositories/orderRepository";
import { listAllUsers } from "@/models/repositories/userRepository";
import {
  formatVnd,
  ITEM_CATEGORIES,
  ORDER_STATUS_LABELS,
  type ItemCategory,
  type OrderRecord,
  type OrderStatus,
  type StoreItem,
  type UserProfile,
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

const ORDER_CHART_META: {
  status: OrderStatus;
  barClass: string;
  dotClass: string;
}[] = [
  { status: "pending", barClass: "bg-amber-400", dotClass: "bg-amber-400" },
  { status: "processing", barClass: "bg-cyan-400", dotClass: "bg-cyan-400" },
  {
    status: "completed",
    barClass: "bg-emerald-400",
    dotClass: "bg-emerald-400",
  },
  { status: "cancelled", barClass: "bg-rose-400", dotClass: "bg-rose-400" },
];

const CATEGORY_BAR_CLASSES: Record<ItemCategory, string> = {
  "Gói Vàng": "bg-amber-400",
  "Skin Hình Học": "bg-cyan-400",
  "Vũ Khí Đặc Biệt": "bg-purple-400",
  "Thẻ Tăng Sức Mạnh": "bg-emerald-400",
};

function AdminDashboardContent() {
  const toast = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadAnalytics = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [fetchedUsers, fetchedOrders, fetchedItems] = await Promise.all([
          listAllUsers(),
          fetchAllOrders(),
          fetchAllItems(),
        ]);
        setUsers(fetchedUsers);
        setOrders(fetchedOrders);
        setItems(fetchedItems);
        if (isManual) {
          toast.success("Đã cập nhật số liệu tổng quan hệ thống.");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu thống kê từ Firestore.";
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const kpi = useMemo(() => {
    let adminCount = 0;
    let staffCount = 0;
    let customerCount = 0;
    for (const account of users) {
      if (account.role === "admin") adminCount += 1;
      else if (account.role === "user") staffCount += 1;
      else customerCount += 1;
    }

    const orderStatusCounts: Record<OrderStatus, number> = {
      pending: 0,
      processing: 0,
      completed: 0,
      cancelled: 0,
    };
    let completedRevenue = 0;
    for (const order of orders) {
      orderStatusCounts[order.status] += 1;
      if (order.status === "completed") {
        completedRevenue += order.totalAmount;
      }
    }

    const publishedItems = items.filter((i) => i.isPublished).length;
    const categoryCounts: Record<ItemCategory, number> = {
      "Gói Vàng": 0,
      "Skin Hình Học": 0,
      "Vũ Khí Đặc Biệt": 0,
      "Thẻ Tăng Sức Mạnh": 0,
    };
    for (const item of items) {
      if (item.category in categoryCounts) {
        categoryCounts[item.category] += 1;
      }
    }

    return {
      totalUsers: users.length,
      adminCount,
      staffCount,
      customerCount,
      completedRevenue,
      totalOrders: orders.length,
      pendingOrders: orderStatusCounts.pending,
      orderStatusCounts,
      publishedItems,
      totalItems: items.length,
      categoryCounts,
    };
  }, [users, orders, items]);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-mono font-semibold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Trung tâm Quản trị Hệ thống</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Tổng quan GeoSurvivor Admin
          </h1>
          <p className="text-sm text-slate-400">
            Số liệu thời gian thực từ Cloud Firestore về người dùng, doanh thu,
            đơn hàng và danh mục vật phẩm.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics(true)}
          disabled={loading || refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface hover:bg-panel border border-slate-800 text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* 4 Real Firestore KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-surface border border-slate-800 p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-28 rounded bg-slate-800" />
              <div className="h-8 w-32 rounded bg-slate-800" />
              <div className="h-3 w-40 rounded bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Users */}
          <div className="rounded-xl bg-surface border border-slate-800 hover:border-cyan-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Tổng số tài khoản
              </span>
              <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-mono font-bold text-slate-100">
              {kpi.totalUsers}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                Admin: {kpi.adminCount}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300">
                NV: {kpi.staffCount}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                KH: {kpi.customerCount}
              </span>
            </div>
          </div>

          {/* KPI 2: Completed Revenue */}
          <div className="rounded-xl bg-surface border border-slate-800 hover:border-emerald-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Tổng doanh thu
              </span>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Coins className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-300 truncate">
              {formatVnd(kpi.completedRevenue)}
            </div>
            <p className="text-xs text-slate-500">
              Tính trên {kpi.orderStatusCounts.completed} đơn hàng đã hoàn thành
            </p>
          </div>

          {/* KPI 3: Total Orders */}
          <div className="rounded-xl bg-surface border border-slate-800 hover:border-amber-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Tổng số đơn hàng
              </span>
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <ClipboardList className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-mono font-bold text-slate-100">
              {kpi.totalOrders}
            </div>
            <p className="text-xs text-amber-300/90 font-medium">
              {kpi.pendingOrders} đơn đang chờ tiếp nhận
            </p>
          </div>

          {/* KPI 4: Store Items */}
          <div className="rounded-xl bg-surface border border-slate-800 hover:border-purple-500/40 transition-colors p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Tổng số vật phẩm
              </span>
              <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-mono font-bold text-purple-300">
                {kpi.publishedItems}
              </span>
              <span className="text-sm font-mono text-slate-500">
                / {kpi.totalItems} tổng
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Vật phẩm đang hiển thị công khai trên cửa hàng
            </p>
          </div>
        </div>
      )}

      {/* Tailwind Geometric Bar Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Orders by Status */}
        <section className="rounded-2xl bg-surface border border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <span>Phân bố đơn hàng theo trạng thái</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Tỷ trọng trên tổng số {kpi.totalOrders} đơn hàng
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              Chi tiết →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2 animate-pulse">
                  <div className="h-3.5 w-32 rounded bg-slate-800" />
                  <div className="h-3 w-full rounded-full bg-slate-800" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {ORDER_CHART_META.map(({ status, barClass, dotClass }) => {
                const count = kpi.orderStatusCounts[status];
                const pct =
                  kpi.totalOrders > 0
                    ? Math.round((count / kpi.totalOrders) * 100)
                    : 0;
                return (
                  <div key={status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-200">
                        <span
                          className={`w-2.5 h-2.5 rounded-sm ${dotClass}`}
                        />
                        {ORDER_STATUS_LABELS[status]}
                      </span>
                      <span className="font-mono text-slate-300">
                        {count} đơn{" "}
                        <span className="text-slate-500">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-obsidian border border-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Chart 2: Items by Category */}
        <section className="rounded-2xl bg-surface border border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4 text-purple-400" />
                <span>Phân bố vật phẩm theo danh mục</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Tỷ trọng trên tổng số {kpi.totalItems} vật phẩm
              </p>
            </div>
            <Link
              href="/admin/items"
              className="text-xs font-semibold text-purple-300 hover:text-purple-200 transition-colors"
            >
              Kho vật phẩm →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2 animate-pulse">
                  <div className="h-3.5 w-36 rounded bg-slate-800" />
                  <div className="h-3 w-full rounded-full bg-slate-800" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {ITEM_CATEGORIES.map((category) => {
                const count = kpi.categoryCounts[category];
                const pct =
                  kpi.totalItems > 0
                    ? Math.round((count / kpi.totalItems) * 100)
                    : 0;
                const barClass = CATEGORY_BAR_CLASSES[category];
                return (
                  <div key={category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-200">
                        <span
                          className={`w-2.5 h-2.5 rounded-sm ${barClass}`}
                        />
                        {category}
                      </span>
                      <span className="font-mono text-slate-300">
                        {count} món{" "}
                        <span className="text-slate-500">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-obsidian border border-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/users"
          className="group rounded-xl bg-surface border border-slate-800 hover:border-cyan-500/45 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">
                Quản lý người dùng
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Phân quyền RBAC &amp; khóa tài khoản
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 shrink-0" />
        </Link>

        <Link
          href="/admin/items"
          className="group rounded-xl bg-surface border border-slate-800 hover:border-purple-500/45 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                Quản lý kho vật phẩm
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                CRUD toàn phần &amp; tạo dữ liệu mẫu
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-300 shrink-0" />
        </Link>

        <Link
          href="/admin/orders"
          className="group rounded-xl bg-surface border border-slate-800 hover:border-amber-500/45 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                Quản lý toàn bộ đơn hàng
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Điều phối trạng thái &amp; xóa đơn lỗi
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-300 shrink-0" />
        </Link>
      </div>

      {/* Recent Orders Table */}
      <section className="rounded-2xl bg-surface border border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Đơn hàng gần đây
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              6 giao dịch mới nhất được ghi nhận trên hệ thống
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-12 rounded-lg bg-panel/60 border border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-200">
              Chưa có đơn hàng nào được tạo.
            </p>
            <p className="text-xs text-slate-400">
              Khi khách hàng đặt mua vật phẩm, đơn hàng sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-obsidian/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">Tổng tiền</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {recentOrders.map((order) => (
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
                    <td className="py-3.5 px-4 max-w-xs text-xs text-slate-300 truncate">
                      {order.items
                        .map((item) => `${item.quantity}x ${item.title}`)
                        .join(", ")}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-amber-300 whitespace-nowrap">
                      {formatVnd(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${getStatusBadgeClass(order.status)}`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-slate-400 whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
