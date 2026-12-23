import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { getFirebaseDb } from "@/models/firebase";
import {
  isConsumableItem,
  isXpBoostItem,
  parseGoldGrantFromItem,
  priceVndToGems,
  resolveModuleIdFromItem,
  resolveSkinIdFromItem,
  type OrderItemEntry,
  type OrderRecord,
  type OrderStatus,
  type OrderType,
  type StoreItem,
} from "@/models/types";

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

function parseOrderStatus(raw: unknown): OrderStatus {
  if (
    raw === "pending" ||
    raw === "processing" ||
    raw === "completed" ||
    raw === "cancelled"
  ) {
    return raw;
  }
  return "pending";
}

function parseOrderType(raw: unknown): OrderType {
  if (raw === "item_purchase") return "item_purchase";
  return "topup";
}

function parseOrderItems(raw: unknown): OrderItemEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
    .map((entry) => ({
      id: String(entry.id ?? ""),
      title: String(entry.title ?? ""),
      quantity: Math.max(1, Number(entry.quantity ?? 1)),
      price: Number(entry.price ?? 0),
    }));
}

function mapOrderDoc(id: string, data: Record<string, unknown>): OrderRecord {
  return {
    id,
    customerId: String(data.customerId ?? ""),
    customerName: String(data.customerName ?? ""),
    customerEmail:
      typeof data.customerEmail === "string" ? data.customerEmail : undefined,
    customerPhone:
      typeof data.customerPhone === "string" ? data.customerPhone : undefined,
    note: typeof data.note === "string" ? data.note : undefined,
    orderType: parseOrderType(data.orderType),
    paymentMethod:
      typeof data.paymentMethod === "string" ? data.paymentMethod : undefined,
    gemsAmount:
      typeof data.gemsAmount === "number" ? data.gemsAmount : undefined,
    gemsCredited: Boolean(data.gemsCredited),
    items: parseOrderItems(data.items),
    totalAmount: Number(data.totalAmount ?? 0),
    status: parseOrderStatus(data.status),
    updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : null,
    createdAt: timestampToIso(data.createdAt),
  };
}

export interface CreateOrderInput {
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  note: string;
  items: OrderItemEntry[];
  totalAmount: number;
  orderType?: OrderType;
  paymentMethod?: string;
  gemsAmount?: number;
}

export async function createOrder(
  input: CreateOrderInput
): Promise<OrderRecord> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const orderType: OrderType = input.orderType ?? "topup";
  const payload = {
    customerId: input.customerId,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim(),
    customerPhone: input.customerPhone.trim(),
    note: input.note.trim(),
    orderType,
    paymentMethod: input.paymentMethod ?? "Chuyển khoản QR",
    gemsAmount: Number(input.gemsAmount ?? 0),
    gemsCredited: false,
    items: input.items,
    totalAmount: Math.max(0, Number(input.totalAmount)),
    status: "pending" as OrderStatus,
    updatedBy: null,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, "orders"), payload);

  return {
    id: docRef.id,
    customerId: payload.customerId,
    customerName: payload.customerName,
    customerEmail: payload.customerEmail,
    customerPhone: payload.customerPhone,
    note: payload.note,
    orderType: payload.orderType,
    paymentMethod: payload.paymentMethod,
    gemsAmount: payload.gemsAmount,
    gemsCredited: false,
    items: payload.items,
    totalAmount: payload.totalAmount,
    status: "pending",
    updatedBy: null,
    createdAt: new Date().toISOString(),
  };
}

export interface InstantPurchaseResult {
  ok: boolean;
  remainingGems?: number;
  newGold?: number;
  goldGranted?: number;
  ownedItems?: string[];
  error?: string;
}

/**
 * Instant in-game item purchase using player's GeoGem wallet.
 * Deducts Gems atomically, unlocks item (or grants Gold immediately for Gold Packs),
 * and logs a completed transaction receipt into `orders` — zero staff wait!
 */
