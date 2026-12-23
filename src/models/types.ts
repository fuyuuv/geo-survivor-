// ============================================================================
// Shared Domain, RBAC & Game Entities (Firebase Firestore + GeoSurvivor)
// ============================================================================

export type UserRole = "admin" | "user" | "customer";
export type UserStatus = "active" | "locked";

export type PlayerSkinId =
  | "default"
  | "neon_prism"
  | "solar_hexagon"
  | "void_star"
  | "crimson_vortex"
  | "frost_crystal";

export type WeaponModuleId =
  | "none"
  | "hyper_nova"
  | "plasma_rail"
  | "phantom_orbit"
  | "storm_conduit";

export interface SkinCatalogEntry {
  id: PlayerSkinId;
  name: string;
  shortLabel: string;
  description: string;
  accentBorder: string;
  accentText: string;
}

export interface ModuleCatalogEntry {
  id: Exclude<WeaponModuleId, "none">;
  name: string;
  shortLabel: string;
  description: string;
  accentBorder: string;
  accentBadge: string;
  accentButton: string;
}

export const SKIN_CATALOG: SkinCatalogEntry[] = [
  {
    id: "default",
    name: "Lõi Mặc Định",
    shortLabel: "Mặc định",
    description: "Lõi tròn phát sáng xanh cyan nguyên bản của GeoSurvivor.",
    accentBorder: "border-cyan-500/45",
    accentText: "text-cyan-300",
  },
  {
    id: "neon_prism",
    name: "Skin Core: Neon Prism",
    shortLabel: "Neon Prism",
    description:
      "Hình thoi phát sáng xanh ngọc với khung xoay nét đứt và vệt di chuyển neon.",
    accentBorder: "border-emerald-400/50",
    accentText: "text-emerald-300",
  },
  {
    id: "solar_hexagon",
    name: "Skin Core: Solar Hexagon",
    shortLabel: "Solar Hexagon",
    description:
      "Lục giác xoay ánh vàng hổ phách phát hào quang mặt trời và vệt sáng vàng.",
    accentBorder: "border-amber-400/50",
    accentText: "text-amber-300",
  },
  {
    id: "void_star",
    name: "Skin Core: Void Star",
    shortLabel: "Void Star",
    description:
      "Ngôi sao 8 cánh tím hư không với tâm hố đen và vệt sao chuyển động huyền bí.",
    accentBorder: "border-purple-400/55",
    accentText: "text-purple-300",
  },
  {
    id: "crimson_vortex",
    name: "Skin Core: Crimson Vortex",
    shortLabel: "Crimson Vortex",
    description:
      "Song tam giác xoay ngược chiều sắc đỏ rực cùng vòng năng lượng lốc lửa.",
    accentBorder: "border-rose-400/55",
    accentText: "text-rose-300",
  },
  {
    id: "frost_crystal",
    name: "Skin Core: Frost Crystal",
    shortLabel: "Frost Crystal",
    description:
      "Tinh thể băng tuyết 6 cạnh xanh băng giá tỏa ánh sáng pha lê khi di chuyển.",
    accentBorder: "border-sky-300/55",
    accentText: "text-sky-200",
  },
];

