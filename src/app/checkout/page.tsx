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

const VNPAY_DEMO_BANKS = [
  "Vietcombank",
  "MB Bank",
  "Techcombank",
  "BIDV",
  "ACB",
] as const;

function DemoQrCode({
  seed,
  accentColor,
  badgeText,
}: {
  seed: string;
  accentColor: string;
  badgeText: string;
}) {
  const size = 21;
  const cells = useMemo(() => {
    // Deterministic hash from seed so QR looks realistic and updates per method/package
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const grid: boolean[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => false)
    );

    const drawFinder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const isBorder = x === 0 || x === 6 || y === 0 || y === 6;
          const isCenter = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[oy + y][ox + x] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Data modules (leave center 5x5 clear for brand badge)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= size - 8 && y < 8;
        const inBottomLeft = x < 8 && y >= size - 8;
        const inCenterBadge = x >= 8 && x <= 12 && y >= 8 && y <= 12;
        if (inTopLeft || inTopRight || inBottomLeft || inCenterBadge) continue;
        if (x === 6 || y === 6) continue;

        h = Math.imul(h ^ (x * 31 + y * 17 + 7), 16777619);
        grid[y][x] = ((h >>> 15) & 1) === 1;
      }
    }
    return grid;
  }, [seed]);

  return (
    <div className="relative inline-flex flex-col items-center rounded-2xl bg-white p-3.5 shadow-lg">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-40 h-40 sm:w-44 sm:h-44"
        shapeRendering="crispEdges"
        aria-label={`Mã QR Demo ${badgeText}`}
      >
        <rect width={size} height={size} fill="#ffffff" />
        {cells.map((row, y) =>
          row.map((filled, x) => {
            if (!filled) return null;
            const isFinder =
              (x < 7 && y < 7) ||
              (x >= size - 7 && y < 7) ||
              (x < 7 && y >= size - 7);
            return (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1}
                height={1}
                fill={isFinder ? accentColor : "#0f172a"}
              />
            );
          })
        )}
      </svg>
      <span
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider text-white shadow"
        style={{ backgroundColor: accentColor }}
      >
        {badgeText}
      </span>
    </div>
  );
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
  const [momoSenderPhone, setMomoSenderPhone] = useState<string>("");
  const [vnpayBank, setVnpayBank] = useState<string>(VNPAY_DEMO_BANKS[0]);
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

  const vnpayTxnRef = `VNP-${transferCode.replace("GEOGEM ", "")}-${selectedPackage.gems}`;

  async function handleCopyValue(value: string, label: string) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
        toast.success(`Đã sao chép ${label}: ${value}`);
      }
    } catch {
      toast.info(`${label}: ${value}`);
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
    const cleanPhone = (
      customerPhone.trim() ||
      (paymentMethod === "Ví MoMo" ? momoSenderPhone.trim() : "")
    ).trim();
    const extraMethodNote =
      paymentMethod === "Ví MoMo" && momoSenderPhone.trim()
        ? `Ví MoMo: ${momoSenderPhone.trim()}`
        : paymentMethod === "VNPay"
          ? `VNPAY-QR (${vnpayBank} • ${vnpayTxnRef})`
          : "";
    const cleanNote = [extraMethodNote, note.trim()].filter(Boolean).join(" | ");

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

            {/* Interactive Demo QR & Payment Channel Details */}
            <div className="rounded-xl bg-obsidian border border-slate-800 p-4 space-y-4">
              {/* Visual Demo QR Card */}
              <div className="flex flex-col items-center text-center gap-2.5 pb-3.5 border-b border-slate-800/90">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-panel border-slate-700 text-slate-200">
                  {paymentMethod === "Chuyển khoản QR Ngân hàng" && (
                    <>
                      <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Quét mã VietQR 24/7 (Demo)</span>
                    </>
                  )}
                  {paymentMethod === "Ví MoMo" && (
                    <>
                      <Smartphone className="w-3.5 h-3.5 text-fuchsia-400" />
                      <span>Quét mã Ví MoMo (Demo)</span>
                    </>
                  )}
                  {paymentMethod === "VNPay" && (
                    <>
                      <Building2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Cổng VNPAY-QR Liên Ngân Hàng (Demo)</span>
                    </>
                  )}
                </div>

                <DemoQrCode
                  seed={`${paymentMethod}:${selectedPackage.id}:${transferCode}:${vnpayBank}`}
                  accentColor={
                    paymentMethod === "Ví MoMo"
                      ? "#d946ef"
                      : paymentMethod === "VNPay"
                        ? "#2563eb"
                        : "#0891b2"
                  }
                  badgeText={
                    paymentMethod === "Ví MoMo"
                      ? "MoMo"
                      : paymentMethod === "VNPay"
                        ? "VNPAY"
                        : "VietQR"
                  }
                />

                <p className="text-[11px] text-slate-400">
                  Mã QR mô phỏng (môi trường Demo — không trừ tiền thật).
                </p>
              </div>

              {/* Channel-Specific Account / Wallet Info */}
              {paymentMethod === "Chuyển khoản QR Ngân hàng" && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Ngân hàng</span>
                    <span className="font-semibold text-slate-100">
                      Vietcombank (VCB) — CN TP.HCM
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Số tài khoản</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue("1024820200630", "số tài khoản")
                      }
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-panel hover:bg-slate-800 border border-slate-700 font-mono font-bold text-slate-100 transition-colors"
                    >
                      <span>1024 8202 00630</span>
                      <Copy className="w-3 h-3 text-cyan-400" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Chủ tài khoản</span>
                    <span className="font-semibold text-slate-200">
                      GEOSURVIVOR STUDIO (DEMO)
                    </span>
                  </div>
                </div>
              )}

              {paymentMethod === "Ví MoMo" && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Số điện thoại ví MoMo</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue("0909888630", "SĐT ví MoMo")
                      }
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-500/35 font-mono font-bold text-fuchsia-200 transition-colors"
                    >
                      <span>0909 888 630</span>
                      <Copy className="w-3 h-3 text-fuchsia-300" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Tên chủ ví nhận</span>
                    <span className="font-semibold text-slate-100">
                      NGUYEN HOANG VU (DEMO)
                    </span>
                  </div>
                  <div className="pt-1 space-y-1.5">
                    <label
                      htmlFor="momo-wallet-phone"
                      className="block text-[11px] font-semibold text-fuchsia-300"
                    >
                      SĐT Ví MoMo của bạn (nhập để đối soát nhanh — Demo)
                    </label>
                    <input
                      id="momo-wallet-phone"
                      type="tel"
                      value={momoSenderPhone}
                      onChange={(e) => setMomoSenderPhone(e.target.value)}
                      disabled={submitting}
                      placeholder="VD: 0912345678"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-fuchsia-500/30 focus:border-fuchsia-400 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === "VNPay" && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Đơn vị thụ hưởng</span>
                    <span className="font-semibold text-slate-100">
                      GEOSURVIVOR PAY (VNPAY)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Mã giao dịch VNPay</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue(vnpayTxnRef, "mã giao dịch VNPay")
                      }
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 font-mono font-bold text-amber-200 transition-colors"
                    >
                      <span>{vnpayTxnRef}</span>
                      <Copy className="w-3 h-3 text-amber-300" />
                    </button>
                  </div>
                  <div className="pt-1 space-y-1.5">
                    <p className="text-[11px] font-semibold text-amber-300">
                      Chọn ngân hàng liên kết VNPay (Demo)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {VNPAY_DEMO_BANKS.map((bank) => {
                        const active = vnpayBank === bank;
                        return (
                          <button
                            key={bank}
                            type="button"
                            onClick={() => setVnpayBank(bank)}
                            className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                              active
                                ? "bg-amber-500/20 border-amber-400 text-amber-200"
                                : "bg-surface border-slate-700 text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {bank}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Common Transfer Content & Amount */}
              <div className="pt-2.5 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400">
                    {paymentMethod === "Ví MoMo"
                      ? "Lời nhắn chuyển ví"
                      : "Nội dung chuyển khoản"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyValue(transferCode, "nội dung chuyển khoản")
                    }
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

                <div className="pt-2 border-t border-slate-800 flex items-baseline justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Tổng thanh toán
                  </span>
                  <span className="font-mono text-xl sm:text-2xl font-extrabold text-amber-300 whitespace-nowrap shrink-0">
                    {formatVnd(selectedPackage.priceVnd)}
                  </span>
                </div>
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
