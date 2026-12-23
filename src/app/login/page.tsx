"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LogIn,
  Mail,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import {
  getRedirectPathByRole,
  validateLoginInput,
} from "@/controllers/authController";

export default function LoginPage() {
  const router = useRouter();
  const { login, firebaseReady } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validateLoginInput(email, password);
    if (validationError) {
      setErrorMsg(validationError);
      toast.error(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.ok) {
        const message = res.error ?? "Đăng nhập thất bại. Vui lòng thử lại.";
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      if (res.status === "locked") {
        const lockedMessage =
          "Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.";
        setErrorMsg(lockedMessage);
        toast.error(lockedMessage);
        return;
      }

      toast.success("Đăng nhập thành công!");
      const destination = getRedirectPathByRole(res.role ?? "customer");
      router.push(destination);
    } catch (err) {
      const fallback =
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi đăng nhập.";
      setErrorMsg(fallback);
      toast.error(fallback);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-md space-y-5">
        {/* Firebase setup hint */}
        {!firebaseReady && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-amber-100">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Firebase chưa được cấu hình. Hãy thiết lập các biến{" "}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-obsidian text-amber-300">
                NEXT_PUBLIC_FIREBASE_*
              </code>{" "}
              trong tệp{" "}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-obsidian text-amber-300">
                .env.local
              </code>{" "}
              để sử dụng đăng nhập.
            </p>
          </div>
        )}

        <div className="rounded-2xl bg-surface border border-slate-800 p-6 sm:p-8 shadow-2xl shadow-black/30 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400">
              <LogIn className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-50 tracking-tight">
              Đăng nhập
            </h1>
            <p className="text-sm text-slate-400">
              Truy cập tài khoản GeoSurvivor của bạn
            </p>
          </div>

          {/* Inline Error Alert */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-snug">{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 disabled:opacity-60 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  Mật khẩu
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 disabled:opacity-60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !firebaseReady}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm transition-colors shadow-[0_0_24px_-8px_rgba(34,211,238,0.7)]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang đăng nhập...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Đăng nhập</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <p className="text-center text-sm text-slate-400 pt-2 border-t border-slate-800/80">
            Chưa có tài khoản?{" "}
            <Link
              href="/register"
              className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
