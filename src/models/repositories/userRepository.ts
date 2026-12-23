import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc,
  type Timestamp,
} from "firebase/firestore";
import { getFirebaseDb } from "@/models/firebase";
import {
  parseModuleId,
  parseSkinId,
  type PlayerSkinId,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type WeaponModuleId,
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

function parseRole(raw: unknown): UserRole {
  if (raw === "admin" || raw === "user" || raw === "customer") {
    return raw;
  }
  return "customer";
}

function parseStatus(raw: unknown): UserStatus {
  if (raw === "locked") return "locked";
  return "active";
}

function parseUpgrades(raw: unknown): Record<string, number> {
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

function parseTimestampMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

export async function listAllUsers(): Promise<UserProfile[]> {
  const db = getFirebaseDb();
  if (!db) {
    return [];
  }

  const snapshot = await getDocs(collection(db, "users"));
  const users: UserProfile[] = snapshot.docs.map((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    const email = String(data.email ?? "");
    return {
      uid: docSnap.id,
      email,
      fullName: String(
        data.fullName ?? (email ? email.split("@")[0] : "Người chơi")
      ),
      phone: typeof data.phone === "string" ? data.phone : "",
      role: parseRole(data.role),
      status: parseStatus(data.status),
      gold: Number(data.gold ?? 0),
      gems: Number(data.gems ?? 0),
      ownedItems: Array.isArray(data.ownedItems)
        ? data.ownedItems.filter((v): v is string => typeof v === "string")
        : [],
      equippedSkin: parseSkinId(data.equippedSkin),
      equippedModule: parseModuleId(data.equippedModule),
      xpBoostUntil:
        typeof data.xpBoostUntil === "string" ? data.xpBoostUntil : null,
      upgrades: parseUpgrades(data.upgrades),
      createdAt: timestampToIso(data.createdAt),
    };
  });

  users.sort(
    (a, b) => parseTimestampMs(b.createdAt) - parseTimestampMs(a.createdAt)
  );

  return users;
}

export async function updateOwnProfile(
  uid: string,
  data: { fullName: string; phone: string }
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, {
    fullName: data.fullName.trim(),
    phone: data.phone.trim(),
  });
}

export async function updateUserLoadout(
  uid: string,
  updates: {
    equippedSkin?: PlayerSkinId;
    equippedModule?: WeaponModuleId;
  }
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const payload: Partial<{
    equippedSkin: PlayerSkinId;
    equippedModule: WeaponModuleId;
  }> = {};
  if (updates.equippedSkin !== undefined) {
    payload.equippedSkin = updates.equippedSkin;
  }
  if (updates.equippedModule !== undefined) {
    payload.equippedModule = updates.equippedModule;
  }
  if (Object.keys(payload).length === 0) return;

  await updateDoc(doc(db, "users", uid), payload);
}

export async function updateUserRoleAndStatus(
  uid: string,
  updates: { role?: UserRole; status?: UserStatus }
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const payload: Partial<{ role: UserRole; status: UserStatus }> = {};
  if (updates.role !== undefined) {
    payload.role = updates.role;
  }
  if (updates.status !== undefined) {
    payload.status = updates.status;
  }

  if (Object.keys(payload).length === 0) {
    return;
  }

  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, payload);
}

export async function deleteUserDoc(uid: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const userRef = doc(db, "users", uid);
  await deleteDoc(userRef);
}
