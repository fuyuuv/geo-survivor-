import { getSupabaseBrowserClient } from "@/models/supabaseClient";
import type { Profile } from "@/models/types";

export type OAuthProvider = "google" | "github";

export async function getCurrentUser(): Promise<{
  id: string;
  email?: string;
} | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? undefined,
  };
}

export async function getProfileById(userId: string): Promise<Profile | null> {
  if (!userId) {
    return null;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, gold, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: String(data.id),
    username: String(data.username),
    gold: Number(data.gold ?? 0),
    created_at: String(data.created_at),
  };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string
): Promise<{
  userId?: string;
  needsEmailConfirm?: boolean;
  error?: string;
}> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      error: "Supabase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Supabase obfuscates duplicate-email signups by returning a user with empty identities[]
  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return { error: "User already registered" };
  }

  // If Supabase did not return a session directly, attempt immediate sign-in:
  // - Succeeds immediately when "Confirm email" is turned OFF on Supabase
  // - Returns "Email not confirmed" if "Confirm email" is still enabled on Supabase
  if (data.user && !data.session) {
    const signInAttempt = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!signInAttempt.error && signInAttempt.data.session) {
      return {
        userId: signInAttempt.data.user?.id ?? data.user.id,
        needsEmailConfirm: false,
      };
    }

    return {
      userId: data.user.id,
      needsEmailConfirm: true,
    };
  }

  return {
    userId: data.user?.id,
    needsEmailConfirm: false,
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{
  userId?: string;
  error?: string;
}> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      error: "Supabase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    userId: data.user?.id,
  };
}

export async function signInWithOAuthProvider(
  provider: OAuthProvider,
  nextPath = "/play"
): Promise<{ error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      error: "Supabase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
    };
  }

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/play";
  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
      : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      queryParams:
        provider === "google"
          ? {
              access_type: "offline",
              prompt: "select_account",
            }
          : undefined,
    },
  });

  if (error) {
    return { error: error.message };
  }

  return {};
}

export async function sendEmailOtpLink(
  email: string,
  username: string,
  nextPath = "/play"
): Promise<{ error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      error: "Supabase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
    };
  }

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/play";
  const emailRedirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
      : undefined;

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo,
      data: {
        username,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  return {};
}

export async function verifyEmailOtpToken(
  email: string,
  token: string
): Promise<{ userId?: string; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      error: "Supabase chưa được cấu hình. Vui lòng thiết lập biến môi trường.",
    };
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error) {
    return { error: error.message };
  }

  return { userId: data.user?.id };
}

export async function signOutCurrentUser(): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return;
  }

  await supabase.auth.signOut();
}
