import { getSupabaseBrowserClient } from "@/models/supabaseClient";
import {
  DEFAULT_SHOP_ITEMS,
  type PurchaseUpgradeResponse,
  type ShopItem,
  type StatKey,
  type UserUpgrade,
} from "@/models/types";

const VALID_STAT_KEYS = new Set<StatKey>([
  "max_hp",
  "damage_pct",
  "move_speed_pct",
  "magnet_pct",
  "gold_pct",
]);

function isStatKey(value: unknown): value is StatKey {
  return typeof value === "string" && VALID_STAT_KEYS.has(value as StatKey);
}

export async function fetchShopItems(): Promise<ShopItem[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return [...DEFAULT_SHOP_ITEMS];
  }

  const { data, error } = await supabase
    .from("shop_items")
    .select(
      "id, name, description, stat_key, base_cost, cost_multiplier, max_level, bonus_per_level"
    )
    .order("base_cost", { ascending: true });

  if (error || !data || data.length === 0) {
    return [...DEFAULT_SHOP_ITEMS];
  }

  const parsed: ShopItem[] = [];
  for (const row of data) {
    if (!isStatKey(row.stat_key)) {
      continue;
    }
    parsed.push({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      stat_key: row.stat_key,
      base_cost: Number(row.base_cost),
      cost_multiplier: Number(row.cost_multiplier),
      max_level: Number(row.max_level),
      bonus_per_level: Number(row.bonus_per_level),
    });
  }

  return parsed.length > 0 ? parsed : [...DEFAULT_SHOP_ITEMS];
}

export async function fetchUserUpgrades(
  userId: string
): Promise<UserUpgrade[]> {
  if (!userId) {
    return [];
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("user_upgrades")
    .select("user_id, item_id, level")
    .eq("user_id", userId);

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    user_id: String(row.user_id),
    item_id: String(row.item_id),
    level: Number(row.level ?? 0),
  }));
}

export async function purchaseUpgradeClient(
  itemId: string
): Promise<PurchaseUpgradeResponse> {
  try {
    const response = await fetch("/api/shop/purchase", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ itemId }),
    });

    const payload = (await response.json()) as Partial<PurchaseUpgradeResponse>;

    if (!response.ok || !payload.ok) {
      return {
        ok: false,
        error: payload.error ?? "Không thể mua nâng cấp. Vui lòng thử lại.",
      };
    }

    return {
      ok: true,
      itemId: payload.itemId,
      newLevel: payload.newLevel,
      remainingGold: payload.remainingGold,
    };
  } catch {
    return {
      ok: false,
      error: "Lỗi kết nối máy chủ khi thực hiện giao dịch nâng cấp.",
    };
  }
}
