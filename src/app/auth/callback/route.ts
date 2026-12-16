import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/models/supabaseServer";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/play";
  }
  return rawNext;
}

function getRedirectBaseUrl(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";

  if (!isLocalEnv && forwardedHost) {
    return `https://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const oauthError = searchParams.get("error");
  const oauthErrorDesc = searchParams.get("error_description");
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const baseUrl = getRedirectBaseUrl(request);

  if (oauthError) {
    const message = oauthErrorDesc || oauthError;
    return NextResponse.redirect(
      `${baseUrl}/auth?error=${encodeURIComponent(message)}`
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${baseUrl}/auth?error=${encodeURIComponent("Supabase chưa được cấu hình.")}`
    );
  }

  // Case 1: PKCE OAuth or Magic Link with ?code=...
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent(error.message)}`
      );
    }
    return NextResponse.redirect(`${baseUrl}${nextPath}`);
  }

  // Case 2: Email Magic Link / Confirmation with ?token_hash=...&type=...
  if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType as EmailOtpType,
    });
    if (error) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent(error.message)}`
      );
    }
    return NextResponse.redirect(`${baseUrl}${nextPath}`);
  }

  return NextResponse.redirect(
    `${baseUrl}/auth?error=${encodeURIComponent("Thiếu mã xác thực từ nhà cung cấp.")}`
  );
}
