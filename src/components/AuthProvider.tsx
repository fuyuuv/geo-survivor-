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
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from "@/models/firebase";
import {
  computeMetaBonuses,
  DEFAULT_SHOP_ITEMS,
  parseModuleId,
  parseSkinId,
  upgradesMapToList,
  type MetaBonuses,
  type PlayerSkinId,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type UserUpgrade,
  type WeaponModuleId,
} from "@/models/types";

export interface AuthUserRef {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface AuthContextValue {
  user: AuthUserRef | null;
  profile: UserProfile | null;
  role: UserRole | null;
  status: UserStatus | null;
  isLocked: boolean;
  upgrades: UserUpgrade[];
  metaBonuses: MetaBonuses;
  loading: boolean;
  firebaseReady: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{
    ok: boolean;
    role?: UserRole;
    status?: UserStatus;
    error?: string;
  }>;
  register: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ ok: boolean; verificationSent?: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setLocalGold: (gold: number) => void;
  setLocalGems: (gems: number) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function timestampToIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === "string") return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as Timestamp).toDate === "function"
  ) {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function parseRole(raw: unknown): UserRole {
  if (raw === "admin" || raw === "user" || raw === "customer") {
    return raw;
  }
  return "customer";
}

function parseStatus(raw: unknown): UserStatus {
  if (raw === "locked") return "locked";
  return "active";
}

function parseUpgrades(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const num = Number(val);
    if (!Number.isNaN(num) && num >= 0) {
      result[key] = Math.floor(num);
    }
  }
  return result;
}

function parseOwnedItems(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string");
}

function mapFirebaseAuthError(codeOrMessage: string): string {
  const lower = codeOrMessage.toLowerCase();
  if (
    lower.includes("auth/invalid-credential") ||
    lower.includes("auth/wrong-password") ||
    lower.includes("auth/user-not-found")
  ) {
    return "Email hoặc mật khẩu không chính xác.";
  }
  if (lower.includes("auth/email-already-in-use")) {
    return "Email này đã được đăng ký. Vui lòng đăng nhập hoặc chọn email khác.";
  }
  if (lower.includes("auth/invalid-email")) {
    return "Địa chỉ email không hợp lệ.";
  }
  if (lower.includes("auth/weak-password")) {
    return "Mật khẩu quá yếu. Vui lòng đặt mật khẩu mạnh hơn.";
  }
  if (lower.includes("auth/too-many-requests")) {
    return "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.";
  }
  if (lower.includes("auth/unauthorized-domain")) {
    return "Tên miền chưa được cấp phép trong Firebase Authentication (Authorized domains).";
  }
  if (lower.includes("auth/network-request-failed")) {
    return "Lỗi kết nối mạng tới Firebase. Vui lòng kiểm tra internet.";
  }
  return codeOrMessage;
}

