import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { getFirebaseDb } from "@/models/firebase";
import {
  DEFAULT_STORE_ITEMS_SEED,
  ITEM_CATEGORIES,
  type ItemCategory,
  type StoreItem,
  type StoreItemInput,
} from "@/models/types";

function timestampToIso(value: unknown): string {
  if (!value) return new Date(0).toISOString();
  if (typeof value === "string") return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as Timestamp).toDate === "function"
  ) {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date(0).toISOString();
}

function parseCategory(raw: unknown): ItemCategory {
  if (
    typeof raw === "string" &&
    (ITEM_CATEGORIES as readonly string[]).includes(raw)
  ) {
    return raw as ItemCategory;
  }
  return "Gói Vàng";
}

function parseTimestampMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function mapDocToStoreItem(
  id: string,
  data: Record<string, unknown>
): StoreItem {
  return {
    id,
    title: String(data.title ?? ""),
    description: String(data.description ?? ""),
    price: Math.max(0, Number(data.price ?? 0)),
    category: parseCategory(data.category),
    imageUrl: String(data.imageUrl ?? ""),
    isPublished: Boolean(data.isPublished ?? false),
    createdBy: String(data.createdBy ?? ""),
    createdAt: timestampToIso(data.createdAt),
  };
}

function sortItemsNewestFirst(items: StoreItem[]): StoreItem[] {
  return items.sort(
    (a, b) => parseTimestampMs(b.createdAt) - parseTimestampMs(a.createdAt)
  );
}

export async function fetchPublishedItems(): Promise<StoreItem[]> {
  const db = getFirebaseDb();
  if (!db) {
    return [];
  }

  const q = query(collection(db, "items"), where("isPublished", "==", true));
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map((docSnap) =>
    mapDocToStoreItem(docSnap.id, docSnap.data() as Record<string, unknown>)
  );

  return sortItemsNewestFirst(items);
}

export async function fetchAllItems(): Promise<StoreItem[]> {
  const db = getFirebaseDb();
  if (!db) {
    return [];
  }

  const snapshot = await getDocs(collection(db, "items"));
  const items = snapshot.docs.map((docSnap) =>
    mapDocToStoreItem(docSnap.id, docSnap.data() as Record<string, unknown>)
  );

  return sortItemsNewestFirst(items);
}

export async function fetchItemById(id: string): Promise<StoreItem | null> {
  const db = getFirebaseDb();
  if (!db || !id) {
    return null;
  }

  const snap = await getDoc(doc(db, "items", id));
  if (!snap.exists()) {
    return null;
  }

  return mapDocToStoreItem(snap.id, snap.data() as Record<string, unknown>);
}

export async function createItem(
  input: StoreItemInput,
  createdByUid: string
): Promise<StoreItem> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const cleanInput: StoreItemInput = {
    title: input.title.trim(),
    description: input.description.trim(),
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    category: parseCategory(input.category),
    imageUrl: input.imageUrl.trim(),
    isPublished: Boolean(input.isPublished),
  };

  const docRef = await addDoc(collection(db, "items"), {
    ...cleanInput,
    createdBy: createdByUid,
    createdAt: serverTimestamp(),
  });

  return {
    id: docRef.id,
    ...cleanInput,
    createdBy: createdByUid,
    createdAt: new Date().toISOString(),
  };
}

export async function updateItem(
  id: string,
  updates: Partial<StoreItemInput>
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const payload: Partial<StoreItemInput> = {};
  if (updates.title !== undefined) {
    payload.title = updates.title.trim();
  }
  if (updates.description !== undefined) {
    payload.description = updates.description.trim();
  }
  if (updates.price !== undefined) {
    payload.price = Math.max(0, Math.round(Number(updates.price) || 0));
  }
  if (updates.category !== undefined) {
    payload.category = parseCategory(updates.category);
  }
  if (updates.imageUrl !== undefined) {
    payload.imageUrl = updates.imageUrl.trim();
  }
  if (updates.isPublished !== undefined) {
    payload.isPublished = Boolean(updates.isPublished);
  }

  if (Object.keys(payload).length === 0) {
    return;
  }

  await updateDoc(doc(db, "items", id), payload);
}

export async function deleteItem(id: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await deleteDoc(doc(db, "items", id));
}

export async function seedDefaultItems(createdByUid: string): Promise<number> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const itemsCol = collection(db, "items");
  const existingSnap = await getDocs(itemsCol);
  const existingTitles = new Set<string>(
    existingSnap.docs.map((d) => String(d.data()?.title ?? "").trim().toLowerCase())
  );

  const missingSeeds = DEFAULT_STORE_ITEMS_SEED.filter(
    (seed) => !existingTitles.has(seed.title.trim().toLowerCase())
  );

  if (missingSeeds.length === 0) {
    return 0;
  }

  await Promise.all(
    missingSeeds.map((seed) =>
      addDoc(itemsCol, {
        title: seed.title,
        description: seed.description,
        price: seed.price,
        category: seed.category,
        imageUrl: seed.imageUrl,
        isPublished: seed.isPublished,
        createdBy: createdByUid,
        createdAt: serverTimestamp(),
      })
    )
  );

  return missingSeeds.length;
}
