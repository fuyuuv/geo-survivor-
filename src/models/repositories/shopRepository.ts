import { doc, runTransaction } from "firebase/firestore";
import { getFirebaseDb } from "@/models/firebase";
import {
  calculateUpgradeCost,
  DEFAULT_SHOP_ITEMS,
  type PurchaseUpgradeResponse,
  type ShopItem,
} from "@/models/types";

function parseUpgradesMap(raw: unknown): Record<string, number> {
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

export async function fetchShopItems(): Promise<ShopItem[]> {
  return [...DEFAULT_SHOP_ITEMS];
}

export async function purchaseMetaUpgrade(
  userId: string,
  itemId: string
): Promise<PurchaseUpgradeResponse> {
  const db = getFirebaseDb();
  if (!db) {
    return {
      ok: false,
      error: "Firebase chưa được cấu hình.",
    };
  }

  if (!userId) {
    return {
      ok: false,
      error: "Vui lòng đăng nhập để mua nâng cấp.",
    };
  }

  const item = DEFAULT_SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item) {
    return {
      ok: false,
      error: "Vật phẩm nâng cấp không tồn tại.",
    };
  }

  try {
    const userRef = doc(db, "users", userId);

    const result = await runTransaction<PurchaseUpgradeResponse>(
      db,
      async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists()) {
          return {
            ok: false,
            error: "Không tìm thấy hồ sơ người dùng.",
          };
        }

        const data = snap.data() as Record<string, unknown>;
        const currentGold = Math.max(0, Number(data.gold ?? 0));
        const upgrades = parseUpgradesMap(data.upgrades);
        const currentLevel = upgrades[item.id] ?? 0;

        if (currentLevel >= item.max_level) {
          return {
            ok: false,
            error: "Vật phẩm này đã đạt cấp độ tối đa.",
          };
        }

        const cost = calculateUpgradeCost(item, currentLevel);
        if (cost === null) {
          return {
            ok: false,
            error: "Vật phẩm này đã đạt cấp độ tối đa.",
          };
        }

        if (currentGold < cost) {
          return {
            ok: false,
            error: `Không đủ vàng. Cần ${cost.toLocaleString("vi-VN")} vàng để nâng cấp.`,
          };
        }

        const newLevel = currentLevel + 1;
        const remainingGold = currentGold - cost;
        const nextUpgrades: Record<string, number> = {
          ...upgrades,
          [item.id]: newLevel,
        };

        tx.update(userRef, {
          gold: remainingGold,
          upgrades: nextUpgrades,
        });

        return {
          ok: true,
          itemId: item.id,
          newLevel,
          remainingGold,
        };
      }
    );

    return result;
  } catch (err) {
    console.error("[shopRepository] Lỗi mua nâng cấp:", err);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể thực hiện giao dịch nâng cấp. Vui lòng thử lại.",
    };
  }
}
