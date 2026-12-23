"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Coins,
  Gem,
  Loader2,
  Mail,
  PackageCheck,
  Phone,
  Play,
  Plus,
  Radio,
  Save,
  Shield,
  ShoppingBag,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ModuleArtworkSvg, SkinArtworkSvg } from "@/components/ItemArtworkSvg";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useToast } from "@/components/ToastProvider";
import { fetchPublishedItems } from "@/models/repositories/itemRepository";
import {
  updateOwnProfile,
  updateUserLoadout,
} from "@/models/repositories/userRepository";
import {
  isXpBoostActive,
  MODULE_CATALOG,
  resolveModuleIdFromItem,
  resolveSkinIdFromItem,
  SKIN_CATALOG,
  type PlayerSkinId,
  type StoreItem,
  type UserRole,
  type WeaponModuleId,
} from "@/models/types";

function getRoleMeta(role: UserRole | null): { label: string; style: string } {
  if (role === "admin") {
    return {
      label: "Admin",
      style: "bg-rose-500/15 text-rose-300 border-rose-500/35",
    };
  }
  if (role === "user") {
    return {
      label: "Nhân viên",
      style: "bg-cyan-500/15 text-cyan-300 border-cyan-500/35",
    };
  }
  return {
    label: "Khách hàng",
    style: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  };
}

