import { purchaseMetaUpgrade } from "@/models/repositories/shopRepository";
import {
  calculateUpgradeCost,
  type PurchaseUpgradeResponse,
  type ShopItem,
  type ShopItemWithLevel,
  type UserUpgrade,
} from "@/models/types";

export function buildShopViewItems(
  items: ShopItem[],
  upgrades: UserUpgrade[]
): ShopItemWithLevel[] {
  const levelByItem = new Map<string, number>();
  for (const upgrade of upgrades) {
    levelByItem.set(upgrade.item_id, upgrade.level);
  }

  return items.map((item) => {
    const rawLevel = levelByItem.get(item.id) ?? 0;
    const current_level = Math.max(0, Math.min(rawLevel, item.max_level));
    const is_maxed = current_level >= item.max_level;
    const next_cost = calculateUpgradeCost(item, current_level);

    return {
      ...item,
      current_level,
      next_cost,
      is_maxed,
    };
  });
}

export async function handlePurchaseUpgrade(
  userId: string,
  itemId: string,
  currentGold: number,
  items: ShopItemWithLevel[]
): Promise<PurchaseUpgradeResponse> {
  if (!userId) {
    return {
      ok: false,
      error: "Vui lòng đăng nhập để mua nâng cấp.",
    };
  }

  const target = items.find((item) => item.id === itemId);

  if (!target) {
    return {
      ok: false,
      error: "Vật phẩm nâng cấp không tồn tại.",
    };
  }

  if (target.is_maxed || target.next_cost === null) {
    return {
      ok: false,
      error: "Vật phẩm này đã đạt cấp độ tối đa.",
    };
  }

  if (currentGold < target.next_cost) {
    return {
      ok: false,
      error: `Không đủ vàng. Cần ${target.next_cost.toLocaleString("vi-VN")} vàng để nâng cấp.`,
    };
  }

  return purchaseMetaUpgrade(userId, itemId);
}
