// ============================================================================
// Shared Domain & Game Entities (MVC - Model Layer Contract)
// ============================================================================

export interface Profile {
  id: string;
  username: string;
  gold: number;
  created_at: string;
}

export interface GameRun {
  id: string;
  user_id: string;
  score: number;
  survival_seconds: number;
  kills: number;
  level_reached: number;
  gold_earned: number;
  played_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  user_id: string;
  username: string;
  score: number;
  survival_seconds: number;
  kills: number;
  level_reached: number;
  played_at: string;
}

export type LeaderboardSortBy = "score" | "survival_seconds";

export type StatKey =
  | "max_hp"
  | "damage_pct"
  | "move_speed_pct"
  | "magnet_pct"
  | "gold_pct";

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  stat_key: StatKey;
  base_cost: number;
  cost_multiplier: number;
  max_level: number;
  bonus_per_level: number;
}

export interface UserUpgrade {
  user_id: string;
  item_id: string;
  level: number;
}

export interface ShopItemWithLevel extends ShopItem {
  current_level: number;
  next_cost: number | null;
  is_maxed: boolean;
}

export interface MetaBonuses {
  bonusMaxHp: number;
  damageMultiplier: number;
  speedMultiplier: number;
  magnetMultiplier: number;
  goldMultiplier: number;
}

export const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  {
    id: "vitality",
    name: "Vitality Core",
    description: "+20 Máu tối đa khởi đầu mỗi cấp.",
    stat_key: "max_hp",
    base_cost: 50,
    cost_multiplier: 1.7,
    max_level: 5,
    bonus_per_level: 20,
  },
  {
    id: "power",
    name: "Power Prism",
    description: "+12% Sát thương toàn bộ vũ khí mỗi cấp.",
    stat_key: "damage_pct",
    base_cost: 60,
    cost_multiplier: 1.75,
    max_level: 5,
    bonus_per_level: 0.12,
  },
  {
    id: "agility",
    name: "Agility Vector",
    description: "+8% Tốc độ di chuyển mỗi cấp.",
    stat_key: "move_speed_pct",
    base_cost: 55,
    cost_multiplier: 1.7,
    max_level: 5,
    bonus_per_level: 0.08,
  },
  {
    id: "magnet",
    name: "Magnet Field",
    description: "+20% Phạm vi hút XP & Vàng mỗi cấp.",
    stat_key: "magnet_pct",
    base_cost: 45,
    cost_multiplier: 1.65,
    max_level: 5,
    bonus_per_level: 0.2,
  },
  {
    id: "greed",
    name: "Golden Ratio",
    description: "+15% Vàng nhận được trong mỗi trận mỗi cấp.",
    stat_key: "gold_pct",
    base_cost: 70,
    cost_multiplier: 1.8,
    max_level: 5,
    bonus_per_level: 0.15,
  },
];

export function calculateUpgradeCost(
  item: ShopItem,
  currentLevel: number
): number | null {
  if (currentLevel >= item.max_level) return null;
  return Math.round(item.base_cost * Math.pow(item.cost_multiplier, currentLevel));
}

export function computeMetaBonuses(
  items: ShopItem[],
  upgrades: Pick<UserUpgrade, "item_id" | "level">[]
): MetaBonuses {
  const bonuses: MetaBonuses = {
    bonusMaxHp: 0,
    damageMultiplier: 1,
    speedMultiplier: 1,
    magnetMultiplier: 1,
    goldMultiplier: 1,
  };

  const levelByItem = new Map<string, number>();
  for (const upg of upgrades) {
    levelByItem.set(upg.item_id, upg.level);
  }

  for (const item of items) {
    const lvl = Math.min(levelByItem.get(item.id) ?? 0, item.max_level);
    if (lvl <= 0) continue;
    const totalBonus = item.bonus_per_level * lvl;
    switch (item.stat_key) {
      case "max_hp":
        bonuses.bonusMaxHp += totalBonus;
        break;
      case "damage_pct":
        bonuses.damageMultiplier += totalBonus;
        break;
      case "move_speed_pct":
        bonuses.speedMultiplier += totalBonus;
        break;
      case "magnet_pct":
        bonuses.magnetMultiplier += totalBonus;
        break;
      case "gold_pct":
        bonuses.goldMultiplier += totalBonus;
        break;
    }
  }

  return bonuses;
}

// ============================================================================
// Game Engine Types
// ============================================================================

export type WeaponId =
  | "pulse_bolt"
  | "orbit_blades"
  | "shockwave_nova"
  | "chain_spark";

export type PassiveId =
  | "vitality"
  | "might"
  | "haste"
  | "magnet"
  | "cooldown";

export type EnemyKind = "swarmer" | "brute" | "dasher" | "boss";

export type GamePhase = "ready" | "playing" | "paused" | "levelup" | "gameover";

export interface UpgradeOption {
  id: string;
  kind: "weapon" | "passive";
  key: WeaponId | PassiveId;
  title: string;
  description: string;
  nextLevel: number;
  accent: string;
}

export interface GameHudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  elapsedSeconds: number;
  score: number;
  kills: number;
  goldEarned: number;
  weapons: Record<WeaponId, number>;
  muted: boolean;
  bossActive: boolean;
  bossHpRatio: number;
}

export interface GameRunSummary {
  score: number;
  survival_seconds: number;
  kills: number;
  level_reached: number;
  gold_earned: number;
}

// ============================================================================
// API Response Contracts
// ============================================================================

export interface SubmitRunResponse {
  ok: boolean;
  run?: GameRun;
  newGold?: number;
  error?: string;
}

export interface PurchaseUpgradeResponse {
  ok: boolean;
  itemId?: string;
  newLevel?: number;
  remainingGold?: number;
  error?: string;
}
