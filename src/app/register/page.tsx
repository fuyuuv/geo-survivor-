"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Circle,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import {
  evaluatePasswordRules,
  validateRegisterInput,
} from "@/controllers/authController";

export default function RegisterPage() {
  const router = useRouter();
  const { register, firebaseReady } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const passwordChecks = useMemo(
    () => evaluatePasswordRules(password),
    [password]
  );

  const checklistItems = [
    { key: "minLength", label: "Ít nhất 8 ký tự", passed: passwordChecks.minLength },
    {
      key: "hasLowercase",
      label: "Có chữ cái thường (a-z)",
      passed: passwordChecks.hasLowercase,
    },
    {
      key: "hasUppercase",
      label: "Có chữ cái viết hoa (A-Z)",
      passed: passwordChecks.hasUppercase,
    },
    { key: "hasNumber", label: "Có chữ số (0-9)", passed: passwordChecks.hasNumber },
    {
      key: "hasSpecial",
      label: "Có ký tự đặc biệt (!@#$...)",
      passed: passwordChecks.hasSpecial,
    },
  ];

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validateRegisterInput({
      fullName,
      email,
      password,
      confirmPassword,
    });

    if (validationError) {
      setErrorMsg(validationError);
      toast.error(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const res = await register(email, password, fullName);
      if (!res.ok) {
        const message = res.error ?? "Đăng ký thất bại. Vui lòng thử lại.";
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      toast.success(
        res.verificationSent
          ? "Đăng ký thành công! Đã gửi thư xác minh về hộp thư email của bạn."
          : "Đăng ký tài khoản thành công!"
      );
      router.push("/");
    } catch (err) {
      const fallback =
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi đăng ký.";
      setErrorMsg(fallback);
      toast.error(fallback);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-md space-y-5">
        {!firebaseReady && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-amber-100">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Firebase chưa được cấu hình. Vui lòng bổ sung biến môi trường{" "}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-obsidian text-amber-300">
                NEXT_PUBLIC_FIREBASE_*
              </code>{" "}
              trong{" "}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-obsidian text-amber-300">
                .env.local
              </code>{" "}
              để đăng ký tài khoản.
            </p>
          </div>
        )}

        <div className="rounded-2xl bg-surface border border-slate-800 p-6 sm:p-8 shadow-2xl shadow-black/30 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <UserPlus className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-50 tracking-tight">
              Tạo tài khoản
            </h1>
            <p className="text-sm text-slate-400">
              Tham gia đấu trường và mua sắm vật phẩm GeoSurvivor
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
                htmlFor="register-fullname"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Họ tên
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-fullname"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={submitting}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 disabled:opacity-60 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-email"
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

            <div className="space-y-2">
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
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

              {/* Live 5-item Strong Password Checklist */}
              <div className="rounded-xl bg-obsidian border border-slate-800/90 p-3 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Yêu cầu mật khẩu mạnh
                </p>
                <ul className="space-y-1">
                  {checklistItems.map((rule) => (
                    <li
                      key={rule.key}
                      className={`flex items-center gap-2 text-xs transition-colors ${
                        rule.passed ? "text-emerald-400" : "text-slate-500"
                      }`}
                    >
                      {rule.passed ? (
                        <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 shrink-0 text-slate-600" />
                      )}
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Xác nhận mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 disabled:opacity-60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "Ẩn mật khẩu xác nhận"
                      : "Hiện mật khẩu xác nhận"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showConfirmPassword ? (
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
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm transition-colors shadow-[0_0_24px_-8px_rgba(16,185,129,0.7)]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tạo tài khoản...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Đăng ký</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <p className="text-center text-sm text-slate-400 pt-2 border-t border-slate-800/80">
            Đã có tài khoản?{" "}
            <Link
              href="/login"
              className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
