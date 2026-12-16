"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Terminal,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import {
  evaluatePasswordRules,
  getMailinatorInboxUrl,
  handleLogin,
  handleOAuthLogin,
  handleRegister,
  validateAuthInput,
  type OAuthProvider,
} from "@/controllers/authController";

type AuthMode = "login" | "register";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export default function AuthPage() {
  const router = useRouter();
  const { user, profile, supabaseReady, refreshProfile } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);
  const [mailinatorUrl, setMailinatorUrl] = useState<string | null>(null);

  // Surface OAuth callback error query param if redirected back from /auth/callback
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const callbackError = params.get("error");
    if (callbackError) {
      setErrorMessage(`Đăng nhập không thành công: ${callbackError}`);
    }
  }, []);

  const passwordChecks = useMemo(
    () => evaluatePasswordRules(password),
    [password]
  );

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setConfirmMessage(null);
    setMailinatorUrl(null);
  };

  const onOAuthClick = async (provider: OAuthProvider) => {
    if (submitting || oauthLoading) return;
    setErrorMessage(null);
    setConfirmMessage(null);
    setMailinatorUrl(null);
    setOauthLoading(provider);

    try {
      const result = await handleOAuthLogin(provider);
      if (!result.ok) {
        setErrorMessage(
          result.error ??
            `Không thể đăng nhập bằng ${provider === "google" ? "Google" : "GitHub"}.`
        );
        setOauthLoading(null);
      }
    } catch {
      setErrorMessage("Đã xảy ra lỗi kết nối khi chuyển hướng OAuth.");
      setOauthLoading(null);
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setConfirmMessage(null);
    setMailinatorUrl(null);

    const trimmedEmail = email.trim();
    const trimmedUsername = username.trim();

    const validationError = validateAuthInput(mode, {
      email: trimmedEmail,
      password,
      username: trimmedUsername,
    });

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const result = await handleLogin(trimmedEmail, password);
        if (!result.ok) {
          setErrorMessage(
            result.error ?? "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."
          );
          return;
        }
        await refreshProfile();
        router.push("/play");
      } else {
        const result = await handleRegister(
          trimmedEmail,
          password,
          trimmedUsername
        );
        if (!result.ok) {
          setErrorMessage(
            result.error ?? "Đăng ký thất bại. Vui lòng thử lại sau."
          );
          return;
        }
        if (result.needsEmailConfirm) {
          setConfirmMessage(
            "Đăng ký thành công! Vui lòng kiểm tra hộp thư email của bạn để xác nhận tài khoản trước khi đăng nhập."
          );
          if (trimmedEmail.toLowerCase().endsWith("@mailinator.com")) {
            setMailinatorUrl(getMailinatorInboxUrl(trimmedEmail));
          }
          setPassword("");
          setMode("login");
          return;
        }
        await refreshProfile();
        router.push("/play");
      }
    } catch {
      setErrorMessage("Đã xảy ra lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  // Supabase not configured state
  if (!supabaseReady) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl bg-surface border border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-slate-100">
                Chưa cấu hình Supabase
              </h1>
              <p className="text-sm text-slate-400">
                Tính năng Đăng nhập, Đăng ký, Bảng xếp hạng và Cửa hàng yêu cầu
                biến môi trường Supabase. Bạn vẫn có thể chơi ngay ở Chế độ
                Khách!
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-obsidian border border-slate-800 p-4 space-y-2.5 text-xs font-mono">
            <p className="text-slate-400 font-sans text-xs font-semibold uppercase tracking-wider">
              Hướng dẫn thiết lập nhanh (.env.local)
            </p>
            <pre className="text-cyan-300 overflow-x-auto leading-relaxed">
{`NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>`}
            </pre>
            <p className="text-slate-500 font-sans text-xs pt-1">
              Sau khi tạo file{" "}
              <code className="text-slate-300">.env.local</code> ở thư mục gốc
              dự án và chạy script{" "}
              <code className="text-slate-300">supabase/schema.sql</code> trong
              Supabase SQL Editor, hãy khởi động lại server{" "}
              <code className="text-slate-300">npm.cmd run dev</code>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/play"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Tiếp tục với Chế độ Khách</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-obsidian hover:bg-slate-900 border border-slate-800 text-slate-300 font-medium text-sm transition-colors"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const passwordRuleItems = [
    { key: "minLength", label: "Ít nhất 8 ký tự", passed: passwordChecks.minLength },
    { key: "hasLowercase", label: "Chữ thường (a-z)", passed: passwordChecks.hasLowercase },
    { key: "hasUppercase", label: "Chữ viết hoa (A-Z)", passed: passwordChecks.hasUppercase },
    { key: "hasNumber", label: "Chữ số (0-9)", passed: passwordChecks.hasNumber },
    { key: "hasSpecial", label: "Ký tự đặc biệt (!@#$...)", passed: passwordChecks.hasSpecial },
  ];

  const isAnyActionBusy = submitting || oauthLoading !== null;

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-10 sm:py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 mb-1">
            {mode === "login" ? (
              <LogIn className="w-6 h-6 text-cyan-400" />
            ) : (
              <UserPlus className="w-6 h-6 text-cyan-400" />
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
            {mode === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản mới"}
          </h1>
          <p className="text-sm text-slate-400">
            {mode === "login"
              ? "Lưu điểm số toàn cầu và mang nâng cấp vĩnh viễn vào trận."
              : "Bắt đầu hành trình sinh tồn và tích lũy Vàng ngay hôm nay."}
          </p>
        </div>

        {/* Already logged-in banner */}
        {user && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex items-center justify-between gap-3">
            <div className="text-sm text-emerald-200">
              Bạn đang đăng nhập với tên{" "}
              <span className="font-bold">
                {profile?.username ?? user.email}
              </span>
              .
            </div>
            <Link
              href="/play"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shrink-0 transition-colors"
            >
              Vào chơi
            </Link>
          </div>
        )}

        {/* Main Card */}
        <div className="rounded-2xl bg-surface border border-slate-800 p-6 sm:p-7 shadow-xl space-y-5">
          {/* Tab Switcher */}
          <div
            role="tablist"
            aria-label="Chế độ xác thực"
            className="grid grid-cols-2 p-1 rounded-xl bg-obsidian border border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => switchMode("login")}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mode === "login"
                  ? "bg-panel text-cyan-300 shadow-sm border border-slate-700"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => switchMode("register")}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mode === "register"
                  ? "bg-panel text-cyan-300 shadow-sm border border-slate-700"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              Đăng ký
            </button>
          </div>

          {/* Alerts */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {confirmMessage && (
            <div
              role="status"
              className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 space-y-2 text-sm text-emerald-200"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <span>{confirmMessage}</span>
              </div>
              {mailinatorUrl && (
                <a
                  href={mailinatorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2 pl-6"
                >
                  <span>Mở hộp thư Mailinator để xác nhận</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* OAuth Social Login Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isAnyActionBusy}
              onClick={() => void onOAuthClick("google")}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {oauthLoading === "google" ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              ) : (
                <GoogleIcon className="w-4 h-4" />
              )}
              <span>
                {oauthLoading === "google"
                  ? "Đang chuyển hướng Google..."
                  : "Tiếp tục với Google"}
              </span>
            </button>

            <button
              type="button"
              disabled={isAnyActionBusy}
              onClick={() => void onOAuthClick("github")}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-obsidian hover:bg-slate-900 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {oauthLoading === "github" ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
              ) : (
                <GitHubIcon className="w-4 h-4" />
              )}
              <span>
                {oauthLoading === "github"
                  ? "Đang chuyển hướng GitHub..."
                  : "Tiếp tục với GitHub"}
              </span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-800" />
            <span className="shrink mx-3 text-xs font-mono uppercase tracking-wider text-slate-500">
              hoặc dùng Email
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {mode === "register" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-username"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Tên hiển thị
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={20}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "register" ? 8 : 6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-obsidian border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Live Strong Password Checklist on Register */}
              {mode === "register" && (
                <div className="rounded-xl bg-obsidian/90 border border-slate-800/90 p-3 space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Yêu cầu mật khẩu mạnh:
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {passwordRuleItems.map((rule) => (
                      <li
                        key={rule.key}
                        className={`flex items-center gap-1.5 transition-colors ${
                          rule.passed ? "text-emerald-400" : "text-slate-500"
                        }`}
                      >
                        {rule.passed ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 shrink-0" />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isAnyActionBusy}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-colors shadow-[0_0_20px_-6px_rgba(34,211,238,0.65)] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {mode === "login"
                      ? "Đang đăng nhập..."
                      : "Đang tạo tài khoản..."}
                  </span>
                </>
              ) : mode === "login" ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Đăng nhập</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Đăng ký tài khoản</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800/80 text-center">
            <Link
              href="/play"
              className="text-xs text-slate-400 hover:text-cyan-400 transition-colors"
            >
              Hoặc chơi thử ngay không cần tài khoản (Chế độ Khách) →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
