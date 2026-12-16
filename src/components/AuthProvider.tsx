"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/models/supabaseClient";
import {
  computeMetaBonuses,
  DEFAULT_SHOP_ITEMS,
  type MetaBonuses,
  type Profile,
  type ShopItem,
  type UserUpgrade,
} from "@/models/types";
import {
  getCurrentUser,
  getProfileById,
} from "@/models/repositories/authRepository";
import {
  fetchShopItems,
  fetchUserUpgrades,
} from "@/models/repositories/shopRepository";
import { handleLogout } from "@/controllers/authController";

export interface AuthContextValue {
  user: { id: string; email?: string } | null;
  profile: Profile | null;
  upgrades: UserUpgrade[];
  metaBonuses: MetaBonuses;
  loading: boolean;
  supabaseReady: boolean;
  refreshProfile: () => Promise<void>;
  setLocalGold: (gold: number) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();

  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [upgrades, setUpgrades] = useState<UserUpgrade[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>(DEFAULT_SHOP_ITEMS);
  const [loading, setLoading] = useState<boolean>(supabaseReady);

  const loadUserDetails = useCallback(
    async (userId: string) => {
      try {
        const [fetchedProfile, fetchedUpgrades, fetchedItems] =
          await Promise.all([
            getProfileById(userId),
            fetchUserUpgrades(userId),
            fetchShopItems().catch(() => DEFAULT_SHOP_ITEMS),
          ]);

        setProfile(fetchedProfile);
        setUpgrades(fetchedUpgrades);
        if (fetchedItems.length > 0) {
          setShopItems(fetchedItems);
        }
      } catch (err) {
        console.error("[AuthProvider] Không thể tải thông tin người chơi:", err);
      }
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (!supabaseReady) {
      setUser(null);
      setProfile(null);
      setUpgrades([]);
      setLoading(false);
      return;
    }

    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);

      if (currentUser) {
        await loadUserDetails(currentUser.id);
      } else {
        setProfile(null);
        setUpgrades([]);
      }
    } catch (err) {
      console.error("[AuthProvider] Lỗi khi làm mới phiên đăng nhập:", err);
    } finally {
      setLoading(false);
    }
  }, [supabaseReady, loadUserDetails]);

  useEffect(() => {
    if (!supabaseReady) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const supabase = getSupabaseBrowserClient();

    const init = async () => {
      try {
        const [currentUser, fetchedItems] = await Promise.all([
          getCurrentUser(),
          fetchShopItems().catch(() => DEFAULT_SHOP_ITEMS),
        ]);

        if (!isMounted) return;

        if (fetchedItems.length > 0) {
          setShopItems(fetchedItems);
        }

        setUser(currentUser);
        if (currentUser) {
          const [fetchedProfile, fetchedUpgrades] = await Promise.all([
            getProfileById(currentUser.id),
            fetchUserUpgrades(currentUser.id),
          ]);
          if (!isMounted) return;
          setProfile(fetchedProfile);
          setUpgrades(fetchedUpgrades);
        } else {
          setProfile(null);
          setUpgrades([]);
        }
      } catch (err) {
        console.error("[AuthProvider] Lỗi khởi tạo xác thực:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void init();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;

      const sessionUser = session?.user
        ? { id: session.user.id, email: session.user.email }
        : null;

      setUser(sessionUser);

      if (sessionUser) {
        void loadUserDetails(sessionUser.id);
      } else {
        setProfile(null);
        setUpgrades([]);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabaseReady, loadUserDetails]);

  const setLocalGold = useCallback((gold: number) => {
    setProfile((prev) => (prev ? { ...prev, gold } : prev));
  }, []);

  const signOut = useCallback(async () => {
    await handleLogout();
    setUser(null);
    setProfile(null);
    setUpgrades([]);
  }, []);

  const metaBonuses = useMemo<MetaBonuses>(
    () =>
      computeMetaBonuses(
        shopItems.length > 0 ? shopItems : DEFAULT_SHOP_ITEMS,
        upgrades
      ),
    [shopItems, upgrades]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      upgrades,
      metaBonuses,
      loading,
      supabaseReady,
      refreshProfile,
      setLocalGold,
      signOut,
    }),
    [
      user,
      profile,
      upgrades,
      metaBonuses,
      loading,
      supabaseReady,
      refreshProfile,
      setLocalGold,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider.");
  }
  return ctx;
}
