"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Coins,
  Flame,
  Gauge,
  Heart,
  Home,
  Magnet,
  PackageCheck,
  Play,
  Radio,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  UserX,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { GameCanvas, type GameCanvasHandle } from "@/components/GameCanvas";
import { GameHUD } from "@/components/GameHUD";
import { GameOverModal, type SaveRunStatus } from "@/components/GameOverModal";
import { LevelUpModal } from "@/components/LevelUpModal";
import { GameController } from "@/controllers/gameController";
import { fetchPublishedItems } from "@/models/repositories/itemRepository";
import { submitGameRunClient } from "@/models/repositories/leaderboardRepository";
import { updateUserLoadout } from "@/models/repositories/userRepository";
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_LIST,
  isXpBoostActive,
  MODULE_CATALOG,
  resolveModuleIdFromItem,
  resolveSkinIdFromItem,
  SKIN_CATALOG,
  type DifficultyId,
  type GameHudSnapshot,
  type GameRunSummary,
  type MetaBonuses,
  type PlayerLoadout,
  type PlayerSkinId,
  type StoreItem,
  type UpgradeOption,
  type WeaponModuleId,
} from "@/models/types";

const INITIAL_HUD: GameHudSnapshot = {
  phase: "ready",
  difficulty: "normal",
  hp: 100,
  maxHp: 100,
  xp: 0,
  xpToNext: 35,
  level: 1,
  elapsedSeconds: 0,
  score: 0,
  kills: 0,
  goldEarned: 0,
  weapons: {
    pulse_bolt: 1,
    orbit_blades: 0,
    shockwave_nova: 0,
    chain_spark: 0,
  },
  muted: false,
  bossActive: false,
  bossHpRatio: 0,
  enemyHpBonusPct: 0,
  enemyDmgBonusPct: 0,
  inSecretArena: false,
  secretBossActive: false,
  secretBossHpRatio: 0,
  portalActive: false,
  portalTimeLeft: 0,
  nextPortalInSeconds: 300,
  secretRelicCount: 0,
  bannerMessage: null,
  bannerTone: null,
  equippedSkin: "default",
  equippedModule: "none",
  xpBoostActive: false,
};

function formatPctBonus(multiplier: number): string {
  const pct = Math.round((multiplier - 1) * 100);
  return `+${Math.max(0, pct)}%`;
}