export async function instantPurchaseItemWithGems(
  userId: string,
  userName: string,
  userEmail: string,
  item: StoreItem
): Promise<InstantPurchaseResult> {
  const db = getFirebaseDb();
  if (!db) {
    return { ok: false, error: "Firebase chưa được cấu hình." };
  }

  const gemCost = priceVndToGems(item.price);
  const consumable = isConsumableItem(item.category);
  const goldGrant = parseGoldGrantFromItem(item.title, item.category);
  const unlockedSkin = resolveSkinIdFromItem(item);
  const unlockedModule = resolveModuleIdFromItem(item);
  const grantsXpBoost = isXpBoostItem(item);

  try {
    const userRef = doc(db, "users", userId);

    const txResult = await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) {
        throw new Error("Không tìm thấy hồ sơ người chơi.");
      }
      const data = snap.data() as Record<string, unknown>;
      const currentGems = Number(data.gems ?? 0);
      const currentGold = Number(data.gold ?? 0);
      const currentOwned = Array.isArray(data.ownedItems)
        ? data.ownedItems.filter((v): v is string => typeof v === "string")
        : [];

      if (!consumable && currentOwned.includes(item.id)) {
        throw new Error("Bạn đã sở hữu vật phẩm này rồi.");
      }

      if (currentGems < gemCost) {
        throw new Error(
          `Không đủ GeoGem. Cần ${gemCost} Gem (hiện có ${currentGems} Gem).`
        );
      }

      const remainingGems = currentGems - gemCost;
      const newGold = currentGold + goldGrant;
      const nextOwned =
        !consumable && !currentOwned.includes(item.id)
          ? [...currentOwned, item.id]
          : currentOwned;

      const updatePayload: Record<string, unknown> = {
        gems: remainingGems,
        gold: newGold,
        ownedItems: nextOwned,
      };

      // Auto-equip newly purchased Skin / Weapon Module & activate 7-day 2x XP card!
      if (unlockedSkin) {
        updatePayload.equippedSkin = unlockedSkin;
      }
      if (unlockedModule) {
        updatePayload.equippedModule = unlockedModule;
      }
      if (grantsXpBoost) {
        const currentUntilMs =
          typeof data.xpBoostUntil === "string"
            ? Date.parse(data.xpBoostUntil)
            : 0;
        const baseMs = Math.max(
          Date.now(),
          Number.isNaN(currentUntilMs) ? 0 : currentUntilMs
        );
        updatePayload.xpBoostUntil = new Date(
          baseMs + 7 * 24 * 60 * 60 * 1000
        ).toISOString();
      }

      tx.update(userRef, updatePayload);

      return { remainingGems, newGold, nextOwned };
    });

    // Record instant receipt in orders collection (status: completed, totalAmount: 0 VNĐ)
    try {
      await addDoc(collection(db, "orders"), {
        customerId: userId,
        customerName: userName.trim() || userEmail.split("@")[0] || "Người chơi",
        customerEmail: userEmail,
        customerPhone: "",
        note:
          goldGrant > 0
            ? `Mua tức thì bằng ${gemCost} GeoGem (đã cộng +${goldGrant.toLocaleString("vi-VN")} Vàng)`
            : `Mua tức thì bằng ${gemCost} GeoGem`,
        orderType: "item_purchase",
        paymentMethod: "Ví GeoGem (Tức thì)",
        gemsAmount: gemCost,
        gemsCredited: true,
        items: [
          {
            id: item.id,
            title: item.title,
            quantity: 1,
            price: gemCost,
          },
        ],
        totalAmount: 0,
        status: "completed" as OrderStatus,
        updatedBy: userId,
        createdAt: serverTimestamp(),
      });
    } catch (receiptErr) {
      console.error("[orderRepository] Lỗi ghi hóa đơn tức thì:", receiptErr);
    }

    return {
      ok: true,
      remainingGems: txResult.remainingGems,
      newGold: txResult.newGold,
      goldGranted: goldGrant,
      ownedItems: txResult.nextOwned,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể hoàn tất giao dịch mua vật phẩm.",
    };
  }
}

export async function fetchOrdersByCustomer(
  customerId: string
): Promise<OrderRecord[]> {
  const db = getFirebaseDb();
  if (!db || !customerId) return [];

  const q = query(
    collection(db, "orders"),
    where("customerId", "==", customerId)
  );
  const snapshot = await getDocs(q);
  const orders = snapshot.docs.map((d) =>
    mapOrderDoc(d.id, d.data() as Record<string, unknown>)
  );

  // Client-side sort newest first (no composite Firestore index needed)
  return orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function fetchAllOrders(): Promise<OrderRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];

  const snapshot = await getDocs(collection(db, "orders"));
  const orders = snapshot.docs.map((d) =>
    mapOrderDoc(d.id, d.data() as Record<string, unknown>)
  );

  return orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Updates order status. If transitioning a top-up order to "completed" for the first time,
 * automatically credits `gemsAmount` into the customer's `users/{customerId}.gems` wallet!
 */
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  updatedByUid: string
): Promise<{ gemsCreditedNow: number }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const orderRef = doc(db, "orders", orderId);

  const credited = await runTransaction(db, async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) {
      throw new Error("Không tìm thấy đơn giao dịch.");
    }
    const data = orderSnap.data() as Record<string, unknown>;
    const orderType = parseOrderType(data.orderType);
    const alreadyCredited = Boolean(data.gemsCredited);
    const gemsAmount = Number(data.gemsAmount ?? 0);
    const customerId = String(data.customerId ?? "");

    const shouldCredit =
      status === "completed" &&
      orderType === "topup" &&
      !alreadyCredited &&
      gemsAmount > 0 &&
      Boolean(customerId);

    tx.update(orderRef, {
      status,
      updatedBy: updatedByUid,
      ...(shouldCredit ? { gemsCredited: true } : {}),
    });

    if (shouldCredit) {
      const userRef = doc(db, "users", customerId);
      tx.update(userRef, {
        gems: increment(gemsAmount),
      });
      return gemsAmount;
    }

    return 0;
  });

  return { gemsCreditedNow: credited };
}

export async function cancelOwnPendingOrder(orderId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await updateDoc(doc(db, "orders", orderId), {
    status: "cancelled",
  });
}

export async function deleteOrder(orderId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await deleteDoc(doc(db, "orders", orderId));
}