async function fetchOrCreateUserDoc(
  fbUser: FirebaseUser,
  fallbackFullName?: string
): Promise<UserProfile | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const userRef = doc(db, "users", fbUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const data = snap.data() as Record<string, unknown>;
    return {
      uid: fbUser.uid,
      email: String(data.email ?? fbUser.email ?? ""),
      fullName: String(
        data.fullName ??
          fbUser.displayName ??
          (fbUser.email ? fbUser.email.split("@")[0] : "Người chơi")
      ),
      phone: typeof data.phone === "string" ? data.phone : "",
      role: parseRole(data.role),
      status: parseStatus(data.status),
      gold: Number(data.gold ?? 0),
      gems: Number(data.gems ?? 0),
      ownedItems: parseOwnedItems(data.ownedItems),
      equippedSkin: parseSkinId(data.equippedSkin),
      equippedModule: parseModuleId(data.equippedModule),
      xpBoostUntil:
        typeof data.xpBoostUntil === "string" ? data.xpBoostUntil : null,
      upgrades: parseUpgrades(data.upgrades),
      createdAt: timestampToIso(data.createdAt),
    };
  }

  // Auto-sync missing user doc on first sign-in with safe customer defaults
  const displayName =
    fallbackFullName?.trim() ||
    fbUser.displayName?.trim() ||
    (fbUser.email ? fbUser.email.split("@")[0] : "Người chơi");

  const newDoc = {
    uid: fbUser.uid,
    email: fbUser.email ?? "",
    fullName: displayName,
    phone: "",
    role: "customer" as UserRole,
    status: "active" as UserStatus,
    gold: 0,
    gems: 0,
    ownedItems: [] as string[],
    equippedSkin: "default" as PlayerSkinId,
    equippedModule: "none" as WeaponModuleId,
    xpBoostUntil: null as string | null,
    upgrades: {} as Record<string, number>,
    createdAt: serverTimestamp(),
  };

  await setDoc(userRef, newDoc);

  return {
    uid: fbUser.uid,
    email: newDoc.email,
    fullName: displayName,
    phone: "",
    role: "customer",
    status: "active",
    gold: 0,
    gems: 0,
    ownedItems: [],
    equippedSkin: "default",
    equippedModule: "none",
    xpBoostUntil: null,
    upgrades: {},
    createdAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const firebaseReady = isFirebaseConfigured();

  const [user, setUser] = useState<AuthUserRef | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(firebaseReady);

  const refreshProfile = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!firebaseReady || !auth || !auth.currentUser) {
      return;
    }
    try {
      const fetched = await fetchOrCreateUserDoc(auth.currentUser);
      setProfile(fetched);
    } catch (err) {
      console.error("[AuthProvider] Không thể làm mới hồ sơ:", err);
    }
  }, [firebaseReady]);

  useEffect(() => {
    if (!firebaseReady) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!isMounted) return;

      if (!fbUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser({
        uid: fbUser.uid,
        email: fbUser.email ?? "",
        emailVerified: fbUser.emailVerified,
      });

      try {
        const loadedProfile = await fetchOrCreateUserDoc(fbUser);
        if (isMounted) {
          setProfile(loadedProfile);
        }
      } catch (err) {
        console.error("[AuthProvider] Lỗi đọc users/{uid}:", err);
        if (isMounted) {
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [firebaseReady]);

  const login = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{
      ok: boolean;
      role?: UserRole;
      status?: UserStatus;
      error?: string;
    }> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        return {
          ok: false,
          error: "Firebase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
        };
      }

      try {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        const loaded = await fetchOrCreateUserDoc(credential.user);
        setUser({
          uid: credential.user.uid,
          email: credential.user.email ?? email.trim(),
          emailVerified: credential.user.emailVerified,
        });
        setProfile(loaded);

        return {
          ok: true,
          role: loaded?.role ?? "customer",
          status: loaded?.status ?? "active",
        };
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: string }).code ?? "")
            : err instanceof Error
              ? err.message
              : "Đăng nhập thất bại.";
        return { ok: false, error: mapFirebaseAuthError(code) };
      }
    },
    []
  );

  const register = useCallback(
    async (
      email: string,
      password: string,
      fullName: string
    ): Promise<{ ok: boolean; verificationSent?: boolean; error?: string }> => {
      const auth = getFirebaseAuth();
      const db = getFirebaseDb();
      if (!auth || !db) {
        return {
          ok: false,
          error: "Firebase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
        };
      }

      try {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        const uid = credential.user.uid;
        const cleanName = fullName.trim();

        const userRef = doc(db, "users", uid);
        await setDoc(userRef, {
          uid,
          email: email.trim(),
          fullName: cleanName,
          phone: "",
          role: "customer",
          status: "active",
          gold: 0,
          gems: 0,
          ownedItems: [],
          equippedSkin: "default",
          equippedModule: "none",
          xpBoostUntil: null,
          upgrades: {},
          createdAt: serverTimestamp(),
        });

        let verificationSent = false;
        try {
          const continueUrl =
            typeof window !== "undefined"
              ? `${window.location.origin}/login`
              : undefined;
          await sendEmailVerification(
            credential.user,
            continueUrl ? { url: continueUrl } : undefined
          );
          verificationSent = true;
        } catch (verifyErr) {
          console.warn(
            "[AuthProvider] Không thể gửi email xác minh tự động:",
            verifyErr
          );
        }

        const nextProfile: UserProfile = {
          uid,
          email: email.trim(),
          fullName: cleanName,
          phone: "",
          role: "customer",
          status: "active",
          gold: 0,
          gems: 0,
          ownedItems: [],
          equippedSkin: "default",
          equippedModule: "none",
          xpBoostUntil: null,
          upgrades: {},
          createdAt: new Date().toISOString(),
        };

        setUser({
          uid,
          email: email.trim(),
          emailVerified: credential.user.emailVerified,
        });
        setProfile(nextProfile);
        return { ok: true, verificationSent };
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: string }).code ?? "")
            : err instanceof Error
              ? err.message
              : "Đăng ký thất bại.";
        return { ok: false, error: mapFirebaseAuthError(code) };
      }
    },
    []
  );

  const resendVerificationEmail = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const auth = getFirebaseAuth();
    if (!auth || !auth.currentUser) {
      return { ok: false, error: "Bạn chưa đăng nhập." };
    }
    try {
      const continueUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/profile`
          : undefined;
      await sendEmailVerification(
        auth.currentUser,
        continueUrl ? { url: continueUrl } : undefined
      );
      return { ok: true };
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code ?? "")
          : err instanceof Error
            ? err.message
            : "Không thể gửi lại email xác minh.";
      return { ok: false, error: mapFirebaseAuthError(code) };
    }
  }, []);

  const resetPassword = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        return {
          ok: false,
          error:
            "Firebase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
        };
      }

      try {
        const cleanEmail = email.trim();
        const continueUrl =
          typeof window !== "undefined"
            ? `${window.location.origin}/login`
            : undefined;
        await sendPasswordResetEmail(
          auth,
          cleanEmail,
          continueUrl ? { url: continueUrl } : undefined
        );
        return { ok: true };
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: string }).code ?? "")
            : err instanceof Error
              ? err.message
              : "Không thể gửi email đặt lại mật khẩu.";
        return { ok: false, error: mapFirebaseAuthError(code) };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setProfile(null);
  }, []);

  const setLocalGold = useCallback((gold: number) => {
    setProfile((prev) => (prev ? { ...prev, gold } : prev));
  }, []);

  const setLocalGems = useCallback((gems: number) => {
    setProfile((prev) => (prev ? { ...prev, gems } : prev));
  }, []);

  const upgrades = useMemo<UserUpgrade[]>(
    () => (profile ? upgradesMapToList(profile.uid, profile.upgrades) : []),
    [profile]
  );

  const metaBonuses = useMemo<MetaBonuses>(
    () => computeMetaBonuses(DEFAULT_SHOP_ITEMS, upgrades),
    [upgrades]
  );

  const role: UserRole | null = profile?.role ?? null;
  const status: UserStatus | null = profile?.status ?? null;
  const isLocked = status === "locked";

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      role,
      status,
      isLocked,
      upgrades,
      metaBonuses,
      loading,
      firebaseReady,
      login,
      register,
      resendVerificationEmail,
      resetPassword,
      logout,
      refreshProfile,
      setLocalGold,
      setLocalGems,
    }),
    [
      user,
      profile,
      role,
      status,
      isLocked,
      upgrades,
      metaBonuses,
      loading,
      firebaseReady,
      login,
      register,
      resendVerificationEmail,
      resetPassword,
      logout,
      refreshProfile,
      setLocalGold,
      setLocalGems,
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
