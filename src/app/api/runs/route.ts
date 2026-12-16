import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/models/supabaseServer";
import type {
  GameRun,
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

interface SubmitRunRpcPayload {
  run: GameRun;
  new_gold: number;
}

const MAX_SCORE = 100_000_000;
const MAX_SURVIVAL_SECONDS = 86_400;
const MAX_KILLS = 1_000_000;
const MAX_LEVEL = 1_000;
const MAX_GOLD_EARNED = 1_000_000;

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

function isValidIntegerInRange(
  value: unknown,
  min: number,
  max: number
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function isSubmitRunRpcPayload(value: unknown): value is SubmitRunRpcPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.new_gold === "number" &&
    typeof record.run === "object" &&
    record.run !== null
  );
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl;
  const sortParam = searchParams.get("sort");
  const limitParam = searchParams.get("limit");

  const sortBy: LeaderboardSortBy =
    sortParam === "survival_seconds" ? "survival_seconds" : "score";

  const parsedLimit = limitParam !== null ? Number.parseInt(limitParam, 10) : 50;
  const limit = Number.isNaN(parsedLimit)
    ? 50
    : Math.min(Math.max(parsedLimit, 1), 100);

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { entries: [] as LeaderboardEntry[], configured: false },
      { status: 200 }
    );
  }

  const { data, error } = await supabase
    .from("game_runs")
    .select(
      "id, user_id, score, survival_seconds, kills, level_reached, played_at, profiles(username)"
    )
    .order(sortBy, { ascending: false })
    .order("played_at", { ascending: true })
    .limit(limit);

  if (error) {
    return NextResponse.json(
      { entries: [] as LeaderboardEntry[], error: error.message },
      { status: 500 }
    );
  }

  const rows = (data ?? []) as unknown as RawGameRunRow[];
  const entries: LeaderboardEntry[] = rows.map((row, index) => ({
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

  return NextResponse.json({ entries }, { status: 200 });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json<SubmitRunResponse>(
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
    return NextResponse.json<SubmitRunResponse>(
      {
        ok: false,
        error: "Bạn cần đăng nhập để lưu thành tích.",
      },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<SubmitRunResponse>(
      {
        ok: false,
        error: "Dữ liệu gửi lên không phải JSON hợp lệ.",
      },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json<SubmitRunResponse>(
      {
        ok: false,
        error: "Dữ liệu trận đấu không hợp lệ.",
      },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const { score, survival_seconds, kills, level_reached, gold_earned } = payload;

  if (
    !isValidIntegerInRange(score, 0, MAX_SCORE) ||
    !isValidIntegerInRange(survival_seconds, 0, MAX_SURVIVAL_SECONDS) ||
    !isValidIntegerInRange(kills, 0, MAX_KILLS) ||
    !isValidIntegerInRange(level_reached, 1, MAX_LEVEL) ||
    !isValidIntegerInRange(gold_earned, 0, MAX_GOLD_EARNED)
  ) {
    return NextResponse.json<SubmitRunResponse>(
      {
        ok: false,
        error:
          "Thông số trận đấu không hợp lệ (phải là số nguyên không âm trong giới hạn cho phép).",
      },
      { status: 400 }
    );
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "submit_game_run",
    {
      p_score: score,
      p_survival_seconds: survival_seconds,
      p_kills: kills,
      p_level_reached: level_reached,
      p_gold_earned: gold_earned,
    }
  );

  if (rpcError) {
    const status = rpcError.code === "42501" ? 401 : 400;
    return NextResponse.json<SubmitRunResponse>(
      {
        ok: false,
        error: rpcError.message,
      },
      { status }
    );
  }

  if (!isSubmitRunRpcPayload(rpcData)) {
    return NextResponse.json<SubmitRunResponse>(
      {
        ok: false,
        error: "Phản hồi từ cơ sở dữ liệu không đúng định dạng.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json<SubmitRunResponse>(
    {
      ok: true,
      run: rpcData.run,
      newGold: rpcData.new_gold,
    },
    { status: 201 }
  );
}
