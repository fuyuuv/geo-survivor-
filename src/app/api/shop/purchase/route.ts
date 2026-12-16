import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/models/supabaseServer";
import type { PurchaseUpgradeResponse } from "@/models/types";

interface PurchaseUpgradeRpcPayload {
  item_id: string;
  new_level: number;
  remaining_gold: number;
}

function isPurchaseUpgradeRpcPayload(
  value: unknown
): value is PurchaseUpgradeRpcPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.item_id === "string" &&
    typeof record.new_level === "number" &&
    typeof record.remaining_gold === "number"
  );
}

function mapPurchaseRpcError(message: string): { status: number; error: string } {
  const lower = message.toLowerCase();

  if (lower.includes("authentication required")) {
    return { status: 401, error: "Bạn cần đăng nhập để mua nâng cấp." };
  }
  if (lower.includes("shop item not found")) {
    return { status: 404, error: "Vật phẩm nâng cấp không tồn tại." };
  }
  if (lower.includes("profile not found")) {
    return { status: 404, error: "Không tìm thấy hồ sơ người chơi." };
  }
  if (lower.includes("maximum level")) {
    return { status: 400, error: "Vật phẩm này đã đạt cấp độ tối đa." };
  }
  if (lower.includes("insufficient gold")) {
    return { status: 400, error: "Bạn không đủ vàng để nâng cấp vật phẩm này." };
  }

  return { status: 400, error: message };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: "Supabase chưa được cấu hình trên máy chủ.",
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: "Bạn cần đăng nhập để mua nâng cấp.",
      },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: "Dữ liệu gửi lên không phải JSON hợp lệ.",
      },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: "Yêu cầu mua nâng cấp không hợp lệ.",
      },
      { status: 400 }
    );
  }

  const rawItemId = (body as Record<string, unknown>).itemId;
  if (
    typeof rawItemId !== "string" ||
    rawItemId.trim().length === 0 ||
    rawItemId.trim().length > 64
  ) {
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: "Mã vật phẩm nâng cấp không hợp lệ.",
      },
      { status: 400 }
    );
  }

  const itemId = rawItemId.trim();

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "purchase_upgrade",
    {
      p_item_id: itemId,
    }
  );

  if (rpcError) {
    const mapped = mapPurchaseRpcError(rpcError.message);
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: mapped.error,
      },
      { status: mapped.status }
    );
  }

  if (!isPurchaseUpgradeRpcPayload(rpcData)) {
    return NextResponse.json<PurchaseUpgradeResponse>(
      {
        ok: false,
        error: "Phản hồi từ cơ sở dữ liệu không đúng định dạng.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json<PurchaseUpgradeResponse>(
    {
      ok: true,
      itemId: rpcData.item_id,
      newLevel: rpcData.new_level,
      remainingGold: rpcData.remaining_gold,
    },
    { status: 200 }
  );
}