export const MODULE_CATALOG: ModuleCatalogEntry[] = [
  {
    id: "hyper_nova",
    name: "Mô-đun Vũ Khí: Hyper Nova",
    shortLabel: "Hyper Nova",
    description:
      "Mở sẵn Sóng Nova Lv.1 từ đầu trận, +35% bán kính, +30% lực đẩy lùi và hiệu ứng vòng sáng kép.",
    accentBorder: "border-rose-500/50",
    accentBadge: "border-rose-500/45 bg-rose-950/80 text-rose-200",
    accentButton: "bg-rose-500 hover:bg-rose-400 text-slate-950",
  },
  {
    id: "plasma_rail",
    name: "Mô-đun Vũ Khí: Plasma Rail",
    shortLabel: "Plasma Rail",
    description:
      "Cường hóa Tia Xung: +1 tia bắn mỗi loạt, +1 xuyên mục tiêu, +25% tốc độ đạn và tia plasma xanh lục.",
    accentBorder: "border-lime-400/50",
    accentBadge: "border-lime-500/45 bg-lime-950/80 text-lime-200",
    accentButton: "bg-lime-400 hover:bg-lime-300 text-slate-950",
  },
  {
    id: "phantom_orbit",
    name: "Mô-đun Vũ Khí: Phantom Orbit",
    shortLabel: "Phantom Orbit",
    description:
      "Mở sẵn Lưỡi Xoay Quỹ Đạo Lv.1, +1 lưỡi dao ảo ảnh ở mọi cấp, +25% tốc độ xoay và lưỡi dao tím.",
    accentBorder: "border-violet-400/50",
    accentBadge: "border-violet-500/45 bg-violet-950/80 text-violet-200",
    accentButton: "bg-violet-400 hover:bg-violet-300 text-slate-950",
  },
  {
    id: "storm_conduit",
    name: "Mô-đun Vũ Khí: Storm Conduit",
    shortLabel: "Storm Conduit",
    description:
      "Mở sẵn Tia Sét Liên Hoàn Lv.1, +2 lần nhảy sét mỗi phát, +20% tầm lan và tia sét bão vàng rực.",
    accentBorder: "border-amber-400/50",
    accentBadge: "border-amber-500/45 bg-amber-950/80 text-amber-200",
    accentButton: "bg-amber-400 hover:bg-amber-300 text-slate-950",
  },
];

export function parseSkinId(raw: unknown): PlayerSkinId {
  if (
    raw === "neon_prism" ||
    raw === "solar_hexagon" ||
    raw === "void_star" ||
    raw === "crimson_vortex" ||
    raw === "frost_crystal"
  ) {
    return raw;
  }
  return "default";
}

export function parseModuleId(raw: unknown): WeaponModuleId {
  if (
    raw === "hyper_nova" ||
    raw === "plasma_rail" ||
    raw === "phantom_orbit" ||
    raw === "storm_conduit"
  ) {
    return raw;
  }
  return "none";
}

export function getModuleMeta(
  id: WeaponModuleId
): ModuleCatalogEntry | undefined {
  if (id === "none") return undefined;
  return MODULE_CATALOG.find((m) => m.id === id);
}

export interface PlayerLoadout {
  skin: PlayerSkinId;
  module: WeaponModuleId;
  xpMultiplier: number;
}

export const DEFAULT_PLAYER_LOADOUT: PlayerLoadout = {
  skin: "default",
  module: "none",
  xpMultiplier: 1,
};

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  status: UserStatus;
  gold: number;
  gems: number;
  ownedItems: string[];
  equippedSkin: PlayerSkinId;
  equippedModule: WeaponModuleId;
  xpBoostUntil?: string | null;
  upgrades: Record<string, number>;
  createdAt: string;
}

// ============================================================================
// Real-Money Top-Up Packages (VNĐ -> GeoGem in-game premium currency)
// ============================================================================

export interface TopUpPackage {
  id: string;
  title: string;
  priceVnd: number;
  gems: number;
  bonusLabel?: string;
  description: string;
}

export const TOPUP_PACKAGES: TopUpPackage[] = [
  {
    id: "topup_20k",
    title: "Gói Nạp 20 GeoGem",
    priceVnd: 20000,
    gems: 20,
    description: "Gói cơ bản nạp nhanh để thử nghiệm mua vật phẩm.",
  },
  {
    id: "topup_50k",
    title: "Gói Nạp 55 GeoGem",
    priceVnd: 50000,
    gems: 55,
    bonusLabel: "+10% Tặng thêm",
    description: "Đủ mua ngay Skin Hình Học hoặc Thẻ Nhân Đôi XP.",
  },
  {
    id: "topup_100k",
    title: "Gói Nạp 120 GeoGem",
    priceVnd: 100000,
    gems: 120,
    bonusLabel: "+20% Phổ biến",
    description: "Lựa chọn tối ưu để mở khóa Vũ khí đặc biệt & Gói Vàng.",
  },
  {
    id: "topup_200k",
    title: "Gói Nạp 260 GeoGem",
    priceVnd: 200000,
    gems: 260,
    bonusLabel: "+30% Siêu hời",
    description: "Dành cho chiến binh đua Top, mua trọn bộ vật phẩm tức thì.",
  },
];

