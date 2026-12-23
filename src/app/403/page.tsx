"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Home, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { getRedirectPathByRole } from "@/controllers/authController";
import type { UserRole } from "@/models/types";

function getRoleAreaLabel(role: UserRole | null): {
  href: string;
  label: string;
} {
  if (!role) {
    return { href: "/login", label: "Đến trang đăng nhập" };
  }
  const href = getRedirectPathByRole(role);
  if (role === "admin") {
    return { href, label: "Về khu vực Quản trị" };
  }
  if (role === "user") {
    return { href, label: "Về khu vực Nhân viên" };
  }
  return { href: "/explore", label: "Khám phá vật phẩm" };
}

export default function ForbiddenPage() {
  const { role } = useAuth();
  const allowedArea = getRoleAreaLabel(role);

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl bg-surface border border-rose-500/30 p-7 sm:p-8 text-center space-y-6 shadow-2xl shadow-black/30">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-rose-400">
            Lỗi 403 — Không đủ quyền
          </p>
          <h1 className="text-2xl font-extrabold text-slate-50 tracking-tight">
            Truy cập bị từ chối
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Tài khoản của bạn không có quyền truy cập vào khu vực này. Vui lòng
            quay lại trang chủ hoặc chuyển tới phân khu phù hợp với vai trò của
            bạn.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-panel hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors"
          >
            <Home className="w-4 h-4 text-cyan-400" />
            <span>Trang chủ</span>
          </Link>

          <Link
            href={allowedArea.href}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
          >
            <span>{allowedArea.label}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
