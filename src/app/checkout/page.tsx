"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Gem,
  Loader2,
  Phone,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  StickyNote,
  User,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useToast } from "@/components/ToastProvider";
import { createOrder } from "@/models/repositories/orderRepository";
import {
  formatVnd,
  TOPUP_PACKAGES,
  type TopUpPackage,
} from "@/models/types";

type PaymentMethodId =
  | "Chuyển khoản QR Ngân hàng"
  | "Ví MoMo"
  | "VNPay";

interface PaymentMethodOption {
  id: PaymentMethodId;
  label: string;
  subtitle: string;
  icon: "qr" | "momo" | "vnpay";
}

const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: "Chuyển khoản QR Ngân hàng",
    label: "Chuyển khoản QR Ngân hàng",
    subtitle: "VietQR 24/7 — Xác nhận nhanh trong 1–3 phút",
    icon: "qr",
  },
  {
    id: "Ví MoMo",
    label: "Ví MoMo",
    subtitle: "Quét mã hoặc chuyển khoản qua ứng dụng MoMo",
    icon: "momo",
  },
  {
    id: "VNPay",
    label: "VNPay",
    subtitle: "Thanh toán qua cổng VNPAY-QR liên ngân hàng",
    icon: "vnpay",
  },
];

function renderPaymentIcon(icon: PaymentMethodOption["icon"]) {
  if (icon === "qr") return <QrCode className="w-4 h-4 text-cyan-400" />;
  if (icon === "momo")
    return <Smartphone className="w-4 h-4 text-fuchsia-400" />;
  return <Building2 className="w-4 h-4 text-amber-400" />;
}

