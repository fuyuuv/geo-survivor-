import {
  sendEmailOtpLink,
  signInWithEmail,
  signInWithOAuthProvider,
  signOutCurrentUser,
  signUpWithEmail,
  verifyEmailOtpToken,
  type OAuthProvider,
} from "@/models/repositories/authRepository";

export type { OAuthProvider };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
const MAILINATOR_INBOX_REGEX = /^[a-zA-Z0-9._-]{3,32}$/;

export function normalizeMailinatorInbox(rawInput: string): string {
  const trimmed = rawInput.trim().toLowerCase();
  return trimmed.endsWith("@mailinator.com")
    ? trimmed.slice(0, -"@mailinator.com".length)
    : trimmed;
}

export function buildMailinatorEmail(rawInput: string): string {
  const inbox = normalizeMailinatorInbox(rawInput);
  return `${inbox}@mailinator.com`;
}

export function getMailinatorInboxUrl(rawInput: string): string {
  const inbox = normalizeMailinatorInbox(rawInput);
  return `https://www.mailinator.com/v4/public/inboxes.jsp?to=${encodeURIComponent(inbox)}`;
}

export function generateDemoMailinatorInbox(): string {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `geosuv_${suffix}`;
}

export interface PasswordRuleChecks {
  minLength: boolean;
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

export function evaluatePasswordRules(password: string): PasswordRuleChecks {
  const minLength = password.length >= 8;
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9\s]/.test(password);

  return {
    minLength,
    hasLowercase,
    hasUppercase,
    hasNumber,
    hasSpecial,
    isValid:
      minLength && hasLowercase && hasUppercase && hasNumber && hasSpecial,
  };
}

function mapAuthErrorMessage(rawError: string): string {
  const normalized = rawError.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không chính xác.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.";
  }
  if (
    normalized.includes("user already registered") ||
    normalized.includes("already been registered")
  ) {
    return "Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập hoặc dùng email khác.";
  }
  if (normalized.includes("password should be at least")) {
    return "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ thường, chữ viết hoa, số và ký tự đặc biệt.";
  }
  if (
    normalized.includes("provider is not enabled") ||
    normalized.includes("unsupported provider")
  ) {
    return "Nhà cung cấp đăng nhập này chưa được bật trên Supabase Dashboard (Authentication → Providers).";
  }
  if (normalized.includes("rate limit")) {
    return "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.";
  }
  if (
    normalized.includes("otp") &&
    (normalized.includes("expired") || normalized.includes("invalid"))
  ) {
    return "Mã OTP không đúng hoặc đã hết hạn. Vui lòng gửi lại mã mới.";
  }
  if (normalized.includes("signups not allowed for otp")) {
    return "Email OTP chưa được bật trên Supabase Dashboard (Authentication → Providers → Email).";
  }

  return rawError;
}

export function validateAuthInput(
  mode: "login" | "register",
  fields: { email: string; password: string; username?: string }
): string | null {
  const email = fields.email.trim();
  const password = fields.password;
  const username = fields.username?.trim() ?? "";

  if (!email) {
    return "Vui lòng nhập địa chỉ email.";
  }

  if (!EMAIL_REGEX.test(email)) {
    return "Địa chỉ email không hợp lệ.";
  }

  if (!password) {
    return "Vui lòng nhập mật khẩu.";
  }

  if (mode === "register") {
    if (!username) {
      return "Vui lòng nhập tên người chơi.";
    }
    if (username.length < 3 || username.length > 20) {
      return "Tên người chơi phải có độ dài từ 3 đến 20 ký tự.";
    }
    if (!USERNAME_REGEX.test(username)) {
      return "Tên người chơi chỉ được chứa chữ cái, chữ số và dấu gạch dưới (_).";
    }

    const checks = evaluatePasswordRules(password);
    if (!checks.minLength) {
      return "Mật khẩu phải có ít nhất 8 ký tự.";
    }
    if (!checks.hasLowercase) {
      return "Mật khẩu phải chứa ít nhất 1 chữ cái thường (a-z).";
    }
    if (!checks.hasUppercase) {
      return "Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa (A-Z).";
    }
    if (!checks.hasNumber) {
      return "Mật khẩu phải chứa ít nhất 1 chữ số (0-9).";
    }
    if (!checks.hasSpecial) {
      return "Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (VD: !@#$%^&*).";
    }
  } else if (password.length < 6) {
    return "Mật khẩu không hợp lệ (tối thiểu 6 ký tự).";
  }

  return null;
}