export function priceVndToGems(priceVnd: number): number {
  return Math.max(1, Math.round(priceVnd / 1000));
}

export function isConsumableItem(category: ItemCategory): boolean {
  return category === "Gói Vàng" || category === "Thẻ Tăng Sức Mạnh";
}

export function parseGoldGrantFromItem(
  title: string,
  category: ItemCategory
): number {
  if (category !== "Gói Vàng") return 0;
  const match = title.replace(/\./g, "").match(/(\d+)\s*vàng/i);
  if (match && match[1]) {
    const parsed = Number.parseInt(match[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  return 500;
}

export function resolveSkinIdFromItem(
  item: Pick<StoreItem, "title" | "category">
): PlayerSkinId | null {
  if (item.category !== "Skin Hình Học") return null;
  const lower = item.title.toLowerCase();
  if (lower.includes("solar") || lower.includes("hexagon")) {
    return "solar_hexagon";
  }
  if (lower.includes("void") || lower.includes("star")) {
    return "void_star";
  }
  if (lower.includes("crimson") || lower.includes("vortex")) {
    return "crimson_vortex";
  }
  if (lower.includes("frost") || lower.includes("crystal")) {
    return "frost_crystal";
  }
  return "neon_prism";
}

export function resolveModuleIdFromItem(
  item: Pick<StoreItem, "title" | "category">
): WeaponModuleId | null {
  if (item.category !== "Vũ Khí Đặc Biệt") return null;
  const lower = item.title.toLowerCase();
  if (lower.includes("plasma") || lower.includes("rail")) {
    return "plasma_rail";
  }
  if (lower.includes("phantom") || lower.includes("orbit")) {
    return "phantom_orbit";
  }
  if (lower.includes("storm") || lower.includes("conduit")) {
    return "storm_conduit";
  }
  return "hyper_nova";
}

export function isXpBoostItem(
  item: Pick<StoreItem, "title" | "category">
): boolean {
  return (
    item.category === "Thẻ Tăng Sức Mạnh" ||
    item.title.toLowerCase().includes("xp")
  );
}

export function isXpBoostActive(xpBoostUntil?: string | null): boolean {
  if (!xpBoostUntil) return false;
  const ms = Date.parse(xpBoostUntil);
  return !Number.isNaN(ms) && ms > Date.now();
}

// ============================================================================
// Store Items (Collection: items)
// ============================================================================

export type ItemCategory =
  | "Gói Vàng"
  | "Skin Hình Học"
  | "Vũ Khí Đặc Biệt"
  | "Thẻ Tăng Sức Mạnh";

export const ITEM_CATEGORIES: ItemCategory[] = [
  "Gói Vàng",
  "Skin Hình Học",
  "Vũ Khí Đặc Biệt",
  "Thẻ Tăng Sức Mạnh",
];

export interface StoreItem {
  id: string;
  title: string;
  description: string;
  price: number;
  category: ItemCategory;
  imageUrl: string;
  isPublished: boolean;
  createdBy: string;
  createdAt: string;
}

export type StoreItemInput = Omit<StoreItem, "id" | "createdAt" | "createdBy">;

export const DEFAULT_STORE_ITEMS_SEED: StoreItemInput[] = [
  {
    title: "Gói Khởi Đầu 500 Vàng",
    description:
      "Cộng ngay 500 Vàng vào tài khoản GeoSurvivor để mở khóa nhanh các nâng cấp vĩnh viễn trong Cửa hàng chỉ số.",
    price: 29000,
    category: "Gói Vàng",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Gói Chiến Binh 2.000 Vàng",
    description:
      "Gói tiết kiệm dành cho người chơi đua Top Bảng xếp hạng, đủ nâng cấp mạnh Vitality Core và Power Prism.",
    price: 89000,
    category: "Gói Vàng",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Skin Core: Neon Prism",
    description:
      "Ngoại hình lõi nhân vật đa giác phát sáng xanh ngọc với vệt di chuyển hình học tối giản độc quyền.",
    price: 49000,
    category: "Skin Hình Học",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Skin Core: Solar Hexagon",
    description:
      "Lõi lục giác ánh vàng hổ phách mô phỏng năng lượng của Boss lục giác, nổi bật trên nền lưới tối.",
    price: 69000,
    category: "Skin Hình Học",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Skin Core: Void Star",
    description:
      "Ngôi sao 8 cánh tím hư không với tâm hố đen vũ trụ và vệt sao chuyển động huyền bí độc bản.",
    price: 89000,
    category: "Skin Hình Học",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Skin Core: Crimson Vortex",
    description:
      "Song tam giác xoay ngược chiều sắc đỏ rực cùng hào quang lốc lửa và vệt tam giác sắc bén.",
    price: 99000,
    category: "Skin Hình Học",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Skin Core: Frost Crystal",
    description:
      "Tinh thể băng tuyết 6 cạnh xanh băng giá tỏa ánh sáng pha lê lạnh khi lướt giữa đàn quái.",
    price: 79000,
    category: "Skin Hình Học",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Mô-đun Vũ Khí: Hyper Nova",
    description:
      "Mở sẵn Sóng Xung Kích Nova Lv.1 từ đầu trận, mở rộng +35% bán kính, +30% đẩy lùi và hiệu ứng vòng sáng kép.",
    price: 79000,
    category: "Vũ Khí Đặc Biệt",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Mô-đun Vũ Khí: Plasma Rail",
    description:
      "Cường hóa Tia Xung Năng Lượng: +1 tia mỗi loạt bắn, +1 xuyên mục tiêu, +25% tốc độ đạn và hiệu ứng plasma xanh lục.",
    price: 89000,
    category: "Vũ Khí Đặc Biệt",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Mô-đun Vũ Khí: Phantom Orbit",
    description:
      "Mở sẵn Lưỡi Xoay Quỹ Đạo Lv.1 ngay đầu trận, +1 lưỡi dao ảo ảnh ở mọi cấp, +25% tốc độ quay sắc tím.",
    price: 85000,
    category: "Vũ Khí Đặc Biệt",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Mô-đun Vũ Khí: Storm Conduit",
    description:
      "Mở sẵn Tia Sét Liên Hoàn Lv.1 ngay đầu trận, +2 lần nhảy sét mỗi phát, +20% tầm lan và sét bão vàng rực.",
    price: 95000,
    category: "Vũ Khí Đặc Biệt",
    imageUrl: "",
    isPublished: true,
  },
  {
    title: "Thẻ Nhân Đôi XP (7 Ngày)",
    description:
      "Tăng tốc độ lên cấp trong đấu trường GeoSurvivor giúp mở khóa nhanh 4 loại vũ khí tối thượng.",
    price: 59000,
    category: "Thẻ Tăng Sức Mạnh",
    imageUrl: "",
    isPublished: true,
  },
];

// ============================================================================
// Orders (Collection: orders)
// ============================================================================

export type OrderStatus = "pending" | "processing" | "completed" | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Chờ tiếp nhận",
  processing: "Đang xử lý",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export interface OrderItemEntry {
  id: string;
  title: string;
  quantity: number;
  price: number;
}

export type OrderType = "topup" | "item_purchase";

export interface OrderRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  note?: string;
  orderType?: OrderType;
  paymentMethod?: string;
  gemsAmount?: number;
  gemsCredited?: boolean;
  items: OrderItemEntry[];
  totalAmount: number;
  status: OrderStatus;
  updatedBy: string | null;
  createdAt: string;
}

// ============================================================================
// Game Runs & Leaderboard (Collection: game_runs)
// ============================================================================

export interface GameRun {
  id: string;
  userId: string;
  username: string;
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

// ============================================================================
// In-Game Permanent Meta-Upgrades (Gold Shop -> users/{uid}.upgrades)
// ============================================================================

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

export function upgradesMapToList(
  userId: string,
  upgradesMap: Record<string, number> | undefined
): UserUpgrade[] {
  if (!upgradesMap) return [];
  return Object.entries(upgradesMap).map(([item_id, level]) => ({
    user_id: userId,
    item_id,
    level: Number(level ?? 0),
  }));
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
// Game Engine Types (Kept 100% compatible with GameEngineModel & GameCanvas)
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

export type EnemyKind = "swarmer" | "brute" | "dasher" | "boss" | "hidden_boss";

export type DifficultyId = "easy" | "normal" | "hard" | "insane";

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  description: string;
  hpMult: number;
  dmgMult: number;
  speedMult: number;
  spawnRateMult: number;
  rewardMult: number;
  accentClass: string;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: "easy",
    label: "Dễ",
    description: "Quái yếu hơn (-25% Máu & ST), tốc độ chậm, dễ làm quen.",
    hpMult: 0.75,
    dmgMult: 0.75,
    speedMult: 0.9,
    spawnRateMult: 0.85,
    rewardMult: 0.85,
    accentClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  normal: {
    id: "normal",
    label: "Trung bình",
    description: "Trải nghiệm cân bằng chuẩn (100% chỉ số quái & thưởng).",
    hpMult: 1.0,
    dmgMult: 1.0,
    speedMult: 1.0,
    spawnRateMult: 1.0,
    rewardMult: 1.0,
    accentClass: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  },
  hard: {
    id: "hard",
    label: "Khó",
    description: "Quái trâu +40% Máu, +35% ST, đông hơn (+35% Điểm & Vàng).",
    hpMult: 1.4,
    dmgMult: 1.35,
    speedMult: 1.1,
    spawnRateMult: 1.25,
    rewardMult: 1.35,
    accentClass: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  insane: {
    id: "insane",
    label: "Siêu khó",
    description: "Quái +95% Máu, +75% ST, tràn ngập cực nhanh (+85% Điểm & Vàng).",
    hpMult: 1.95,
    dmgMult: 1.75,
    speedMult: 1.2,
    spawnRateMult: 1.5,
    rewardMult: 1.85,
    accentClass: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTY_CONFIGS.easy,
  DIFFICULTY_CONFIGS.normal,
  DIFFICULTY_CONFIGS.hard,
  DIFFICULTY_CONFIGS.insane,
];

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

export type HudBannerTone = "purple" | "emerald" | "rose" | "amber";

export interface GameHudSnapshot {
  phase: GamePhase;
  difficulty: DifficultyId;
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
  enemyHpBonusPct: number;
  enemyDmgBonusPct: number;
  inSecretArena: boolean;
  secretBossActive: boolean;
  secretBossHpRatio: number;
  portalActive: boolean;
  portalTimeLeft: number;
  nextPortalInSeconds: number;
  secretRelicCount: number;
  equippedSkin: PlayerSkinId;
  equippedModule: WeaponModuleId;
  xpBoostActive: boolean;
  bannerMessage: string | null;
  bannerTone: HudBannerTone | null;
}

export interface GameRunSummary {
  score: number;
  survival_seconds: number;
  kills: number;
  level_reached: number;
  gold_earned: number;
}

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

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("vi-VN")}\u00A0₫`;
}
