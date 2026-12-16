import { getSupabaseBrowserClient } from "@/models/supabaseClient";
import type {
  GameRunSummary,
  LeaderboardEntry,
  LeaderboardSortBy,
  SubmitRunResponse,
} from "@/models/types";

interface JoinedProfile {
  username?: string | null;
}

interface RawGameRunRow {
  id: string;
  user_id: string;
  score: number;
  survival_seconds: number;
  kills: number;
  level_reached: number;
  played_at: string;
  profiles: JoinedProfile | JoinedProfile[] | null;
}

function extractUsername(
  profiles: JoinedProfile | JoinedProfile[] | null
): string {
  if (!profiles) {
    return "Ẩn danh";
  }
  if (Array.isArray(profiles)) {
    return profiles[0]?.username?.trim() || "Ẩn danh";
  }
  return profiles.username?.trim() || "Ẩn danh";
}

export async function fetchLeaderboard(
  sortBy: LeaderboardSortBy,
  limit = 50
): Promise<LeaderboardEntry[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return [];
  }

  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 50, 1), 100);
  const safeSort: LeaderboardSortBy =
    sortBy === "survival_seconds" ? "survival_seconds" : "score";

  const { data, error } = await supabase
    .from("game_runs")
    .select(
      "id, user_id, score, survival_seconds, kills, level_reached, played_at, profiles(username)"
    )
    .order(safeSort, { ascending: false })
    .order("played_at", { ascending: true })
    .limit(safeLimit);

  if (error || !data) {
    return [];
  }

  const rows = data as unknown as RawGameRunRow[];

  return rows.map((row, index) => ({
    rank: index + 1,
    id: String(row.id),
    user_id: String(row.user_id),
    username: extractUsername(row.profiles),
    score: Number(row.score ?? 0),
    survival_seconds: Number(row.survival_seconds ?? 0),
    kills: Number(row.kills ?? 0),
    level_reached: Number(row.level_reached ?? 1),
    played_at: String(row.played_at),
  }));
}

export async function submitGameRunClient(
  summary: GameRunSummary
): Promise<SubmitRunResponse> {
  try {
    const response = await fetch("/api/runs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(summary),
    });

    const payload = (await response.json()) as Partial<SubmitRunResponse>;

    if (!response.ok || !payload.ok) {
      return {
        ok: false,
        error:
          payload.error ?? "Không thể lưu kết quả trận đấu. Vui lòng thử lại.",
      };
    }

    return {
      ok: true,
      run: payload.run,
      newGold: payload.newGold,
    };
  } catch {
    return {
      ok: false,
      error: "Lỗi kết nối máy chủ khi lưu kết quả trận đấu.",
    };
  }
}
