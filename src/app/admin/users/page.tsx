"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Coins,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Unlock,
  Users,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import {
  listAllUsers,
  updateUserRoleAndStatus,
} from "@/models/repositories/userRepository";
import type { UserProfile, UserRole, UserStatus } from "@/models/types";

type RoleFilter = "all" | UserRole;

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Quản trị viên",
  user: "Nhân viên",
  customer: "Khách hàng",
};

const ROLE_FILTER_TABS: { key: RoleFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "admin", label: "Admin" },
  { key: "user", label: "Nhân viên" },
  { key: "customer", label: "Khách hàng" },
];

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function AdminUsersContent() {
  const { user } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const fetched = await listAllUsers();
        setUsers(fetched);
        if (isManual) {
          toast.success("Đã làm mới danh sách người dùng.");
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách tài khoản từ Firestore.";
        toast.error(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    void loadUsers(false);
  }, [loadUsers]);

  const roleCounts = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: users.length,
      admin: 0,
      user: 0,
      customer: 0,
    };
    for (const u of users) {
      counts[u.role] += 1;
    }
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!keyword) return true;
      return (
        u.fullName.toLowerCase().includes(keyword) ||
        u.email.toLowerCase().includes(keyword)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const handleRoleChange = async (target: UserProfile, nextRole: UserRole) => {
    if (target.uid === user?.uid) {
      toast.error("Không thể tự thay đổi quyền của chính tài khoản đang đăng nhập.");
      return;
    }
    if (target.role === nextRole) return;

    setBusyUid(target.uid);
    try {
      await updateUserRoleAndStatus(target.uid, { role: nextRole });
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === target.uid ? { ...item, role: nextRole } : item
        )
      );
      toast.success(
        `Đã chuyển quyền của ${target.fullName} thành "${ROLE_LABELS[nextRole]}".`
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể cập nhật vai trò người dùng.";
      toast.error(message);
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleLock = async (target: UserProfile) => {
    if (target.uid === user?.uid) {
      toast.error("Không thể tự khóa tài khoản quản trị đang đăng nhập.");
      return;
    }

    const nextStatus: UserStatus =
      target.status === "locked" ? "active" : "locked";
    setBusyUid(target.uid);
    try {
      await updateUserRoleAndStatus(target.uid, { status: nextStatus });
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === target.uid ? { ...item, status: nextStatus } : item
        )
      );
      toast.success(
        nextStatus === "locked"
          ? `Đã khóa tài khoản ${target.email}.`
          : `Đã mở khóa tài khoản ${target.email}.`
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể cập nhật trạng thái tài khoản.";
      toast.error(message);
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-mono font-semibold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Quản trị tài khoản &amp; RBAC</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Quản lý người dùng
          </h1>
          <p className="text-sm text-slate-400">
            Phân quyền vai trò (Khách hàng, Nhân viên, Quản trị viên) và kiểm
            soát trạng thái hoạt động của từng tài khoản.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers(true)}
          disabled={loading || refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface hover:bg-panel border border-slate-800 text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 text-cyan-400 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Search + Role Filter */}
      <div className="rounded-xl bg-surface border border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo họ tên hoặc địa chỉ email..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-obsidian border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_FILTER_TABS.map((tab) => {
            const active = roleFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                    : "bg-obsidian border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">
                  ({roleCounts[tab.key]})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Users Table */}
      <section className="rounded-2xl bg-surface border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 rounded-xl bg-panel/60 border border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-xl bg-panel border border-slate-700 flex items-center justify-center text-slate-400">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-200">
                Không tìm thấy tài khoản nào phù hợp.
              </p>
              <p className="text-xs text-slate-400">
                Thử thay đổi từ khóa tìm kiếm hoặc chọn bộ lọc vai trò khác.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-obsidian/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Người dùng</th>
                  <th className="py-3.5 px-4">Vai trò (RBAC)</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Vàng</th>
                  <th className="py-3.5 px-4">Ngày tạo</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredUsers.map((target) => {
                  const isSelf = target.uid === user?.uid;
                  const isBusy = busyUid === target.uid;
                  const isLocked = target.status === "locked";

                  return (
                    <tr
                      key={target.uid}
                      className="hover:bg-panel/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-100">
                            {target.fullName}
                          </span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-mono font-bold text-cyan-300">
                              BẠN
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {target.email}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <select
                            aria-label={`Chọn vai trò cho ${target.email}`}
                            value={target.role}
                            disabled={isSelf || isBusy}
                            title={
                              isSelf
                                ? "Không thể tự thay đổi quyền của chính bạn"
                                : "Thay đổi vai trò tài khoản"
                            }
                            onChange={(e) =>
                              void handleRoleChange(
                                target,
                                e.target.value as UserRole
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-obsidian border border-slate-700 focus:border-cyan-500/60 focus:outline-none text-xs font-medium text-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <option value="customer">
                              customer — Khách hàng
                            </option>
                            <option value="user">user — Nhân viên</option>
                            <option value="admin">admin — Quản trị viên</option>
                          </select>
                          {isBusy && (
                            <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-300">
                            <Lock className="w-3 h-3" />
                            Đã khóa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            Hoạt động
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-300">
                          <Coins className="w-3.5 h-3.5 text-amber-400" />
                          {(target.gold ?? 0).toLocaleString("vi-VN")}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                        {formatDate(target.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          title={
                            isSelf
                              ? "Không thể tự khóa tài khoản đang đăng nhập"
                              : isLocked
                                ? "Mở khóa tài khoản"
                                : "Khóa tài khoản"
                          }
                          onClick={() => void handleToggleLock(target)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                            isLocked
                              ? "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-300"
                              : "bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300"
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isLocked ? (
                            <Unlock className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>{isLocked ? "Mở khóa" : "Khóa"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminUsersContent />
    </ProtectedRoute>
  );
}
