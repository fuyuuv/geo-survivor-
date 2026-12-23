import type { UserRole } from "@/models/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export function validateLoginInput(
  email: string,
  password: string
): string | null {
  const cleanEmail = email.trim();

  if (!cleanEmail) {
    return "Vui lòng nhập địa chỉ email.";
  }

  if (!EMAIL_REGEX.test(cleanEmail)) {
    return "Địa chỉ email không hợp lệ.";
  }

  if (!password) {
    return "Vui lòng nhập mật khẩu.";
  }

  if (password.length < 6) {
    return "Mật khẩu phải có ít nhất 6 ký tự.";
  }

  return null;
}

export function validateRegisterInput(fields: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  const fullName = fields.fullName.trim();
  const email = fields.email.trim();
  const { password, confirmPassword } = fields;

  if (!fullName) {
    return "Vui lòng nhập họ và tên.";
  }

  if (fullName.length < 2 || fullName.length > 60) {
    return "Họ và tên phải có độ dài từ 2 đến 60 ký tự.";
  }

  if (!email) {
    return "Vui lòng nhập địa chỉ email.";
  }

  if (!EMAIL_REGEX.test(email)) {
    return "Địa chỉ email không hợp lệ.";
  }

  if (!password) {
    return "Vui lòng nhập mật khẩu.";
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

  if (!confirmPassword) {
    return "Vui lòng xác nhận mật khẩu.";
  }

  if (password !== confirmPassword) {
    return "Mật khẩu xác nhận không khớp.";
  }

  return null;
}

export function getRedirectPathByRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "user":
      return "/staff/dashboard";
    case "customer":
    default:
      return "/";
  }
}
