import {
  addDoc,
  collection,
  doc,
  getDocs,
  runTransaction,
  serverTimestamp,
  type Timestamp,
} from "firebase/firestore";
import { getFirebaseDb } from "@/models/firebase";
import type {
  GameRun,
  GameRunSummary,
  LeaderboardEntry,
  LeaderboardSortBy,
  SubmitRunResponse,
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

function parseTimestampMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

export async function fetchLeaderboard(
  sortBy: LeaderboardSortBy,
  limitCount = 50
): Promise<LeaderboardEntry[]> {
  const db = getFirebaseDb();
  if (!db) {
    return [];
  }

  const safeLimit = Math.min(Math.max(Math.trunc(limitCount) || 50, 1), 100);
  const safeSort: LeaderboardSortBy =
    sortBy === "survival_seconds" ? "survival_seconds" : "score";

  const snapshot = await getDocs(collection(db, "game_runs"));
  const rows = snapshot.docs.map((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    return {
      id: docSnap.id,
      user_id: String(data.userId ?? data.user_id ?? ""),
      username: String(data.username ?? "Ẩn danh").trim() || "Ẩn danh",
      score: Math.max(0, Number(data.score ?? 0)),
      survival_seconds: Math.max(0, Number(data.survival_seconds ?? 0)),
      kills: Math.max(0, Number(data.kills ?? 0)),
      level_reached: Math.max(1, Number(data.level_reached ?? 1)),
      played_at: timestampToIso(data.played_at ?? data.createdAt),
    };
  });

  rows.sort((a, b) => {
    const primaryDiff = b[safeSort] - a[safeSort];
    if (primaryDiff !== 0) {
      return primaryDiff;
    }
    return parseTimestampMs(a.played_at) - parseTimestampMs(b.played_at);
  });

  return rows.slice(0, safeLimit).map((row, index) => ({
    rank: index + 1,
    ...row,
  }));
}

export async function submitGameRunClient(
  userId: string,
  username: string,
  summary: GameRunSummary
): Promise<SubmitRunResponse> {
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
      error: "Vui lòng đăng nhập để lưu kết quả trận đấu.",
    };
  }

  try {
    const cleanUsername = username.trim() || "Chiến binh";
    const score = Math.max(0, Math.floor(Number(summary.score) || 0));
    const survivalSeconds = Math.max(
      0,
      Math.floor(Number(summary.survival_seconds) || 0)
    );
    const kills = Math.max(0, Math.floor(Number(summary.kills) || 0));
    const levelReached = Math.max(
      1,
      Math.floor(Number(summary.level_reached) || 1)
    );
    const goldEarned = Math.max(0, Math.floor(Number(summary.gold_earned) || 0));

    const runDocRef = await addDoc(collection(db, "game_runs"), {
      userId,
      username: cleanUsername,
      score,
      survival_seconds: survivalSeconds,
      kills,
      level_reached: levelReached,
      gold_earned: goldEarned,
      played_at: serverTimestamp(),
    });

    const userRef = doc(db, "users", userId);
    const newGold = await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) {
        return goldEarned;
      }
      const userData = userSnap.data() as Record<string, unknown>;
      const currentGold = Math.max(0, Number(userData.gold ?? 0));
      const updatedGold = currentGold + goldEarned;
      tx.update(userRef, { gold: updatedGold });
      return updatedGold;
    });

    const run: GameRun = {
      id: runDocRef.id,
      userId,
      username: cleanUsername,
      score,
      survival_seconds: survivalSeconds,
      kills,
      level_reached: levelReached,
      gold_earned: goldEarned,
      played_at: new Date().toISOString(),
    };

    return {
      ok: true,
      run,
      newGold,
    };
  } catch (err) {
    console.error("[leaderboardRepository] Lỗi lưu lượt chơi:", err);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể lưu kết quả trận đấu. Vui lòng thử lại.",
    };
  }
}