export async function handleRegister(
  email: string,
  password: string,
  username: string
): Promise<{
  ok: boolean;
  needsEmailConfirm?: boolean;
  error?: string;
}> {
  const validationError = validateAuthInput("register", {
    email,
    password,
    username,
  });

  if (validationError) {
    return { ok: false, error: validationError };
  }

  const result = await signUpWithEmail(
    email.trim(),
    password,
    username.trim()
  );

  if (result.error) {
    return { ok: false, error: mapAuthErrorMessage(result.error) };
  }

  return {
    ok: true,
    needsEmailConfirm: result.needsEmailConfirm,
  };
}

export async function handleLogin(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  error?: string;
}> {
  const validationError = validateAuthInput("login", { email, password });

  if (validationError) {
    return { ok: false, error: validationError };
  }

  const result = await signInWithEmail(email.trim(), password);

  if (result.error) {
    return { ok: false, error: mapAuthErrorMessage(result.error) };
  }

  return { ok: true };
}

export async function handleOAuthLogin(
  provider: OAuthProvider
): Promise<{
  ok: boolean;
  error?: string;
}> {
  const result = await signInWithOAuthProvider(provider, "/play");
  if (result.error) {
    return { ok: false, error: mapAuthErrorMessage(result.error) };
  }
  return { ok: true };
}

export async function handleSendMailinatorOtp(
  rawInbox: string
): Promise<{
  ok: boolean;
  email?: string;
  inboxUrl?: string;
  error?: string;
}> {
  const inbox = normalizeMailinatorInbox(rawInbox);
  if (!inbox) {
    return { ok: false, error: "Vui lòng nhập tên hộp thư Mailinator." };
  }
  if (!MAILINATOR_INBOX_REGEX.test(inbox)) {
    return {
      ok: false,
      error:
        "Tên hộp thư Mailinator phải dài 3–32 ký tự (chữ cái, số, dấu chấm, gạch ngang hoặc gạch dưới).",
    };
  }

  const email = `${inbox}@mailinator.com`;
  const safeUsername = inbox.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 20);
  const result = await sendEmailOtpLink(email, safeUsername || "mailinator_demo", "/play");

  if (result.error) {
    return { ok: false, error: mapAuthErrorMessage(result.error) };
  }

  return {
    ok: true,
    email,
    inboxUrl: getMailinatorInboxUrl(inbox),
  };
}

export async function handleVerifyMailinatorOtp(
  rawInbox: string,
  rawToken: string
): Promise<{
  ok: boolean;
  error?: string;
}> {
  const inbox = normalizeMailinatorInbox(rawInbox);
  const token = rawToken.trim();

  if (!inbox || !MAILINATOR_INBOX_REGEX.test(inbox)) {
    return { ok: false, error: "Tên hộp thư Mailinator không hợp lệ." };
  }
  if (!/^\d{6,8}$/.test(token)) {
    return { ok: false, error: "Vui lòng nhập mã OTP gồm 6 chữ số từ hộp thư Mailinator." };
  }

  const email = `${inbox}@mailinator.com`;
  const result = await verifyEmailOtpToken(email, token);

  if (result.error) {
    return { ok: false, error: mapAuthErrorMessage(result.error) };
  }

  return { ok: true };
}

export async function handleLogout(): Promise<void> {
  await signOutCurrentUser();
}
