"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import type { UserRole } from "@/models/types";

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, profile, role, isLocked, loading, logout } = useAuth();

  const isUnauthorized =
    !loading &&
    Boolean(user) &&
    !isLocked &&
    Boolean(allowedRoles && allowedRoles.length > 0) &&
    (!role || !allowedRoles!.includes(role));

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (isLocked) {
      return;
    }

    if (isUnauthorized) {
      router.replace("/403");
    }
  }, [loading, user, isLocked, isUnauthorized, router]);

  // 1. Loading auth/role state
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-20">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-sm text-slate-400 font-medium">
          Đang kiểm tra quyền truy cập...
        </p>
      </div>
    );
  }

  // 2. Not signed in (redirecting to /login)
  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-20">
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
        <p className="text-sm text-slate-400">
          Đang chuyển hướng đến trang đăng nhập...
        </p>
      </div>
    );
  }

  // 3. Locked account screen
  if (isLocked) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl bg-surface border border-rose-500/35 p-7 text-center space-y-5 shadow-2xl">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-100">
              Tài khoản đã bị khóa
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Tài khoản{" "}
              <span className="font-semibold text-slate-200">
                {profile?.email ?? user.email}
              </span>{" "}
              hiện đang bị quản trị viên tạm khóa. Vui lòng liên hệ bộ phận hỗ
              trợ hoặc đăng xuất để dùng tài khoản khác.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace("/login");
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-sm transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    );
  }

  // 4. Unauthorized role (redirecting to /403)
  if (isUnauthorized) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-20">
        <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
        <p className="text-sm text-slate-400">
          Không đủ quyền truy cập, đang chuyển hướng...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
