"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function AuthRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login");
  }, [router]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-20">
      <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
      <p className="text-sm text-slate-400 font-medium">
        Đang chuyển hướng đến trang đăng nhập...
      </p>
    </div>
  );
}