function CheckoutContent() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const toast = useToast();

  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    TOPUP_PACKAGES[2]?.id ?? TOPUP_PACKAGES[0].id
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>(
    "Chuyển khoản QR Ngân hàng"
  );
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => (prev ? prev : profile.fullName ?? ""));
      setCustomerPhone((prev) => (prev ? prev : profile.phone ?? ""));
    } else if (user) {
      setCustomerName((prev) =>
        prev ? prev : user.email.split("@")[0] ?? "Người chơi"
      );
    }
  }, [profile, user]);

  const selectedPackage: TopUpPackage = useMemo(
    () =>
      TOPUP_PACKAGES.find((pkg) => pkg.id === selectedPackageId) ??
      TOPUP_PACKAGES[0],
    [selectedPackageId]
  );

  const transferCode = user
    ? `GEOGEM ${user.uid.slice(0, 6).toUpperCase()}`
    : "GEOGEM";

  async function handleCopyTransferCode() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(transferCode);
        toast.success(`Đã sao chép nội dung: ${transferCode}`);
      }
    } catch {
      toast.info(`Nội dung chuyển khoản: ${transferCode}`);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      toast.error("Vui lòng đăng nhập để nạp GeoGem.");
      return;
    }

    const cleanName =
      customerName.trim() ||
      profile?.fullName?.trim() ||
      user.email.split("@")[0] ||
      "Người chơi";
    const cleanPhone = customerPhone.trim();
    const cleanNote = note.trim();

    if (cleanName.length < 2) {
      const msg = "Tên hiển thị phải có ít nhất 2 ký tự.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (cleanPhone && !/^[0-9+\-\s().]{8,16}$/.test(cleanPhone)) {
      const msg = "Số điện thoại không hợp lệ (8–15 chữ số).";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      await createOrder({
        customerId: user.uid,
        customerName: cleanName,
        customerEmail: profile?.email ?? user.email,
        customerPhone: cleanPhone,
        note: cleanNote,
        orderType: "topup",
        paymentMethod,
        gemsAmount: selectedPackage.gems,
        items: [
          {
            id: selectedPackage.id,
            title: selectedPackage.title,
            quantity: 1,
            price: selectedPackage.priceVnd,
          },
        ],
        totalAmount: selectedPackage.priceVnd,
      });

      toast.success(
        `Đã gửi yêu cầu nạp ${selectedPackage.gems} GeoGem! Sau khi nhân viên xác nhận, GeoGem sẽ tự động cộng vào ví.`
      );
      router.push("/my-orders");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể gửi yêu cầu nạp GeoGem. Vui lòng thử lại.";
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  const currentGems = profile?.gems ?? 0;

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Cửa hàng Gem</span>
        </Link>

        {/* Current GeoGem Balance */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-surface border border-fuchsia-500/35">
          <Gem className="w-4 h-4 text-fuchsia-400" />
          <span className="text-xs text-slate-400">Số dư ví hiện tại:</span>
          <span className="font-mono text-sm font-extrabold text-fuchsia-300">
            {currentGems.toLocaleString("vi-VN")} GeoGem
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-fuchsia-400">
          <Gem className="w-4 h-4" />
          <span>Cổng Nạp GeoGem — Tiền thật → Tiền trong game</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 tracking-tight">
          Nạp GeoGem vào tài khoản
        </h1>
        <p className="text-sm text-slate-400">
          Chọn gói nạp VNĐ để quy đổi sang{" "}
          <span className="text-fuchsia-300 font-semibold">GeoGem</span>. Sau
          khi nhân viên xác nhận thanh toán, GeoGem sẽ tự động cộng vào ví để
          mua vật phẩm tức thì.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Left Column: Package Selection, Payment Method & Optional Info */}
        <div className="lg:col-span-7 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 1: Select Top-up Package */}
          <section className="rounded-2xl bg-surface border border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                1. Chọn gói nạp GeoGem
              </h2>
              <span className="text-xs text-slate-400 font-mono">
                4 gói quy đổi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {TOPUP_PACKAGES.map((pkg) => {
                const isSelected = pkg.id === selectedPackage.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`relative text-left rounded-xl border p-4 transition-all ${
                      isSelected
                        ? "bg-fuchsia-500/10 border-fuchsia-400 shadow-[0_0_20px_-8px_rgba(217,70,239,0.65)]"
                        : "bg-obsidian border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {pkg.bonusLabel && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/35 text-amber-300 text-[10px] font-bold mb-2">
                        <Sparkles className="w-3 h-3" />
                        <span>{pkg.bonusLabel}</span>
                      </span>
                    )}
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-lg font-extrabold text-fuchsia-300">
                        <Gem className="w-4 h-4 text-fuchsia-400" />
                        <span>{pkg.gems} Gem</span>
                      </span>
                      <span className="font-mono text-sm font-bold text-amber-300">
                        {formatVnd(pkg.priceVnd)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {pkg.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Select Payment Method */}
          <section className="rounded-2xl bg-surface border border-slate-800 p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-cyan-400" />
              <span>2. Phương thức thanh toán</span>
            </h2>

            <div className="space-y-2.5">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                      active
                        ? "bg-cyan-500/10 border-cyan-400/70"
                        : "bg-obsidian border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-panel border border-slate-700/80 flex items-center justify-center shrink-0">
                        {renderPaymentIcon(method.icon)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-100 truncate">
                          {method.label}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {method.subtitle}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                        active
                          ? "border-cyan-400 bg-cyan-400"
                          : "border-slate-600 bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Player & Optional Contact Info */}
          <section className="rounded-2xl bg-surface border border-slate-800 p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              3. Thông tin đối soát (tùy chọn)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="topup-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  Tên người chơi
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="topup-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    disabled={submitting}
                    placeholder="Tên hiển thị của bạn"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="topup-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  Số điện thoại (không bắt buộc)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="topup-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    disabled={submitting}
                    placeholder="VD: 0901234567"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="topup-note"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Ghi chú giao dịch (không bắt buộc)
              </label>
              <div className="relative">
                <StickyNote className="w-4 h-4 text-slate-500 absolute left-3.5 top-3 pointer-events-none" />
                <textarea
                  id="topup-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={submitting}
                  placeholder="VD: Đã chuyển khoản lúc 20:15 từ tài khoản VCB..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60 transition-colors resize-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Compact Transfer Summary Box */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-surface border border-slate-800 p-6 space-y-5 sticky top-24">
            <h2 className="text-base font-bold text-slate-100">
              Thông tin chuyển khoản & Xác nhận
            </h2>

            {/* Selected Package Banner */}
            <div className="rounded-xl bg-obsidian border border-fuchsia-500/30 p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-400">
                  {selectedPackage.title}
                </p>
                <p className="inline-flex items-center gap-1.5 font-mono text-xl font-extrabold text-fuchsia-300">
                  <Gem className="w-5 h-5 text-fuchsia-400" />
                  <span>+{selectedPackage.gems} GeoGem</span>
                </p>
              </div>
              {selectedPackage.bonusLabel && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                  {selectedPackage.bonusLabel}
                </span>
              )}
            </div>

            {/* Simulated Transfer Info Box */}
            <div className="rounded-xl bg-obsidian border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Phương thức</span>
                <span className="font-semibold text-cyan-300">
                  {paymentMethod}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Nội dung chuyển khoản</span>
                <button
                  type="button"
                  onClick={handleCopyTransferCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 font-mono font-bold text-cyan-300 transition-colors"
                >
                  <span>{transferCode}</span>
                  <Copy className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Tài khoản nhận Gem</span>
                <span className="text-slate-200 truncate max-w-[180px]">
                  {profile?.email ?? user?.email ?? "—"}
                </span>
              </div>

              <div className="pt-2.5 border-t border-slate-800 flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Tổng tiền thanh toán
                </span>
                <span className="font-mono text-2xl font-extrabold text-amber-300">
                  {formatVnd(selectedPackage.priceVnd)}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Sau khi bạn gửi lệnh nạp, Nhân viên/Admin sẽ đối soát và chuyển
                trạng thái <span className="font-bold">Hoàn thành</span> —{" "}
                <span className="font-bold text-fuchsia-300">
                  {selectedPackage.gems} GeoGem
                </span>{" "}
                sẽ tự động cộng vào ví của bạn.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm transition-all shadow-[0_0_24px_-6px_rgba(217,70,239,0.75)]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi yêu cầu nạp...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Gửi lệnh nạp {selectedPackage.gems} GeoGem (
                    {formatVnd(selectedPackage.priceVnd)})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute allowedRoles={["customer", "user", "admin"]}>
      <CheckoutContent />
    </ProtectedRoute>
  );
}