function formatDateVi(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function ProfileContent() {
  const { user, profile, role, firebaseReady, refreshProfile } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Inventory / Loadout state
  const [catalogItems, setCatalogItems] = useState<StoreItem[]>([]);
  const [equippingKey, setEquippingKey] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName ?? "");
      setPhone(profile.phone ?? "");
    }
  }, [profile]);

  useEffect(() => {
    let active = true;
    if (!firebaseReady) return;
    fetchPublishedItems()
      .then((items) => {
        if (active) setCatalogItems(items);
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      active = false;
    };
  }, [firebaseReady]);

  const ownedSkinSet = useMemo(() => {
    const set = new Set<PlayerSkinId>(["default"]);
    const owned = new Set(profile?.ownedItems ?? []);
    for (const item of catalogItems) {
      if (!owned.has(item.id)) continue;
      const skin = resolveSkinIdFromItem(item);
      if (skin) set.add(skin);
    }
    return set;
  }, [catalogItems, profile?.ownedItems]);

  const ownedModuleSet = useMemo(() => {
    const set = new Set<WeaponModuleId>(["none"]);
    const owned = new Set(profile?.ownedItems ?? []);
    for (const item of catalogItems) {
      if (!owned.has(item.id)) continue;
      const mod = resolveModuleIdFromItem(item);
      if (mod) set.add(mod);
    }
    return set;
  }, [catalogItems, profile?.ownedItems]);

  const activeSkin: PlayerSkinId = profile?.equippedSkin ?? "default";
  const activeModule: WeaponModuleId = profile?.equippedModule ?? "none";
  const xpBoostOn = isXpBoostActive(profile?.xpBoostUntil);

  async function handleEquipSkin(skin: PlayerSkinId, label: string) {
    if (!user || equippingKey) return;
    setEquippingKey(`skin:${skin}`);
    try {
      await updateUserLoadout(user.uid, { equippedSkin: skin });
      await refreshProfile();
      toast.success(`Đã trang bị ${label}!`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Không thể đổi skin lúc này."
      );
    } finally {
      setEquippingKey(null);
    }
  }

  async function handleEquipModule(mod: WeaponModuleId, label: string) {
    if (!user || equippingKey) return;
    setEquippingKey(`mod:${mod}`);
    try {
      await updateUserLoadout(user.uid, { equippedModule: mod });
      await refreshProfile();
      toast.success(
        mod === "none" ? "Đã gỡ mô-đun vũ khí." : `Đã trang bị ${label}!`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Không thể đổi mô-đun vũ khí."
      );
    } finally {
      setEquippingKey(null);
    }
  }

  const roleMeta = getRoleMeta(role);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) return;

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      const msg = "Họ tên phải có ít nhất 2 ký tự.";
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

    setSaving(true);
    try {
      await updateOwnProfile(user.uid, {
        fullName: cleanName,
        phone: cleanPhone,
      });
      await refreshProfile();
      toast.success("Cập nhật thông tin hồ sơ thành công!");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể cập nhật hồ sơ. Vui lòng thử lại.";
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
          <User className="w-4 h-4" />
          <span>Tài khoản cá nhân</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 tracking-tight">
          Hồ sơ của tôi
        </h1>
        <p className="text-sm text-slate-400">
          Xem thông tin tài khoản, ví GeoGem, số dư vàng, vật phẩm sở hữu và
          cập nhật thông tin liên hệ.
        </p>
      </div>

      {/* Wallet & Inventory Quick Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface border border-fuchsia-500/35 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 flex items-center justify-center shrink-0">
              <Gem className="w-5 h-5 text-fuchsia-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Số dư GeoGem
              </p>
              <p className="font-mono text-lg font-extrabold text-fuchsia-300 truncate">
                {(profile?.gems ?? 0).toLocaleString("vi-VN")} Gem
              </p>
            </div>
          </div>
          <Link
            href="/checkout"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-xs shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nạp</span>
          </Link>
        </div>

        <div className="rounded-2xl bg-surface border border-amber-500/30 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Số dư Vàng
            </p>
            <p className="font-mono text-lg font-extrabold text-amber-300 truncate">
              {(profile?.gold ?? 0).toLocaleString("vi-VN")} Vàng
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-cyan-500/30 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <PackageCheck className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Vật phẩm sở hữu
            </p>
            <p className="font-mono text-lg font-extrabold text-cyan-300 truncate">
              {(profile?.ownedItems?.length ?? 0).toLocaleString("vi-VN")} món
            </p>
          </div>
        </div>
      </div>

      {/* Kho đồ & Trang bị (Skins, Mô-đun Vũ Khí, Thẻ 2x XP) */}
      <section className="rounded-2xl bg-surface border border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kho đồ & Trang bị trong game</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100 mt-0.5">
              Trang bị Skin & Mô-đun Vũ Khí đã mua bằng GeoGem
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>Cửa hàng Gem</span>
            </Link>
            <Link
              href="/play"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              <span>Vào game test ngay</span>
            </Link>
          </div>
        </div>

        {/* Skins Row */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Skin Lõi Nhân Vật ({SKIN_CATALOG.length} mẫu)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SKIN_CATALOG.map((skin) => {
              const owned = ownedSkinSet.has(skin.id);
              const equipped = activeSkin === skin.id;
              const busy = equippingKey === `skin:${skin.id}`;

              return (
                <div
                  key={skin.id}
                  className={`rounded-xl bg-obsidian border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    equipped ? skin.accentBorder : "border-slate-800"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="artwork-stage w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                      <SkinArtworkSvg skinId={skin.id} className="w-10 h-10" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100">
                        {skin.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {skin.description}
                      </p>
                    </div>
                  </div>

                  {equipped ? (
                    <span className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đang trang bị</span>
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      disabled={Boolean(equippingKey)}
                      onClick={() => handleEquipSkin(skin.id, skin.name)}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 text-xs font-bold transition-colors"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{busy ? "Đang lưu..." : "Trang bị ngay"}</span>
                    </button>
                  ) : (
                    <Link
                      href="/explore"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                    >
                      <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
                      <span>Chưa sở hữu — Mua bằng Gem</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Weapon Modules Row */}
        <div className="space-y-2.5 pt-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Mô-đun Vũ Khí Đặc Biệt ({MODULE_CATALOG.length} mô-đun — trang bị 1 mô-đun mỗi trận)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {MODULE_CATALOG.map((mod) => {
              const owned = ownedModuleSet.has(mod.id);
              const equipped = activeModule === mod.id;
              const busy = equippingKey === `mod:${mod.id}`;

              return (
                <div
                  key={mod.id}
                  className={`rounded-xl bg-obsidian border p-4 flex flex-col justify-between gap-3 ${
                    equipped ? mod.accentBorder : "border-slate-800"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="artwork-stage w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                      <ModuleArtworkSvg moduleId={mod.id} className="w-10 h-10" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100">
                        {mod.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  {owned ? (
                    <div className="flex items-center gap-2">
                      {equipped ? (
                        <>
                          <span className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đang kích hoạt trong game</span>
                          </span>
                          <button
                            type="button"
                            disabled={Boolean(equippingKey)}
                            onClick={() =>
                              handleEquipModule("none", "Không trang bị")
                            }
                            className="px-3 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                          >
                            Gỡ
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(equippingKey)}
                          onClick={() => handleEquipModule(mod.id, mod.name)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg disabled:opacity-60 text-xs font-bold transition-colors ${mod.accentButton}`}
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Radio className="w-3.5 h-3.5" />
                          )}
                          <span>Trang bị {mod.shortLabel}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <Link
                      href="/explore"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                    >
                      <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
                      <span>Chưa sở hữu — Mở khóa tại Cửa hàng</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 2x XP Boost Status */}
        <div
          className={`rounded-xl bg-obsidian border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            xpBoostOn ? "border-emerald-500/45" : "border-slate-800"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                Hiệu ứng Tăng Sức Mạnh
              </p>
              <p className="text-sm font-bold text-slate-100 mt-0.5">
                Thẻ Nhân Đôi XP (2× XP)
              </p>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                Nhân đôi toàn bộ kinh nghiệm nhận được từ ngọc XP trong mọi trận
                đấu.
              </p>
            </div>
          </div>

          {xpBoostOn ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Đang bật đến {formatDateVi(profile?.xpBoostUntil ?? undefined)}
              </span>
            </div>
          ) : (
            <Link
              href="/explore"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-panel hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold shrink-0 transition-colors"
            >
              <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>Mua Thẻ 2× XP</span>
            </Link>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Account Overview Card */}
        <section className="lg:col-span-5 rounded-2xl bg-surface border border-slate-800 p-6 space-y-5">
          <div className="flex items-center gap-3.5 pb-4 border-b border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-extrabold text-lg">
              {(profile?.fullName?.[0] ?? user?.email?.[0] ?? "G").toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-100 truncate">
                {profile?.fullName || "Người chơi"}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {profile?.email ?? user?.email}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>Email</span>
              </span>
              <span className="text-xs font-medium text-slate-200 truncate max-w-[180px]">
                {profile?.email ?? user?.email ?? "—"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                <span>Vai trò</span>
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-bold ${roleMeta.style}`}
              >
                {roleMeta.label}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Trạng thái</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Đang hoạt động</span>
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-fuchsia-500/25">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Số dư GeoGem</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-extrabold text-fuchsia-300">
                  {(profile?.gems ?? 0).toLocaleString("vi-VN")} Gem
                </span>
                <Link
                  href="/checkout"
                  className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                >
                  Nạp
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-amber-500/25">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>Số dư Vàng</span>
              </span>
              <span className="font-mono text-sm font-extrabold text-amber-300">
                {(profile?.gold ?? 0).toLocaleString("vi-VN")} Vàng
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <PackageCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Vật phẩm sở hữu</span>
              </span>
              <span className="font-mono text-xs font-bold text-cyan-300">
                {(profile?.ownedItems?.length ?? 0).toLocaleString("vi-VN")} vật
                phẩm
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-800/90">
              <span className="inline-flex items-center gap-2 text-slate-400 text-xs">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Ngày tham gia</span>
              </span>
              <span className="font-mono text-xs text-slate-200">
                {formatDateVi(profile?.createdAt)}
              </span>
            </div>
          </div>
        </section>

        {/* Edit Profile Form */}
        <section className="lg:col-span-7 rounded-2xl bg-surface border border-slate-800 p-6 space-y-5">
          <div className="space-y-1 pb-3 border-b border-slate-800">
            <h2 className="text-base font-bold text-slate-100">
              Cập nhật thông tin cá nhân
            </h2>
            <p className="text-xs text-slate-400">
              Thông tin này được dùng tự động khi bạn nạp GeoGem và hiển thị
              trên Bảng xếp hạng.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Email đăng nhập
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-email"
                  type="email"
                  value={profile?.email ?? user?.email ?? ""}
                  disabled
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian/60 border border-slate-800/80 text-sm text-slate-400 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-fullname"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Họ tên hiển thị
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={saving}
                  placeholder="Nhập họ tên của bạn"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-phone"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Số điện thoại
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={saving}
                  placeholder="VD: 0901234567"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60 transition-colors"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm transition-colors shadow-[0_0_24px_-8px_rgba(34,211,238,0.7)]"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang lưu thay đổi...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu thông tin</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute allowedRoles={["customer", "user", "admin"]}>
      <ProfileContent />
    </ProtectedRoute>
  );
}
