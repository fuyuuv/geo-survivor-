"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  ClipboardList,
  Coins,
  Compass,
  Gamepad2,
  Gem,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Package,
  Shield,
  ShoppingBag,
  Sun,
  Trophy,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useTheme } from "@/components/ThemeProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const GUEST_LINKS: NavItem[] = [
  { href: "/play", label: "Chơi game", icon: Gamepad2 },
  { href: "/explore", label: "Khám phá", icon: Compass },
  { href: "/leaderboard", label: "Bảng xếp hạng", icon: Trophy },
];

const CUSTOMER_LINKS: NavItem[] = [
  { href: "/play", label: "Chơi game", icon: Gamepad2 },
  { href: "/explore", label: "Cửa hàng Gem", icon: Compass },
  { href: "/checkout", label: "Nạp Gem", icon: Gem },
  { href: "/my-orders", label: "Lịch sử GD", icon: ClipboardList },
  { href: "/profile", label: "Hồ sơ", icon: User },
];

const STAFF_LINKS: NavItem[] = [
  { href: "/staff/dashboard", label: "Bàn làm việc", icon: Briefcase },
  { href: "/staff/items", label: "Quản lý nội dung", icon: Package },
  { href: "/staff/orders", label: "Xử lý đơn hàng", icon: ClipboardList },
  { href: "/profile", label: "Hồ sơ cá nhân", icon: User },
];

const ADMIN_LINKS: NavItem[] = [
  { href: "/admin/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/users", label: "Người dùng", icon: Users },
  { href: "/admin/items", label: "Kho vật phẩm", icon: Package },
  { href: "/admin/orders", label: "Đơn hàng", icon: ClipboardList },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, role, loading, logout } = useAuth();
  const { theme, mounted: themeMounted, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: NavItem[] = !user
    ? GUEST_LINKS
    : role === "admin"
      ? ADMIN_LINKS
      : role === "user"
        ? STAFF_LINKS
        : CUSTOMER_LINKS;

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const handleSignOut = async () => {
    setMobileOpen(false);
    await logout();
    router.push("/");
  };

  const displayName =
    profile?.fullName ?? (user?.email ? user.email.split("@")[0] : "Người chơi");

  const roleBadge =
    role === "admin"
      ? { label: "ADMIN", cls: "bg-rose-500/15 border-rose-500/35 text-rose-300" }
      : role === "user"
        ? { label: "STAFF", cls: "bg-purple-500/15 border-purple-500/35 text-purple-300" }
        : null;

  return (
    <header className="sticky top-0 z-40 bg-obsidian/85 backdrop-blur-md border-b border-slate-800/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <div className="w-9 h-9 rounded-lg bg-slate-900 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)] group-hover:border-cyan-400/70 transition-colors">
              <svg
                viewBox="0 0 32 32"
                className="w-5 h-5"
                fill="none"
                aria-hidden="true"
              >
                <polygon
                  points="16,3 28,16 16,29 4,16"
                  stroke="#22d3ee"
                  strokeWidth="2.2"
                  fill="rgba(34,211,238,0.12)"
                />
                <circle cx="16" cy="16" r="4.2" fill="#22d3ee" />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-base font-bold tracking-tight text-slate-100">
                Geo<span className="text-cyan-400">Survivor</span>
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                MINIMAL ARENA
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-1"
            aria-label="Điều hướng chính"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Side: Theme Toggle, Auth / Role / Gold */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={
                themeMounted && theme === "light"
                  ? "Chuyển sang giao diện Tối"
                  : "Chuyển sang giao diện Sáng"
              }
              aria-label={
                themeMounted && theme === "light"
                  ? "Chuyển sang giao diện Tối"
                  : "Chuyển sang giao diện Sáng"
              }
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition-colors shrink-0"
            >
              {themeMounted && theme === "light" ? (
                <Moon className="w-4 h-4 text-indigo-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>

            {loading ? (
              <div className="h-9 w-28 rounded-lg bg-slate-800/70 animate-pulse" />
            ) : user ? (
              <>
                {/* GeoGem & Gold Wallet Pills */}
                {role === "customer" && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <Link
                      href="/checkout"
                      title="Số dư GeoGem — Bấm để nạp thêm"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-500/35 text-fuchsia-200 text-xs font-mono font-semibold hover:bg-fuchsia-500/25 transition-colors"
                    >
                      <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
                      <span>{(profile?.gems ?? 0).toLocaleString("vi-VN")}</span>
                    </Link>
                    <Link
                      href="/shop"
                      title="Vàng trong game — Cửa hàng nâng cấp chỉ số"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-semibold hover:bg-amber-500/20 transition-colors"
                    >
                      <Coins className="w-3.5 h-3.5 text-amber-400" />
                      <span>{(profile?.gold ?? 0).toLocaleString("vi-VN")}</span>
                    </Link>
                  </div>
                )}

                {roleBadge && (
                  <span
                    className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-mono font-bold ${roleBadge.cls}`}
                  >
                    <Shield className="w-3 h-3" />
                    {roleBadge.label}
                  </span>
                )}

                <Link
                  href="/profile"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-medium max-w-[140px]"
                  title={displayName}
                >
                  <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{displayName}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 text-xs font-medium transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
                  <span>Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors shadow-[0_0_16px_-4px_rgba(34,211,238,0.65)]"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Đăng ký</span>
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-slate-800"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-obsidian/95 px-4 py-3 space-y-2">
          {user && (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-xs">
              <div className="flex items-center gap-2 text-slate-200 font-medium truncate">
                <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">{displayName}</span>
                {roleBadge && (
                  <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${roleBadge.cls}`}>
                    {roleBadge.label}
                  </span>
                )}
              </div>
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-1 text-amber-300 font-mono font-semibold shrink-0"
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>{(profile?.gold ?? 0).toLocaleString("vi-VN")}</span>
              </Link>
            </div>
          )}

          <nav className="flex flex-col gap-1" aria-label="Điều hướng di động">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-300 hover:bg-slate-800/70 border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {!user && (
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-cyan-300 hover:bg-slate-800/70"
              >
                <UserPlus className="w-4 h-4" />
                <span>Đăng ký tài khoản</span>
              </Link>
            )}
            {user && role !== "admin" && (
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-300 hover:bg-slate-800/70"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Nâng cấp chỉ số (Vàng)</span>
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
