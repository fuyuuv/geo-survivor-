"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const { resetPassword, firebaseReady } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMessage("Vui lòng nhập địa chỉ email tài khoản của bạn.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setErrorMessage("Địa chỉ email không hợp lệ.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword(trimmed);
      if (!res.ok) {
        const msg = res.error ?? "Không thể gửi email đặt lại mật khẩu.";
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      setSentEmail(trimmed);
      setCooldown(60);
      toast.success("Đã gửi email xác nhận đặt lại mật khẩu!");
    } catch {
      const msg = "Đã xảy ra lỗi kết nối. Vui lòng thử lại.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const mailinatorInboxUrl =
    sentEmail && sentEmail.toLowerCase().endsWith("@mailinator.com")
      ? `https://www.mailinator.com/v4/public/inboxes.jsp?to=${encodeURIComponent(
          sentEmail.slice(0, -"@mailinator.com".length)
        )}`
      : null;

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 mb-1">
            <KeyRound className="w-6 h-6 text-cyan-400" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
            Quên mật khẩu
          </h1>
          <p className="text-sm text-slate-400">
            Nhập email tài khoản để nhận thư xác nhận đặt lại mật khẩu từ hệ
            thống.
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-slate-800 p-6 sm:p-7 shadow-xl space-y-5">
          {!firebaseReady && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-xs text-amber-200">
              Firebase chưa được cấu hình. Vui lòng thiết lập biến môi trường
              trước khi dùng tính năng đặt lại mật khẩu.
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {sentEmail && (
            <div
              role="status"
              className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3.5 space-y-2 text-sm text-emerald-200"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <div>
                  <p className="font-semibold">Đã gửi thư xác nhận!</p>
                  <p className="text-xs text-emerald-200/85 mt-1 leading-relaxed">
                    Nếu email{" "}
                    <span className="font-mono font-semibold text-white">
                      {sentEmail}
                    </span>{" "}
                    đã được đăng ký, liên kết đặt lại mật khẩu đã được gửi tới
                    hộp thư (hãy kiểm tra cả mục <strong>Thư rác / Spam</strong>
                    ).
                  </p>
                </div>
              </div>
              {mailinatorInboxUrl && (
                <a
                  href={mailinatorInboxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2 pl-6"
                >
                  <span>Mở hộp thư Mailinator để nhận thư</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="forgot-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Email tài khoản
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-email"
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

            <button
              type="submit"
              disabled={submitting || !firebaseReady || cooldown > 0}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-bold text-sm transition-colors shadow-[0_0_24px_-8px_rgba(34,211,238,0.7)]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi email...</span>
                </>
              ) : cooldown > 0 ? (
                <span>Gửi lại sau {cooldown}s</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Gửi thư đặt lại mật khẩu</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800/80 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-cyan-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại đăng nhập</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