export default function PlayPage() {
  const {
    user,
    profile,
    metaBonuses,
    loading: authLoading,
    firebaseReady,
    refreshProfile,
    setLocalGold,
  } = useAuth();

  const canvasRef = useRef<GameCanvasHandle | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const mountedRef = useRef(true);
  const runTokenRef = useRef(0);

  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyId>("normal");
  const [catalogItems, setCatalogItems] = useState<StoreItem[]>([]);
  const [selectedSkin, setSelectedSkin] = useState<PlayerSkinId>("default");
  const [selectedModule, setSelectedModule] = useState<WeaponModuleId>("none");
  const [upgradeOptions, setUpgradeOptions] = useState<UpgradeOption[]>([]);
  const [runSummary, setRunSummary] = useState<GameRunSummary | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveRunStatus>({ state: "idle" });

  useEffect(() => {
    let active = true;
    if (!firebaseReady || !user) return;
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
  }, [firebaseReady, user]);

  const ownedSkins = useMemo(() => {
    const set = new Set<PlayerSkinId>(["default"]);
    const owned = new Set(profile?.ownedItems ?? []);
    for (const item of catalogItems) {
      if (!owned.has(item.id)) continue;
      const skin = resolveSkinIdFromItem(item);
      if (skin) set.add(skin);
    }
    return set;
  }, [catalogItems, profile?.ownedItems]);

  const ownedModules = useMemo(() => {
    const set = new Set<WeaponModuleId>(["none"]);
    const owned = new Set(profile?.ownedItems ?? []);
    for (const item of catalogItems) {
      if (!owned.has(item.id)) continue;
      const mod = resolveModuleIdFromItem(item);
      if (mod) set.add(mod);
    }
    return set;
  }, [catalogItems, profile?.ownedItems]);

  const xpBoostOn = isXpBoostActive(profile?.xpBoostUntil);

  // Sync saved profile loadout into local selector state
  useEffect(() => {
    if (profile) {
      setSelectedSkin(profile.equippedSkin ?? "default");
      setSelectedModule(profile.equippedModule ?? "none");
    } else {
      setSelectedSkin("default");
      setSelectedModule("none");
    }
  }, [profile]);

  const handleSelectSkin = useCallback(
    (skin: PlayerSkinId) => {
      setSelectedSkin(skin);
      if (user && firebaseReady) {
        void updateUserLoadout(user.uid, { equippedSkin: skin })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    },
    [user, firebaseReady, refreshProfile]
  );

  const handleToggleModule = useCallback(
    (mod: WeaponModuleId) => {
      setSelectedModule(mod);
      if (user && firebaseReady) {
        void updateUserLoadout(user.uid, { equippedModule: mod })
          .then(() => refreshProfile())
          .catch(() => {});
      }
    },
    [user, firebaseReady, refreshProfile]
  );

  // Keep latest auth refs so GameController callbacks never capture stale closures
  const authRef = useRef({
    user,
    profile,
    firebaseReady,
    metaBonuses,
    refreshProfile,
    setLocalGold,
  });
  authRef.current = {
    user,
    profile,
    firebaseReady,
    metaBonuses,
    refreshProfile,
    setLocalGold,
  };

  const submitRun = useCallback(async (summary: GameRunSummary, token: number) => {
    const {
      user: currentUser,
      profile: currentProfile,
      firebaseReady: isReady,
      refreshProfile: doRefresh,
      setLocalGold: updateGold,
    } = authRef.current;

    if (!currentUser || !isReady) {
      if (mountedRef.current && runTokenRef.current === token) {
        setSaveStatus({ state: "guest" });
      }
      return;
    }

    if (mountedRef.current && runTokenRef.current === token) {
      setSaveStatus({ state: "saving" });
    }

    try {
      const playerName =
        currentProfile?.fullName ??
        currentUser.email.split("@")[0] ??
        "Chiến binh";
      const res = await submitGameRunClient(
        currentUser.uid,
        playerName,
        summary
      );
      if (!mountedRef.current || runTokenRef.current !== token) return;

      if (res.ok) {
        if (typeof res.newGold === "number") {
          updateGold(res.newGold);
        }
        setSaveStatus({ state: "saved", newGold: res.newGold });
        void doRefresh();
      } else {
        setSaveStatus({
          state: "error",
          message: res.error ?? "Không thể lưu kết quả. Vui lòng thử lại.",
        });
      }
    } catch {
      if (!mountedRef.current || runTokenRef.current !== token) return;
      setSaveStatus({
        state: "error",
        message: "Lỗi kết nối máy chủ khi lưu kết quả.",
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const controller = new GameController({
      onRender: (model) => {
        canvasRef.current?.render(model);
      },
      onHudChange: (snapshot) => {
        if (!mountedRef.current) return;
        setHud(snapshot);
      },
      onLevelUp: (options) => {
        if (!mountedRef.current) return;
        setUpgradeOptions(options);
      },
      onGameOver: (summary) => {
        if (!mountedRef.current) return;
        const token = ++runTokenRef.current;
        setRunSummary(summary);
        setUpgradeOptions([]);
        void submitRun(summary, token);
      },
    });

    controllerRef.current = controller;
    controller.renderNow();

    return () => {
      mountedRef.current = false;
      controller.destroy();
      controllerRef.current = null;
    };
  }, [submitRun]);

  const handleStartGame = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    runTokenRef.current += 1;
    setRunSummary(null);
    setUpgradeOptions([]);
    setSaveStatus({ state: "idle" });
    const bonuses: MetaBonuses = authRef.current.metaBonuses;
    const effectiveSkin: PlayerSkinId = ownedSkins.has(selectedSkin)
      ? selectedSkin
      : "default";
    const effectiveModule: WeaponModuleId = ownedModules.has(selectedModule)
      ? selectedModule
      : "none";
    const loadout: PlayerLoadout = {
      skin: effectiveSkin,
      module: effectiveModule,
      xpMultiplier: xpBoostOn ? 2 : 1,
    };
    controller.start(bonuses, selectedDifficulty, loadout);
  }, [selectedDifficulty, selectedSkin, selectedModule, ownedSkins, ownedModules, xpBoostOn]);

  const handleSelectUpgrade = useCallback((option: UpgradeOption) => {
    setUpgradeOptions([]);
    controllerRef.current?.selectUpgrade(option);
  }, []);

  const handleTogglePause = useCallback(() => {
    controllerRef.current?.togglePause();
  }, []);

  const handleResume = useCallback(() => {
    controllerRef.current?.resume();
  }, []);

  const handleToggleMute = useCallback(() => {
    controllerRef.current?.toggleMute();
  }, []);

  const handleResize = useCallback((width: number, height: number) => {
    controllerRef.current?.setViewport(width, height);
  }, []);

  const handlePointerVector = useCallback((dx: number, dy: number) => {
    controllerRef.current?.setVirtualInput(dx, dy);
  }, []);

  const handleRetrySave = useCallback(() => {
    if (!runSummary) return;
    const token = runTokenRef.current;
    void submitRun(runSummary, token);
  }, [runSummary, submitRun]);

  // Allow pressing Enter or Space to start quickly on the Ready screen
  useEffect(() => {
    if (hud.phase !== "ready") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Space") {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === "A" || target.tagName === "BUTTON")) {
          return;
        }
        e.preventDefault();
        handleStartGame();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hud.phase, handleStartGame]);

  const hasAnyMetaBonus =
    metaBonuses.bonusMaxHp > 0 ||
    metaBonuses.damageMultiplier > 1.001 ||
    metaBonuses.speedMultiplier > 1.001 ||
    metaBonuses.magnetMultiplier > 1.001 ||
    metaBonuses.goldMultiplier > 1.001;

  return (
    <div className="game-arena-scope relative w-full h-[calc(100dvh-4rem)] min-h-[520px] overflow-hidden bg-obsidian select-none">
      {/* Live Canvas 2D Arena — pinned to full arena bounds */}
      <div className="absolute inset-0">
        <GameCanvas
          ref={canvasRef}
          onResize={handleResize}
          onPointerMoveVector={handlePointerVector}
        />
      </div>

      {/* Active HUD Overlay (during playing, paused, levelup) */}
      {hud.phase !== "ready" && (
        <GameHUD
          hud={hud}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Ready / Pre-Run Overlay */}
      {hud.phase === "ready" && (
        <div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain bg-slate-950/65 backdrop-blur-sm">
          <div className="flex min-h-full items-start sm:items-center justify-center p-3 sm:p-4 py-4 sm:py-6">
            <div className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-slate-900/95 p-4 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            {/* Title & User Status Badge */}
            <div className="mb-6 flex flex-col items-center text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                Đấu Trường Hình Học
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Geo<span className="text-cyan-400">Survivor</span>
              </h1>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Di chuyển bằng{" "}
                <span className="font-mono text-slate-200">WASD</span> /{" "}
                <span className="font-mono text-slate-200">Phím mũi tên</span>{" "}
                hoặc kéo chuột/chạm. Vũ khí tự động khai hỏa, hạ Boss mỗi 60 giây!
              </p>

              {/* Auth Badge */}
              <div className="mt-4">
                {authLoading ? (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-1.5 text-xs text-slate-400">
                    Đang tải hồ sơ người chơi...
                  </div>
                ) : user && firebaseReady ? (
                  <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs text-emerald-200">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                      {profile?.fullName ?? user.email ?? "Chiến binh"}
                    </span>
                    <span className="h-3 w-px bg-emerald-500/30" />
                    <span className="flex items-center gap-1 font-mono font-bold text-amber-300">
                      <Coins className="h-3.5 w-3.5 text-amber-400" />
                      {(profile?.gold ?? 0).toLocaleString("vi-VN")} G
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs text-amber-200">
                    <UserX className="h-3.5 w-3.5 text-amber-400" />
                    <span>Chế độ Khách (không lưu điểm)</span>
                    <Link
                      href="/login"
                      className="font-semibold text-amber-300 underline decoration-amber-400/60 underline-offset-2 hover:text-amber-200"
                    >
                      Đăng nhập
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Difficulty Mode Selector */}
            <div className="mb-5 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Chọn chế độ độ khó
                </span>
                <span className="text-[11px] text-slate-400">
                  Quái mạnh dần mỗi lần bạn lên cấp (+12% HP, +8% ST)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DIFFICULTY_LIST.map((cfg) => {
                  const active = selectedDifficulty === cfg.id;
                  return (
                    <button
                      key={cfg.id}
                      type="button"
                      onClick={() => setSelectedDifficulty(cfg.id)}
                      className={`rounded-xl border px-3 py-2 text-center transition-all ${
                        active
                          ? `${cfg.accentClass} ring-1 ring-current shadow-lg`
                          : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      }`}
                    >
                      <div className="text-xs font-bold">{cfg.label}</div>
                      <div className="mt-0.5 font-mono text-[10px] opacity-80">
                        {Math.round(cfg.rewardMult * 100)}% Thưởng
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-slate-400">
                {DIFFICULTY_CONFIGS[selectedDifficulty].description} Cứ mỗi{" "}
                <span className="text-fuchsia-300 font-semibold">5 phút</span> sẽ
                mở <span className="text-fuchsia-300 font-semibold">Cổng Boss Ẩn</span>{" "}
                vào không gian kín (thắng nhận Cổ Vật Ẩn, thua bị đẩy ra còn 30% HP).
              </p>
            </div>

            {/* Loadout / Equipped Gem Items Quick Bar */}
            {user && firebaseReady && (
              <div className="mb-5 rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <PackageCheck className="h-4 w-4 text-fuchsia-400" />
                    Kho trang bị (Vật phẩm GeoGem)
                  </div>
                  <Link
                    href="/profile"
                    className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition"
                  >
                    Mở Kho đồ →
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {SKIN_CATALOG.filter((s) => ownedSkins.has(s.id)).map((s) => {
                    const active = selectedSkin === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSkin(s.id)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                            : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        Skin: {s.shortLabel}
                      </button>
                    );
                  })}

                  {MODULE_CATALOG.filter((m) => ownedModules.has(m.id)).map(
                    (m) => {
                      const active = selectedModule === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            handleToggleModule(active ? "none" : m.id)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? m.accentBadge
                              : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                          }`}
                        >
                          <Radio className="h-3.5 w-3.5" />
                          <span>
                            {m.shortLabel}: {active ? "BẬT" : "TẮT"}
                          </span>
                        </button>
                      );
                    }
                  )}

                  {xpBoostOn && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-300">
                      <Zap className="h-3.5 w-3.5" />
                      <span>2× XP Đang bật</span>
                    </span>
                  )}

                  {ownedSkins.size === 1 && ownedModules.size === 1 && !xpBoostOn && (
                    <span className="text-[11px] text-slate-500">
                      Chưa sở hữu Skin hoặc Mô-đun vũ khí — mở khóa tại{" "}
                      <Link
                        href="/explore"
                        className="text-fuchsia-300 underline underline-offset-2"
                      >
                        Cửa hàng Gem
                      </Link>
                      .
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Active Meta-Upgrades from Shop */}
            <div className="mb-6 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-cyan-400" />
                  Chỉ số Meta từ Cửa hàng
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 transition hover:text-amber-300"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Nâng cấp thêm
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div className="rounded-lg border border-slate-800/90 bg-slate-900/80 px-2.5 py-2 text-center">
                  <Heart className="mx-auto mb-1 h-3.5 w-3.5 text-emerald-400" />
                  <div className="font-mono text-xs font-bold text-white">
                    +{Math.round(metaBonuses.bonusMaxHp)}
                  </div>
                  <div className="text-[10px] text-slate-400">Máu HP</div>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-slate-900/80 px-2.5 py-2 text-center">
                  <Flame className="mx-auto mb-1 h-3.5 w-3.5 text-rose-400" />
                  <div className="font-mono text-xs font-bold text-white">
                    {formatPctBonus(metaBonuses.damageMultiplier)}
                  </div>
                  <div className="text-[10px] text-slate-400">Sát thương</div>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-slate-900/80 px-2.5 py-2 text-center">
                  <Gauge className="mx-auto mb-1 h-3.5 w-3.5 text-cyan-400" />
                  <div className="font-mono text-xs font-bold text-white">
                    {formatPctBonus(metaBonuses.speedMultiplier)}
                  </div>
                  <div className="text-[10px] text-slate-400">Tốc độ</div>
                </div>

                <div className="rounded-lg border border-slate-800/90 bg-slate-900/80 px-2.5 py-2 text-center">
                  <Magnet className="mx-auto mb-1 h-3.5 w-3.5 text-purple-400" />
                  <div className="font-mono text-xs font-bold text-white">
                    {formatPctBonus(metaBonuses.magnetMultiplier)}
                  </div>
                  <div className="text-[10px] text-slate-400">Hút XP</div>
                </div>

                <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-800/90 bg-slate-900/80 px-2.5 py-2 text-center">
                  <Coins className="mx-auto mb-1 h-3.5 w-3.5 text-amber-400" />
                  <div className="font-mono text-xs font-bold text-white">
                    {formatPctBonus(metaBonuses.goldMultiplier)}
                  </div>
                  <div className="text-[10px] text-slate-400">Vàng</div>
                </div>
              </div>

              {!hasAnyMetaBonus && (
                <p className="mt-2.5 text-center text-[11px] text-slate-500">
                  Chưa có nâng cấp vĩnh viễn — thu thập Vàng trong trận để cường hóa tại Cửa hàng!
                </p>
              )}
            </div>

            {/* Start CTA */}
            <button
              type="button"
              onClick={handleStartGame}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-cyan-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-[0_0_28px_rgba(6,182,212,0.4)] transition hover:bg-cyan-400 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              Bắt đầu sinh tồn
            </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === "paused" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900/95 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            <h2 className="text-2xl font-bold text-white">Tạm Dừng</h2>
            <p className="mt-1 text-xs text-slate-400">
              Nhấn <span className="font-mono text-cyan-300">Esc</span> hoặc{" "}
              <span className="font-mono text-cyan-300">P</span> để tiếp tục
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleResume}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                Tiếp tục
              </button>

              <button
                type="button"
                onClick={handleStartGame}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
              >
                <RotateCcw className="h-4 w-4" />
                Chơi lại
              </button>

              <Link
                href="/"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/50 px-5 py-2.5 text-sm font-semibold text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
              >
                <Home className="h-4 w-4" />
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Level Up Upgrade Selection Modal */}
      {hud.phase === "levelup" && upgradeOptions.length > 0 && (
        <LevelUpModal
          level={hud.level}
          options={upgradeOptions}
          onSelect={handleSelectUpgrade}
        />
      )}

      {/* Game Over Summary Modal */}
      {hud.phase === "gameover" && runSummary && (
        <GameOverModal
          summary={runSummary}
          saveStatus={saveStatus}
          onRetrySave={handleRetrySave}
          onPlayAgain={handleStartGame}
        />
      )}
    </div>
  );
}
