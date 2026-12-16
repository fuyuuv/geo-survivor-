"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coins,
  Gamepad2,
  LogIn,
  LogOut,
  Menu,
  ShoppingBag,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/play", label: "Chơi game", icon: Gamepad2 },
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag },
  { href: "/leaderboard", label: "Bảng xếp hạng", icon: Trophy },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading, signOut } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName =
    profile?.username ?? user?.email?.split("@")[0] ?? "Người chơi";
  const goldFormatted = (profile?.gold ?? 0).toLocaleString("vi-VN");

  const isActive = (href: string) =>
    Boolean(pathname && (pathname === href || pathname.startsWith(`${href}/`)));

  const onSignOutClick = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setMobileOpen(false);
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-obsidian/80 backdrop-blur-md border-b border-slate-800/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 group shrink-0"
        >
          <div className="relative w-9 h-9 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 group-hover:border-cyan-500/50 transition-colors">
            <svg
              viewBox="0 0 36 36"
              className="w-6 h-6"
              fill="none"
              aria-hidden="true"
            >
              <polygon
                points="18,3 31,10.5 31,25.5 18,33 5,25.5 5,10.5"
                stroke="#334155"
                strokeWidth="1.75"
                className="group-hover:stroke-cyan-500/60 transition-colors"
              />
              <polygon
                points="18,8 26,18 18,28 10,18"
                stroke="#22d3ee"
                strokeWidth="1.75"
                fill="rgba(34,211,238,0.1)"
              />
              <circle cx="18" cy="18" r="3.5" fill="#22d3ee" />
            </svg>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-bold tracking-tight text-slate-100 text-base sm:text-lg">
              Geo<span className="text-cyan-400">Survivor</span>
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 hidden sm:block">
              Minimal Arena
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 shadow-[0_0_16px_-6px_rgba(34,211,238,0.5)]"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {loading ? (
            <div className="h-8 w-24 rounded-lg bg-slate-800/80 animate-pulse" />
          ) : user ? (
            <>
              {/* Gold Pill */}
              <Link
                href="/shop"
                title="Số dư Vàng hiện tại"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs sm:text-sm font-mono font-semibold hover:bg-amber-500/15 transition-colors"
              >
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span>{goldFormatted}</span>
              </Link>

              {/* Username Badge (Desktop) */}
              <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-sm max-w-[160px]">
                <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate font-medium">{displayName}</span>
              </div>

              {/* Logout Button (Desktop) */}
              <button
                type="button"
                onClick={onSignOutClick}
                disabled={signingOut}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 bg-slate-900 border border-slate-800 hover:border-rose-500/40 hover:text-rose-300 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                <span>{signingOut ? "..." : "Đăng xuất"}</span>
              </button>
            </>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors shadow-[0_0_20px_-6px_rgba(34,211,238,0.6)]"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập</span>
            </Link>
          )}

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-obsidian/95 backdrop-blur-lg px-4 py-3 space-y-2">
          {user && (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-sm">
              <div className="flex items-center gap-2 text-slate-200 min-w-0">
                <User className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="truncate font-medium">{displayName}</span>
              </div>
              <span className="text-xs font-mono text-amber-400 shrink-0">
                {goldFormatted} Vàng
              </span>
            </div>
          )}

          <nav className="flex flex-col gap-1" aria-label="Điều hướng di động">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-300 hover:bg-slate-800/70 border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {user && (
            <button
              type="button"
              onClick={onSignOutClick}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/15 transition-colors disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              <span>{signingOut ? "Đang đăng xuất..." : "Đăng xuất"}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
