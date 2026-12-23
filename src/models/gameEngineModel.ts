// ============================================================================
// Game Engine Model (Pure TypeScript Simulation — Zero React Imports)
// ============================================================================

import {
  DEFAULT_PLAYER_LOADOUT,
  DIFFICULTY_CONFIGS,
  type DifficultyId,
  type EnemyKind,
  type GameHudSnapshot,
  type GamePhase,
  type GameRunSummary,
  type HudBannerTone,
  type MetaBonuses,
  type PassiveId,
  type PlayerLoadout,
  type UpgradeOption,
  type WeaponId,
} from "@/models/types";

export interface MoveInput {
  dx: number;
  dy: number;
}

export interface GameEvents {
  shot: boolean;
  hit: boolean;
  xpPickup: boolean;
  goldPickup: boolean;
  levelUp: boolean;
  nova: boolean;
  bossSpawn: boolean;
  hurt: boolean;
  gameOver: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  facingAngle: number;
  invulnTimer: number;
  hurtFlash: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  contactDamage: number;
  scoreValue: number;
  xpValue: number;
  angle: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  // Dasher-specific timers
  dashCooldown: number;
  dashTelegraph: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  // Per-weapon contact cooldowns
  orbitHitCooldown: number;
}

export interface ProjectileEntity {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierceLeft: number;
  life: number;
  maxLife: number;
  hitEnemyIds: Set<number>;
}

export interface PickupEntity {
  id: number;
  kind: "xp" | "gold";
  x: number;
  y: number;
  value: number;
  radius: number;
  magnetized: boolean;
  pullSpeed: number;
  bobPhase: number;
}

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: "triangle" | "square" | "circle";
  rotation: number;
  rotationSpeed: number;
}

export interface FloatingTextEntity {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface ShockwaveEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  damage: number;
  knockback: number;
  life: number;
  maxLife: number;
  color: string;
  hitEnemyIds: Set<number>;
}

export interface LightningPoint {
  x: number;
  y: number;
}

export interface LightningArcEntity {
  points: LightningPoint[];
  life: number;
  maxLife: number;
  color: string;
}

export interface OrbitBladePose {
  x: number;
  y: number;
  angle: number;
  radius: number;
}

export interface HiddenPortalEntity {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tier: number;
  spinAngle: number;
}

export interface EnemyProjectileEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
}

interface SavedMainArenaState {
  playerX: number;
  playerY: number;
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  pickups: PickupEntity[];
  shockwaves: ShockwaveEntity[];
  lightningArcs: LightningArcEntity[];
}

const HIDDEN_PORTAL_INTERVAL = 300; // 5 minutes (300 seconds)
const HIDDEN_PORTAL_DURATION = 60; // Portal stays open for 60 seconds
const SECRET_ARENA_RADIUS = 380;
const ENEMY_HP_PER_LEVEL = 0.12; // +12% HP per player level
const ENEMY_DMG_PER_LEVEL = 0.08; // +8% Damage per player level

const DEFAULT_META_BONUSES: MetaBonuses = {
  bonusMaxHp: 0,
  damageMultiplier: 1,
  speedMultiplier: 1,
  magnetMultiplier: 1,
  goldMultiplier: 1,
};

const MAX_WEAPON_LEVEL = 5;
const MAX_PASSIVE_LEVEL = 5;
const MAX_ACTIVE_ENEMIES = 165;
const MAX_PARTICLES = 220;
const MAX_FLOATING_TEXTS = 75;
const BASE_PLAYER_HP = 100;
const BASE_MOVE_SPEED = 220;
const BASE_MAGNET_RADIUS = 100;

interface WeaponMeta {
  title: string;
  accent: string;
  descriptions: Record<number, string>;
}

interface PassiveMeta {
  title: string;
  accent: string;
  description: string;
}

const WEAPON_META: Record<WeaponId, WeaponMeta> = {
  pulse_bolt: {
    title: "Tia Xung Năng Lượng",
    accent: "#22D3EE",
    descriptions: {
      1: "Bắn tia năng lượng tự động về phía kẻ địch gần nhất.",
      2: "Bắn 2 tia xung cùng lúc, tăng sát thương và tốc độ bắn.",
      3: "Tia xung xuyên qua 2 kẻ địch, tăng mạnh sát thương.",
      4: "Bắn 3 tia xung liên tiếp với nhịp độ nhanh hơn.",
      5: "Tối đa: 4 tia xung tốc độ cao xuyên tới 3 kẻ địch.",
    },
  },
  orbit_blades: {
    title: "Lưỡi Xoay Quỹ Đạo",
    accent: "#38BDF8",
    descriptions: {
      1: "Triệu hồi 2 lưỡi dao hình học xoay quanh gây sát thương cận chiến.",
      2: "Tăng lên 3 lưỡi xoay, mở rộng bán kính và sát thương.",
      3: "Tăng lên 4 lưỡi xoay với tốc độ quay nhanh hơn.",
      4: "Tăng lên 5 lưỡi xoay tạo vòng chắn cực kỳ an toàn.",
      5: "Tối đa: 6 lưỡi xoay tốc độ cao nghiền nát mọi kẻ địch áp sát.",
    },
  },
  shockwave_nova: {
    title: "Sóng Xung Kích Nova",
    accent: "#818CF8",
    descriptions: {
      1: "Phát nổ vòng sóng năng lượng đẩy lùi và gây sát thương diện rộng.",
      2: "Mở rộng bán kính sóng Nova, tăng sát thương và giảm hồi chiêu.",
      3: "Sóng Nova lớn hơn nữa với lực đẩy lùi cực mạnh.",
      4: "Phát xung Nova nhanh hơn, càn quét đám đông hiệu quả.",
      5: "Tối đa: Đại địa chấn Nova tầm siêu rộng, hồi chiêu cực nhanh.",
    },
  },
  chain_spark: {
    title: "Tia Sét Liên Hoàn",
    accent: "#67E8F9",
    descriptions: {
      1: "Giật tia sét tức thời nhảy qua 3 mục tiêu gần nhau.",
      2: "Tia sét nhảy 4 mục tiêu, tăng tầm lan và sát thương.",
      3: "Tia sét nhảy 5 mục tiêu với nhịp giật nhanh hơn.",
      4: "Tia sét nhảy 6 mục tiêu, sát thương điện giật vượt trội.",
      5: "Tối đa: Bão sét nhảy tới 8 mục tiêu liên tiếp cực nhanh.",
    },
  },
};

const PASSIVE_META: Record<PassiveId, PassiveMeta> = {
  might: {
    title: "Lăng Kính Sức Mạnh",
    accent: "#F43F5E",
    description: "+18% sát thương cho toàn bộ vũ khí trong trận.",
  },
  haste: {
    title: "Vector Tốc Độ",
    accent: "#34D399",
    description: "+10% tốc độ di chuyển giúp né đòn linh hoạt hơn.",
  },
  magnet: {
    title: "Trường Hút Lượng Tử",
    accent: "#A855F7",
    description: "+28% phạm vi hút ngọc XP và Vàng từ xa.",
  },
  cooldown: {
    title: "Lõi Tăng Tốc Nhịp",
    accent: "#38BDF8",
    description: "-10% thời gian hồi chiêu cho toàn bộ vũ khí.",
  },
  vitality: {
    title: "Lõi Sinh Mệnh",
    accent: "#10B981",
    description: "+25 Máu tối đa và hồi ngay 25 HP.",
  },
};

function createEmptyEvents(): GameEvents {
  return {
    shot: false,
    hit: false,
    xpPickup: false,
    goldPickup: false,
    levelUp: false,
    nova: false,
    bossSpawn: false,
    hurt: false,
    gameOver: false,
  };
}

function calcXpToNext(level: number): number {
  return Math.round(35 + (level - 1) * 22 + Math.pow(level - 1, 1.45) * 10);
}

export class GameEngineModel {
  public phase: GamePhase = "ready";
  public difficulty: DifficultyId = "normal";
  public metaBonuses: MetaBonuses = { ...DEFAULT_META_BONUSES };
  public loadout: PlayerLoadout = { ...DEFAULT_PLAYER_LOADOUT };

  public player: PlayerState;
  public playerTrail: { x: number; y: number; alpha: number }[] = [];
  public weapons: Record<WeaponId, number>;
  public passives: Record<PassiveId, number>;

  public enemies: EnemyEntity[] = [];
  public projectiles: ProjectileEntity[] = [];
  public enemyProjectiles: EnemyProjectileEntity[] = [];
  public pickups: PickupEntity[] = [];
  public particles: ParticleEntity[] = [];
  public floatingTexts: FloatingTextEntity[] = [];
  public shockwaves: ShockwaveEntity[] = [];
  public lightningArcs: LightningArcEntity[] = [];

  // Hidden Boss Portal & Closed Secret Arena state
  public hiddenPortal: HiddenPortalEntity | null = null;
  public inSecretArena = false;
  public readonly secretArenaRadius = SECRET_ARENA_RADIUS;
  public secretRelicCount = 0;
  public bannerMessage: string | null = null;
  public bannerTone: HudBannerTone | null = null;

  public elapsedSeconds = 0;
  public score = 0;
  public kills = 0;
  public goldEarned = 0;

  public screenShake = 0;
  public shakeOffsetX = 0;
  public shakeOffsetY = 0;

  public orbitAngle = 0;

  private nextEntityId = 1;
  private spawnTimer = 0;
  private nextBossTime = 60;
  private bossSpawnCount = 0;
  private nextPortalTime = HIDDEN_PORTAL_INTERVAL;
  private portalSpawnCount = 0;
  private activeSecretTier = 1;
  private secretBossOrbCooldown = 2.4;
  private savedMainState: SavedMainArenaState | null = null;
  private bannerTimer = 0;

  private pulseCooldown = 0.25;
  private novaCooldown = 1.5;
  private chainCooldown = 1.0;
  private trailEmitTimer = 0;

  private scoreAccumulator = 0;
  private goldFractional = 0;

  constructor(bonuses: MetaBonuses = DEFAULT_META_BONUSES) {
    this.weapons = {
      pulse_bolt: 1,
      orbit_blades: 0,
      shockwave_nova: 0,
      chain_spark: 0,
    };
    this.passives = {
      vitality: 0,
      might: 0,
      haste: 0,
      magnet: 0,
      cooldown: 0,
    };
    this.player = this.createInitialPlayer(bonuses);
    this.reset(bonuses, "ready");
  }

  private createInitialPlayer(bonuses: MetaBonuses): PlayerState {
    const maxHp = Math.round(BASE_PLAYER_HP + bonuses.bonusMaxHp);
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 14,
      hp: maxHp,
      maxHp,
      xp: 0,
      xpToNext: calcXpToNext(1),
      level: 1,
      facingAngle: 0,
      invulnTimer: 0,
      hurtFlash: 0,
    };
  }

  public reset(
    bonuses: MetaBonuses = DEFAULT_META_BONUSES,
    initialPhase: GamePhase = "playing",
    difficulty: DifficultyId = "normal",
    loadout: PlayerLoadout = DEFAULT_PLAYER_LOADOUT
  ): void {
    this.metaBonuses = { ...bonuses };
    this.difficulty = difficulty;
    this.loadout = { ...loadout };
    this.phase = initialPhase;
    this.player = this.createInitialPlayer(this.metaBonuses);
    this.playerTrail = [];
    this.trailEmitTimer = 0;

    const hasHyperNova = this.loadout.module === "hyper_nova";
    const hasPhantomOrbit = this.loadout.module === "phantom_orbit";
    const hasStormConduit = this.loadout.module === "storm_conduit";

    this.weapons = {
      pulse_bolt: 1,
      orbit_blades: hasPhantomOrbit ? 1 : 0,
      shockwave_nova: hasHyperNova ? 1 : 0,
      chain_spark: hasStormConduit ? 1 : 0,
    };
    this.passives = {
      vitality: 0,
      might: 0,
      haste: 0,
      magnet: 0,
      cooldown: 0,
    };

    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.lightningArcs = [];

    this.hiddenPortal = null;
    this.inSecretArena = false;
    this.secretRelicCount = 0;
    this.savedMainState = null;
    this.bannerMessage = null;
    this.bannerTone = null;
    this.bannerTimer = 0;
    this.nextPortalTime = HIDDEN_PORTAL_INTERVAL;
    this.portalSpawnCount = 0;
    this.activeSecretTier = 1;
    this.secretBossOrbCooldown = 2.4;

    this.elapsedSeconds = 0;
    this.score = 0;
    this.kills = 0;
    this.goldEarned = 0;
    this.goldFractional = 0;
    this.scoreAccumulator = 0;

    this.screenShake = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.orbitAngle = 0;

    this.nextEntityId = 1;
    this.spawnTimer = 0.25;
    this.nextBossTime = 60;
    this.bossSpawnCount = 0;

    this.pulseCooldown = 0.2;
    this.novaCooldown = hasHyperNova ? 0.6 : 1.2;
    this.chainCooldown = hasStormConduit ? 0.5 : 0.9;
  }

  public getDamageMultiplier(): number {
    return (
      this.metaBonuses.damageMultiplier *
      (1 + this.passives.might * 0.18 + this.secretRelicCount * 0.25)
    );
  }

  public getMoveSpeed(): number {
    return (
      BASE_MOVE_SPEED *
      this.metaBonuses.speedMultiplier *
      (1 + this.passives.haste * 0.1 + this.secretRelicCount * 0.1)
    );
  }

  public getMagnetRadius(): number {
    return (
      BASE_MAGNET_RADIUS *
      this.metaBonuses.magnetMultiplier *
      (1 + this.passives.magnet * 0.28)
    );
  }

  public getCooldownMultiplier(): number {
    return Math.max(
      0.35,
      1 - this.passives.cooldown * 0.1 - this.secretRelicCount * 0.12
    );
  }

  public getLevelEnemyHpMultiplier(): number {
    return 1 + Math.max(0, this.player.level - 1) * ENEMY_HP_PER_LEVEL;
  }

  public getLevelEnemyDmgMultiplier(): number {
    return 1 + Math.max(0, this.player.level - 1) * ENEMY_DMG_PER_LEVEL;
  }

  private setBanner(
    message: string,
    tone: HudBannerTone,
    duration = 5.5
  ): void {
    this.bannerMessage = message;
    this.bannerTone = tone;
    this.bannerTimer = duration;
  }

  public getOrbitBlades(): OrbitBladePose[] {
    const level = this.weapons.orbit_blades;
    if (level <= 0) return [];

    const isPhantomOrbit = this.loadout.module === "phantom_orbit";
    const count = level + (isPhantomOrbit ? 2 : 1); // 2..6 (or 3..7 with Phantom Orbit)
    const orbitRadius = (isPhantomOrbit ? 72 : 66) + level * 8;
    const bladeRadius = 11 + level * 0.8;
    const poses: OrbitBladePose[] = [];

    for (let i = 0; i < count; i++) {
      const a = this.orbitAngle + (i * Math.PI * 2) / count;
      poses.push({
        x: this.player.x + Math.cos(a) * orbitRadius,
        y: this.player.y + Math.sin(a) * orbitRadius,
        angle: a + Math.PI / 2,
        radius: bladeRadius,
      });
    }

    return poses;
  }

  public update(
    dt: number,
    input: MoveInput,
    viewWidth: number,
    viewHeight: number
  ): GameEvents {
    const events = createEmptyEvents();

    if (this.phase !== "playing" || dt <= 0) {
      return events;
    }

    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    this.elapsedSeconds += dt;
    this.scoreAccumulator += dt * 4 * diff.rewardMult;
    if (this.scoreAccumulator >= 1) {
      const add = Math.floor(this.scoreAccumulator);
      this.score += add;
      this.scoreAccumulator -= add;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerMessage = null;
        this.bannerTone = null;
      }
    }

    // 1. Update player movement & timers
    this.updatePlayer(dt, input);

    // 1b. Update 5-minute Hidden Boss Portal (main arena only)
    this.updateHiddenPortal(dt, events);

    // 2. Spawning waves & bosses (paused while inside closed secret arena)
    if (!this.inSecretArena) {
      this.updateSpawning(dt, viewWidth, viewHeight, events);
    }

    // 3. Auto-weapons
    this.updateWeapons(dt, events);

    // 4. Projectiles, Enemy Orbs & Shockwaves
    this.updateProjectiles(dt, events);
    this.updateEnemyProjectiles(dt, events);
    this.updateShockwaves(dt, events);
    this.updateLightningArcs(dt);

    // 5. Enemies (movement, separation, player collision)
    this.updateEnemies(dt, events);

    // 6. Pickups (magnet pull & collection)
    this.updatePickups(dt, events);

    // 7. Visual juice (particles, floating texts, screen shake)
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateScreenShake(dt);

    // 8. Check death (or defeat inside Hidden Boss arena -> eject at 30% HP!)
    if (this.player.hp <= 0) {
      if (this.inSecretArena) {
        this.exitSecretArena(false, events);
        return events;
      }
      this.player.hp = 0;
      this.phase = "gameover";
      events.gameOver = true;
      this.addScreenShake(12);
      this.spawnBurst(this.player.x, this.player.y, "#22D3EE", 26, "triangle");
      return events;
    }

    // 9. Check level up
    if (this.player.xp >= this.player.xpToNext) {
      this.player.xp -= this.player.xpToNext;
      this.player.level += 1;
      this.player.xpToNext = calcXpToNext(this.player.level);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
      this.phase = "levelup";
      events.levelUp = true;
      this.spawnBurst(this.player.x, this.player.y, "#34D399", 18, "circle");
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 26,
        `LEVEL ${this.player.level}! QUÁI MẠNH HƠN!`,
        "#34D399",
        15
      );
    }

    return events;
  }

  private updatePlayer(dt: number, input: MoveInput): void {
    let dx = input.dx;
    let dy = input.dy;
    const len = Math.hypot(dx, dy);

    if (len > 0.001) {
      dx /= len;
      dy /= len;
      const speed = this.getMoveSpeed();
      this.player.vx = dx * speed;
      this.player.vy = dy * speed;
      this.player.facingAngle = Math.atan2(dy, dx);
    } else {
      this.player.vx *= Math.pow(0.001, dt);
      this.player.vy *= Math.pow(0.001, dt);
      if (Math.hypot(this.player.vx, this.player.vy) < 4) {
        this.player.vx = 0;
        this.player.vy = 0;
      }
    }

    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    // Clamp player strictly inside the closed secret boss arena
    if (this.inSecretArena) {
      const maxR = this.secretArenaRadius - this.player.radius - 4;
      const dist = Math.hypot(this.player.x, this.player.y);
      if (dist > maxR && dist > 0.001) {
        this.player.x = (this.player.x / dist) * maxR;
        this.player.y = (this.player.y / dist) * maxR;
      }
    }

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }
    if (this.player.hurtFlash > 0) {
      this.player.hurtFlash = Math.max(0, this.player.hurtFlash - dt);
    }

    // Update geometric skin motion trail
    for (let i = this.playerTrail.length - 1; i >= 0; i--) {
      this.playerTrail[i].alpha -= dt * 3.1;
      if (this.playerTrail[i].alpha <= 0) {
        this.playerTrail.splice(i, 1);
      }
    }
    if (this.loadout.skin !== "default") {
      this.trailEmitTimer -= dt;
      const moveMag = Math.hypot(this.player.vx, this.player.vy);
      if (moveMag > 25 && this.trailEmitTimer <= 0) {
        this.trailEmitTimer = 0.028;
        this.playerTrail.push({
          x: this.player.x,
          y: this.player.y,
          alpha: 0.65,
        });
        if (this.playerTrail.length > 18) {
          this.playerTrail.shift();
        }
      }
    }
  }

  private updateHiddenPortal(dt: number, events: GameEvents): void {
    if (this.inSecretArena) return;

    // Spawn a Hidden Boss Portal every 5 minutes (300s)
    if (!this.hiddenPortal && this.elapsedSeconds >= this.nextPortalTime) {
      this.portalSpawnCount += 1;
      this.nextPortalTime += HIDDEN_PORTAL_INTERVAL;

      const angle = Math.random() * Math.PI * 2;
      const dist = 250;
      this.hiddenPortal = {
        x: this.player.x + Math.cos(angle) * dist,
        y: this.player.y + Math.sin(angle) * dist,
        radius: 42,
        life: HIDDEN_PORTAL_DURATION,
        maxLife: HIDDEN_PORTAL_DURATION,
        tier: this.portalSpawnCount,
        spinAngle: 0,
      };
      events.bossSpawn = true;
      this.addScreenShake(9);
      this.setBanner(
        `CỔNG BOSS ẨN #${this.portalSpawnCount} ĐÃ MỞ! Bước vào cổng tím trong ${HIDDEN_PORTAL_DURATION}s để khiêu chiến!`,
        "purple",
        7
      );
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 44,
        "CỔNG BOSS ẨN ĐÃ MỞ!",
        "#C084FC",
        16
      );
    }

    if (!this.hiddenPortal) return;

    this.hiddenPortal.life -= dt;
    this.hiddenPortal.spinAngle += dt * 2.2;

    if (this.hiddenPortal.life <= 0) {
      this.hiddenPortal = null;
      this.setBanner("Cổng Boss Ẩn đã khép lại. Chờ đợt 5 phút tiếp theo!", "amber", 4);
      return;
    }

    // Check if player enters the portal
    const dx = this.player.x - this.hiddenPortal.x;
    const dy = this.player.y - this.hiddenPortal.y;
    const enterDist = this.player.radius + this.hiddenPortal.radius - 4;
    if (dx * dx + dy * dy <= enterDist * enterDist) {
      this.enterSecretArena(this.hiddenPortal.tier, events);
    }
  }

  private enterSecretArena(tier: number, events: GameEvents): void {
    // Freeze and store current main arena state
    this.savedMainState = {
      playerX: this.player.x,
      playerY: this.player.y,
      enemies: this.enemies,
      projectiles: this.projectiles,
      pickups: this.pickups,
      shockwaves: this.shockwaves,
      lightningArcs: this.lightningArcs,
    };

    this.hiddenPortal = null;
    this.inSecretArena = true;
    this.activeSecretTier = tier;
    this.secretBossOrbCooldown = 2.0;

    // Reset active lists inside sealed arena
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.pickups = [];
    this.shockwaves = [];
    this.lightningArcs = [];

    // Place player near bottom of sealed circular arena & Hidden Boss near top
    this.player.x = 0;
    this.player.y = 190;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.invulnTimer = 1.2;

    this.spawnEnemy("hidden_boss", 0, -145);
    events.bossSpawn = true;
    this.addScreenShake(12);
    this.spawnBurst(0, 190, "#C084FC", 20, "circle");
    this.spawnBurst(0, -145, "#E879F9", 28, "square");
    this.setBanner(
      `KHÔNG GIAN KÍN — BOSS ẨN CẤP ${tier}: HƯ KHÔNG VƯƠNG! Thắng nhận Cổ Vật Ẩn, thua bị đẩy ra còn 30% HP.`,
      "purple",
      6.5
    );
  }

  private exitSecretArena(victory: boolean, events?: GameEvents): void {
    const saved = this.savedMainState;
    this.inSecretArena = false;
    this.savedMainState = null;
    this.enemyProjectiles = [];

    if (saved) {
      this.player.x = saved.playerX;
      this.player.y = saved.playerY;
      this.enemies = saved.enemies;
      this.projectiles = saved.projectiles;
      this.pickups = saved.pickups;
      this.shockwaves = saved.shockwaves;
      this.lightningArcs = saved.lightningArcs;

      // Push nearby enemies safely away from return point so player isn't trapped
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d < 220) {
          const angle = d > 0.01 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
          e.x = this.player.x + Math.cos(angle) * 240;
          e.y = this.player.y + Math.sin(angle) * 240;
        }
      }
    } else {
      this.enemies = [];
      this.projectiles = [];
    }

    this.player.vx = 0;
    this.player.vy = 0;
    this.player.invulnTimer = 3.0;

    if (victory) {
      const diff = DIFFICULTY_CONFIGS[this.difficulty];
      const tier = this.activeSecretTier;
      this.secretRelicCount += 1;

      const bonusGold = Math.round(150 * tier * diff.rewardMult * this.metaBonuses.goldMultiplier);
      const bonusScore = Math.round(2000 * tier * diff.rewardMult);
      this.goldEarned += bonusGold;
      this.score += bonusScore;

      // Hidden Relic Permanent In-Run Reward: +30 Max HP, Full Heal, +25% DMG, -12% CD, +10% Speed, +1 Weapon Level
      this.player.maxHp += 30;
      this.player.hp = this.player.maxHp;

      const weaponOrder: WeaponId[] = [
        "pulse_bolt",
        "orbit_blades",
        "shockwave_nova",
        "chain_spark",
      ];
      let upgradedLabel = "";
      for (const wId of weaponOrder) {
        if (this.weapons[wId] < MAX_WEAPON_LEVEL) {
          this.weapons[wId] += 1;
          upgradedLabel = `, +1 cấp ${WEAPON_META[wId].title}`;
          break;
        }
      }

      if (events) {
        events.levelUp = true;
      }
      this.addScreenShake(12);
      this.spawnBurst(this.player.x, this.player.y, "#34D399", 30, "circle");
      this.spawnBurst(this.player.x, this.player.y, "#FBBF24", 22, "square");
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 38,
        `PHẦN THƯỞNG ẨN! +${bonusGold}G • FULL HP`,
        "#34D399",
        16
      );
      this.setBanner(
        `CHIẾN THẮNG BOSS ẨN! Nhận Cổ Vật #${this.secretRelicCount}: +25% ST, -12% Hồi chiêu, +30 HP tối đa, Hồi đầy máu, +${bonusGold} Vàng${upgradedLabel}!`,
        "emerald",
        8
      );
    } else {
      // Defeated inside secret arena: Ejected back to main arena with 30% max HP!
      this.player.hp = Math.max(1, Math.round(this.player.maxHp * 0.3));
      this.player.hurtFlash = 0.35;
      if (events) {
        events.hurt = true;
      }
      this.addScreenShake(12);
      this.spawnBurst(this.player.x, this.player.y, "#F43F5E", 24, "triangle");
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 36,
        "BỊ ĐẨY RA! CÒN 30% HP",
        "#FB7185",
        16
      );
      this.setBanner(
        `THẤT BẠI TRƯỚC BOSS ẨN! Bạn bị đẩy về đấu trường chính với 30% máu (${this.player.hp}/${this.player.maxHp} HP).`,
        "rose",
        6.5
      );
    }
  }

  private updateEnemyProjectiles(dt: number, events: GameEvents): void {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      if (ep.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;

      if (this.inSecretArena) {
        const distFromCenter = Math.hypot(ep.x, ep.y);
        if (distFromCenter > this.secretArenaRadius) {
          this.enemyProjectiles.splice(i, 1);
          continue;
        }
      }

      const dx = this.player.x - ep.x;
      const dy = this.player.y - ep.y;
      const hitDist = this.player.radius + ep.radius - 2;
      if (dx * dx + dy * dy <= hitDist * hitDist) {
        if (this.player.invulnTimer <= 0) {
          this.player.hp = Math.max(0, this.player.hp - ep.damage);
          this.player.invulnTimer = 0.48;
          this.player.hurtFlash = 0.22;
          events.hurt = true;
          this.addScreenShake(7);
          this.spawnFloatingText(
            this.player.x,
            this.player.y - 22,
            `-${ep.damage}`,
            "#E879F9",
            14
          );
        }
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private updateSpawning(
    dt: number,
    viewWidth: number,
    viewHeight: number,
    events: GameEvents
  ): void {
    const safeW = Math.max(viewWidth, 640);
    const safeH = Math.max(viewHeight, 480);
    const spawnDist = Math.hypot(safeW, safeH) * 0.54 + 55;

    // Boss spawn every 60 seconds
    if (this.elapsedSeconds >= this.nextBossTime) {
      this.bossSpawnCount += 1;
      this.nextBossTime += 60;
      const angle = Math.random() * Math.PI * 2;
      const bx = this.player.x + Math.cos(angle) * (spawnDist + 20);
      const by = this.player.y + Math.sin(angle) * (spawnDist + 20);
      this.spawnEnemy("boss", bx, by);
      events.bossSpawn = true;
      this.addScreenShake(10);
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 46,
        "CẢNH BÁO: BOSS XUẤT HIỆN!",
        "#F59E0B",
        16
      );
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    // Smoothly ramp spawn cadence with survival time & selected difficulty
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const progress = this.elapsedSeconds;
    const baseInterval = Math.max(0.24, 1.05 - progress * 0.0042);
    this.spawnTimer = Math.max(0.18, baseInterval / diff.spawnRateMult);

    if (this.enemies.length >= MAX_ACTIVE_ENEMIES) return;

    const batchCount =
      progress < 18 ? 1 : progress < 50 ? 2 : progress < 105 ? 3 : 4;

    for (let i = 0; i < batchCount; i++) {
      if (this.enemies.length >= MAX_ACTIVE_ENEMIES) break;
      const kind = this.pickEnemyKind(progress);
      const angle = Math.random() * Math.PI * 2;
      const jitter = (Math.random() - 0.5) * 40;
      const x = this.player.x + Math.cos(angle) * (spawnDist + jitter);
      const y = this.player.y + Math.sin(angle) * (spawnDist + jitter);
      this.spawnEnemy(kind, x, y);
    }
  }

  private pickEnemyKind(elapsed: number): EnemyKind {
    const roll = Math.random();
    if (elapsed >= 45) {
      if (roll < 0.22) return "dasher";
      if (roll < 0.45) return "brute";
      return "swarmer";
    }
    if (elapsed >= 20) {
      if (roll < 0.26) return "brute";
      return "swarmer";
    }
    return "swarmer";
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number): void {
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const levelHpMult = this.getLevelEnemyHpMultiplier();
    const levelDmgMult = this.getLevelEnemyDmgMultiplier();
    const timeHpScale = 1 + this.elapsedSeconds / 55;
    const hpScale = timeHpScale * levelHpMult * diff.hpMult;
    const dmgScale = levelDmgMult * diff.dmgMult;
    const speedScale =
      (1 + Math.min(0.45, this.elapsedSeconds / 240)) * diff.speedMult;

    let radius = 12;
    let maxHp = 24 * hpScale;
    let speed = 115 * speedScale;
    let contactDamage = Math.max(1, Math.round(9 * dmgScale));
    let scoreValue = Math.round(15 * diff.rewardMult);
    let xpValue = 12;

    if (kind === "brute") {
      radius = 19;
      maxHp = 88 * hpScale;
      speed = 74 * speedScale;
      contactDamage = Math.max(1, Math.round(16 * dmgScale));
      scoreValue = Math.round(40 * diff.rewardMult);
      xpValue = 28;
    } else if (kind === "dasher") {
      radius = 14;
      maxHp = 46 * hpScale;
      speed = 92 * speedScale;
      contactDamage = Math.max(1, Math.round(14 * dmgScale));
      scoreValue = Math.round(35 * diff.rewardMult);
      xpValue = 24;
    } else if (kind === "boss") {
      radius = 36;
      maxHp = (520 + (this.bossSpawnCount - 1) * 460) * levelHpMult * diff.hpMult;
      speed = 88 * Math.min(1.35, speedScale);
      contactDamage = Math.max(1, Math.round(24 * dmgScale));
      scoreValue = Math.round(
        (400 + (this.bossSpawnCount - 1) * 150) * diff.rewardMult
      );
      xpValue = 140;
    } else if (kind === "hidden_boss") {
      radius = 44;
      const tier = this.activeSecretTier;
      maxHp = (1350 + (tier - 1) * 1100) * levelHpMult * diff.hpMult;
      speed = 96 * Math.min(1.32, diff.speedMult);
      contactDamage = Math.max(1, Math.round(28 * dmgScale));
      scoreValue = Math.round(1200 * tier * diff.rewardMult);
      xpValue = 220;
    }

    const roundedHp = Math.max(1, Math.round(maxHp));

    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: roundedHp,
      maxHp: roundedHp,
      speed,
      contactDamage,
      scoreValue,
      xpValue,
      angle: Math.atan2(this.player.y - y, this.player.x - x),
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      dashCooldown: 1.6 + Math.random() * 1.4,
      dashTelegraph: 0,
      dashTimer: 0,
      dashDirX: 1,
      dashDirY: 0,
      orbitHitCooldown: 0,
    });
  }

  private updateWeapons(dt: number, events: GameEvents): void {
    const cdMult = this.getCooldownMultiplier();
    const dmgMult = this.getDamageMultiplier();

    // 1. Pulse Bolt (boosted by Plasma Rail weapon module)
    const pulseLvl = this.weapons.pulse_bolt;
    if (pulseLvl > 0) {
      this.pulseCooldown -= dt;
      if (this.pulseCooldown <= 0) {
        const isPlasmaRail = this.loadout.module === "plasma_rail";
        const baseCd = [0.72, 0.64, 0.56, 0.5, 0.42][pulseLvl - 1] ?? 0.42;
        const count =
          ([1, 2, 2, 3, 4][pulseLvl - 1] ?? 4) + (isPlasmaRail ? 1 : 0);
        const pierce =
          ([1, 1, 2, 2, 3][pulseLvl - 1] ?? 3) + (isPlasmaRail ? 1 : 0);
        const baseDmg = [22, 26, 32, 38, 46][pulseLvl - 1] ?? 46;
        const damage = Math.round(baseDmg * dmgMult);

        const target = this.findNearestEnemy(this.player.x, this.player.y, 680);
        const baseAngle = target
          ? Math.atan2(target.y - this.player.y, target.x - this.player.x)
          : this.player.facingAngle;

        const spreadStep = 0.14;
        const startOffset = -((count - 1) * spreadStep) / 2;
        const projSpeed = isPlasmaRail ? 710 : 570;

        for (let i = 0; i < count; i++) {
          const angle = baseAngle + startOffset + i * spreadStep;
          const vx = Math.cos(angle) * projSpeed;
          const vy = Math.sin(angle) * projSpeed;
          this.projectiles.push({
            id: this.nextEntityId++,
            x: this.player.x + Math.cos(angle) * 14,
            y: this.player.y + Math.sin(angle) * 14,
            prevX: this.player.x,
            prevY: this.player.y,
            vx,
            vy,
            radius: isPlasmaRail ? 6.5 : 5.5,
            damage,
            pierceLeft: pierce,
            life: 1.35,
            maxLife: 1.35,
            hitEnemyIds: new Set<number>(),
          });
        }

        this.pulseCooldown = baseCd * cdMult;
        events.shot = true;
      }
    }

    // 2. Orbit Blades (boosted by Phantom Orbit weapon module)
    const orbitLvl = this.weapons.orbit_blades;
    if (orbitLvl > 0) {
      const isPhantomOrbit = this.loadout.module === "phantom_orbit";
      const spinSpeed =
        (2.55 + orbitLvl * 0.34) * (isPhantomOrbit ? 1.25 : 1);
      this.orbitAngle += spinSpeed * dt;
      const blades = this.getOrbitBlades();
      const baseDmg = [18, 24, 30, 37, 46][orbitLvl - 1] ?? 46;
      const damage = Math.round(baseDmg * dmgMult);

      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const enemy = this.enemies[i];
        if (enemy.orbitHitCooldown > 0) continue;

        for (let b = 0; b < blades.length; b++) {
          const blade = blades[b];
          const dx = enemy.x - blade.x;
          const dy = enemy.y - blade.y;
          const hitDist = enemy.radius + blade.radius;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            enemy.orbitHitCooldown = 0.3;
            const pushAngle = Math.atan2(
              enemy.y - this.player.y,
              enemy.x - this.player.x
            );
            this.damageEnemy(
              enemy,
              damage,
              Math.cos(pushAngle) * 110,
              Math.sin(pushAngle) * 110,
              isPhantomOrbit ? "#C084FC" : "#38BDF8",
              events
            );
            break;
          }
        }
      }
    }

    // 3. Shockwave Nova (boosted by Hyper Nova weapon module when equipped)
    const novaLvl = this.weapons.shockwave_nova;
    if (novaLvl > 0) {
      this.novaCooldown -= dt;
      if (this.novaCooldown <= 0) {
        const isHyperNova = this.loadout.module === "hyper_nova";
        const baseCd = [4.6, 4.1, 3.6, 3.1, 2.55][novaLvl - 1] ?? 2.55;
        const baseRadius = [160, 190, 220, 255, 295][novaLvl - 1] ?? 295;
        const maxRadius = Math.round(baseRadius * (isHyperNova ? 1.35 : 1));
        const baseDmg = [28, 38, 50, 65, 84][novaLvl - 1] ?? 84;
        const baseKnockback = [170, 200, 230, 265, 300][novaLvl - 1] ?? 300;
        const knockback = Math.round(baseKnockback * (isHyperNova ? 1.3 : 1));
        const damage = Math.round(baseDmg * dmgMult);

        this.shockwaves.push({
          id: this.nextEntityId++,
          x: this.player.x,
          y: this.player.y,
          radius: 18,
          maxRadius,
          damage,
          knockback,
          life: 0.45,
          maxLife: 0.45,
          color: isHyperNova ? "#F43F5E" : "#818CF8",
          hitEnemyIds: new Set<number>(),
        });

        this.novaCooldown = baseCd * cdMult;
        this.addScreenShake(isHyperNova ? 5.8 : 4.5);
        events.nova = true;
      }
    }

    // 4. Chain Spark (boosted by Storm Conduit weapon module)
    const chainLvl = this.weapons.chain_spark;
    if (chainLvl > 0) {
      this.chainCooldown -= dt;
      if (this.chainCooldown <= 0) {
        const isStormConduit = this.loadout.module === "storm_conduit";
        const baseCd = [2.2, 1.92, 1.66, 1.42, 1.18][chainLvl - 1] ?? 1.18;
        const jumps =
          ([3, 4, 5, 6, 8][chainLvl - 1] ?? 8) + (isStormConduit ? 2 : 0);
        const baseRange = [260, 285, 310, 340, 375][chainLvl - 1] ?? 375;
        const range = Math.round(baseRange * (isStormConduit ? 1.2 : 1));
        const baseDmg = [26, 34, 43, 54, 68][chainLvl - 1] ?? 68;
        const damage = Math.round(baseDmg * dmgMult);

        const first = this.findNearestEnemy(this.player.x, this.player.y, range);
        if (first) {
          this.fireChainSpark(first, jumps, range * 0.82, damage, events);
          this.chainCooldown = baseCd * cdMult;
          events.shot = true;
        } else {
          // Retry quickly once an enemy enters range
          this.chainCooldown = 0.2;
        }
      }
    }
  }

  private fireChainSpark(
    firstTarget: EnemyEntity,
    maxJumps: number,
    jumpRange: number,
    damage: number,
    events: GameEvents
  ): void {
    const hitIds = new Set<number>();
    const chainTargets: EnemyEntity[] = [firstTarget];
    hitIds.add(firstTarget.id);

    let currX = firstTarget.x;
    let currY = firstTarget.y;

    for (let j = 1; j < maxJumps; j++) {
      let best: EnemyEntity | null = null;
      let bestDistSq = jumpRange * jumpRange;

      for (let i = 0; i < this.enemies.length; i++) {
        const candidate = this.enemies[i];
        if (hitIds.has(candidate.id) || candidate.hp <= 0) continue;
        const dx = candidate.x - currX;
        const dy = candidate.y - currY;
        const dSq = dx * dx + dy * dy;
        if (dSq <= bestDistSq) {
          bestDistSq = dSq;
          best = candidate;
        }
      }

      if (!best) break;
      hitIds.add(best.id);
      chainTargets.push(best);
      currX = best.x;
      currY = best.y;
    }

    // Build jagged polyline from player -> target 1 -> target 2 -> ...
    const points: LightningPoint[] = [{ x: this.player.x, y: this.player.y }];
    let prevX = this.player.x;
    let prevY = this.player.y;

    for (const target of chainTargets) {
      const segs = 3;
      const dx = target.x - prevX;
      const dy = target.y - prevY;
      const dist = Math.hypot(dx, dy) || 1;
      const perpX = -dy / dist;
      const perpY = dx / dist;

      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const offset = (Math.random() - 0.5) * Math.min(26, dist * 0.22);
        points.push({
          x: prevX + dx * t + perpX * offset,
          y: prevY + dy * t + perpY * offset,
        });
      }
      points.push({ x: target.x, y: target.y });
      prevX = target.x;
      prevY = target.y;
    }

    const isStormConduit = this.loadout.module === "storm_conduit";
    const sparkColor = isStormConduit ? "#FACC15" : "#67E8F9";

    this.lightningArcs.push({
      points,
      life: isStormConduit ? 0.28 : 0.22,
      maxLife: isStormConduit ? 0.28 : 0.22,
      color: sparkColor,
    });

    for (const target of chainTargets) {
      this.damageEnemy(target, damage, 0, 0, sparkColor, events);
    }
  }

  private updateProjectiles(dt: number, events: GameEvents): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      let removed = false;
      for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
        const enemy = this.enemies[eIdx];
        if (enemy.hp <= 0 || p.hitEnemyIds.has(enemy.id)) continue;

        const dx = enemy.x - p.x;
        const dy = enemy.y - p.y;
        const hitDist = enemy.radius + p.radius;

        if (dx * dx + dy * dy <= hitDist * hitDist) {
          p.hitEnemyIds.add(enemy.id);
          const speed = Math.hypot(p.vx, p.vy) || 1;
          this.damageEnemy(
            enemy,
            p.damage,
            (p.vx / speed) * 85,
            (p.vy / speed) * 85,
            "#22D3EE",
            events
          );
          p.pierceLeft -= 1;
          if (p.pierceLeft <= 0) {
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }

      if (removed) continue;
    }
  }

  private updateShockwaves(dt: number, events: GameEvents): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 18 + (sw.maxRadius - 18) * (1 - Math.pow(1 - progress, 2));

      for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
        const enemy = this.enemies[eIdx];
        if (enemy.hp <= 0 || sw.hitEnemyIds.has(enemy.id)) continue;
        const dx = enemy.x - sw.x;
        const dy = enemy.y - sw.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= sw.radius + enemy.radius) {
          sw.hitEnemyIds.add(enemy.id);
          const nx = dist > 0.001 ? dx / dist : 1;
          const ny = dist > 0.001 ? dy / dist : 0;
          const kbScale = enemy.kind === "boss" ? 0.25 : 1;
          this.damageEnemy(
            enemy,
            sw.damage,
            nx * sw.knockback * kbScale,
            ny * sw.knockback * kbScale,
            "#A5B4FC",
            events
          );
        }
      }

      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private updateLightningArcs(dt: number): void {
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) {
        this.lightningArcs.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number, events: GameEvents): void {
    // Spatial hash grid for O(N) smooth enemy-enemy separation
    const cellSize = 64;
    const grid = new Map<string, EnemyEntity[]>();

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const cx = Math.floor(e.x / cellSize);
      const cy = Math.floor(e.y / cellSize);
      const key = `${cx},${cy}`;
      const bucket = grid.get(key);
      if (bucket) {
        bucket.push(e);
      } else {
        grid.set(key, [e]);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.orbitHitCooldown > 0) {
        e.orbitHitCooldown = Math.max(0, e.orbitHitCooldown - dt);
      }

      const toPlayerX = this.player.x - e.x;
      const toPlayerY = this.player.y - e.y;
      const distToPlayer = Math.hypot(toPlayerX, toPlayerY) || 1;

      // Recycle far-off non-boss enemies ahead of player so waves stay lively
      if (e.kind !== "boss" && distToPlayer > 1350) {
        const angle = Math.random() * Math.PI * 2;
        e.x = this.player.x + Math.cos(angle) * 760;
        e.y = this.player.y + Math.sin(angle) * 760;
        continue;
      }

      const dirX = toPlayerX / distToPlayer;
      const dirY = toPlayerY / distToPlayer;

      // Dasher & Hidden Boss burst/projectile behaviors
      if (e.kind === "dasher") {
        if (e.dashTimer > 0) {
          e.dashTimer -= dt;
          e.vx = e.dashDirX * 335;
          e.vy = e.dashDirY * 335;
          e.angle = Math.atan2(e.dashDirY, e.dashDirX);
        } else if (e.dashTelegraph > 0) {
          e.dashTelegraph -= dt;
          e.vx = dirX * e.speed * 0.2;
          e.vy = dirY * e.speed * 0.2;
          e.angle = Math.atan2(e.dashDirY, e.dashDirX);
          if (e.dashTelegraph <= 0) {
            e.dashTimer = 0.38;
          }
        } else {
          e.dashCooldown -= dt;
          e.vx = dirX * e.speed;
          e.vy = dirY * e.speed;
          e.angle = Math.atan2(dirY, dirX);
          if (e.dashCooldown <= 0 && distToPlayer < 420) {
            e.dashTelegraph = 0.34;
            e.dashCooldown = 2.6 + Math.random() * 0.9;
            e.dashDirX = dirX;
            e.dashDirY = dirY;
          }
        }
      } else if (e.kind === "hidden_boss") {
        e.angle += dt * 1.4;

        // Radial void orb burst
        this.secretBossOrbCooldown -= dt;
        if (this.secretBossOrbCooldown <= 0) {
          this.secretBossOrbCooldown = Math.max(1.8, 2.8 - this.activeSecretTier * 0.2);
          const orbCount = 8 + Math.min(4, this.activeSecretTier * 2);
          const orbSpeed = 205;
          const orbDamage = Math.max(1, Math.round(e.contactDamage * 0.72));
          for (let k = 0; k < orbCount; k++) {
            const a = e.angle + (k * Math.PI * 2) / orbCount;
            this.enemyProjectiles.push({
              id: this.nextEntityId++,
              x: e.x + Math.cos(a) * (e.radius + 6),
              y: e.y + Math.sin(a) * (e.radius + 6),
              vx: Math.cos(a) * orbSpeed,
              vy: Math.sin(a) * orbSpeed,
              radius: 7,
              damage: orbDamage,
              life: 3.5,
              color: "#E879F9",
            });
          }
          events.nova = true;
        }

        // Periodic telegraphed dash inside sealed arena
        if (e.dashTimer > 0) {
          e.dashTimer -= dt;
          e.vx = e.dashDirX * 370;
          e.vy = e.dashDirY * 370;
        } else if (e.dashTelegraph > 0) {
          e.dashTelegraph -= dt;
          e.vx = dirX * e.speed * 0.15;
          e.vy = dirY * e.speed * 0.15;
          if (e.dashTelegraph <= 0) {
            e.dashTimer = 0.48;
          }
        } else {
          e.dashCooldown -= dt;
          e.vx = dirX * e.speed;
          e.vy = dirY * e.speed;
          if (e.dashCooldown <= 0) {
            e.dashTelegraph = 0.55;
            e.dashCooldown = 3.8;
            e.dashDirX = dirX;
            e.dashDirY = dirY;
          }
        }
      } else {
        e.vx = dirX * e.speed;
        e.vy = dirY * e.speed;
        if (e.kind === "boss") {
          e.angle += dt * 0.9;
        } else {
          e.angle = Math.atan2(dirY, dirX);
        }
      }

      // Apply soft separation from nearby neighbors
      let sepX = 0;
      let sepY = 0;
      const cx = Math.floor(e.x / cellSize);
      const cy = Math.floor(e.y / cellSize);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          const neighbors = grid.get(`${gx},${gy}`);
          if (!neighbors) continue;
          for (let n = 0; n < neighbors.length; n++) {
            const other = neighbors[n];
            if (other.id === e.id) continue;
            const dx = e.x - other.x;
            const dy = e.y - other.y;
            const minDist = e.radius + other.radius + 2;
            const dSq = dx * dx + dy * dy;
            if (dSq > 0.01 && dSq < minDist * minDist) {
              const d = Math.sqrt(dSq);
              const overlap = (minDist - d) / minDist;
              sepX += (dx / d) * overlap * 120;
              sepY += (dy / d) * overlap * 120;
            }
          }
        }
      }

      // Decay knockback velocity smoothly
      const kbDecay = Math.pow(0.002, dt);
      e.knockVx *= kbDecay;
      e.knockVy *= kbDecay;

      e.x += (e.vx + sepX + e.knockVx) * dt;
      e.y += (e.vy + sepY + e.knockVy) * dt;

      if (this.inSecretArena) {
        const maxR = this.secretArenaRadius - e.radius - 4;
        const dist = Math.hypot(e.x, e.y);
        if (dist > maxR && dist > 0.001) {
          e.x = (e.x / dist) * maxR;
          e.y = (e.y / dist) * maxR;
        }
      }

      // Player contact collision
      const hitDist = e.radius + this.player.radius - 2;
      const pDx = this.player.x - e.x;
      const pDy = this.player.y - e.y;
      if (pDx * pDx + pDy * pDy <= hitDist * hitDist) {
        if (this.player.invulnTimer <= 0) {
          this.player.hp = Math.max(0, this.player.hp - e.contactDamage);
          this.player.invulnTimer = 0.48;
          this.player.hurtFlash = 0.22;
          events.hurt = true;
          this.addScreenShake(7.5);
          this.spawnFloatingText(
            this.player.x,
            this.player.y - 22,
            `-${e.contactDamage}`,
            "#FB7185",
            14
          );
          this.spawnBurst(this.player.x, this.player.y, "#F43F5E", 8, "circle");
        }
      }
    }
  }

  private damageEnemy(
    enemy: EnemyEntity,
    amount: number,
    knockVx: number,
    knockVy: number,
    accentColor: string,
    events: GameEvents
  ): void {
    if (enemy.hp <= 0) return;

    enemy.hp -= amount;
    enemy.hitFlash = 0.1;
    const kbResist =
      enemy.kind === "hidden_boss"
        ? 0.06
        : enemy.kind === "boss"
          ? 0.12
          : enemy.kind === "brute"
            ? 0.45
            : 1;
    enemy.knockVx += knockVx * kbResist;
    enemy.knockVy += knockVy * kbResist;
    events.hit = true;

    this.spawnFloatingText(
      enemy.x + (Math.random() - 0.5) * 14,
      enemy.y - enemy.radius - 4,
      `${amount}`,
      "#F8FAFC",
      enemy.kind === "boss" || enemy.kind === "hidden_boss" ? 14 : 12
    );

    if (enemy.hp <= 0) {
      this.handleEnemyDeath(enemy, accentColor, events);
    }
  }

  private handleEnemyDeath(
    enemy: EnemyEntity,
    accentColor: string,
    events?: GameEvents
  ): void {
    this.kills += 1;
    this.score += enemy.scoreValue;

    if (enemy.kind === "hidden_boss") {
      this.exitSecretArena(true, events);
      return;
    }

    const particleColor =
      enemy.kind === "swarmer"
        ? "#F43F5E"
        : enemy.kind === "brute"
          ? "#F97316"
          : enemy.kind === "dasher"
            ? "#A855F7"
            : "#F59E0B";

    const shape =
      enemy.kind === "swarmer"
        ? "triangle"
        : enemy.kind === "brute"
          ? "square"
          : "circle";

    if (enemy.kind === "boss") {
      this.addScreenShake(12);
      this.spawnBurst(enemy.x, enemy.y, "#F59E0B", 24, "square");
      this.spawnBurst(enemy.x, enemy.y, "#EF4444", 18, "triangle");
      this.spawnFloatingText(
        enemy.x,
        enemy.y - 34,
        `BOSS ĐÃ BỊ HẠ! +${enemy.scoreValue}`,
        "#FBBF24",
        16
      );

      // Big XP & Gold burst from Boss
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.random() * 0.3;
        const r = 18 + Math.random() * 34;
        this.spawnPickup("xp", enemy.x + Math.cos(a) * r, enemy.y + Math.sin(a) * r, 22);
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const r = 16 + Math.random() * 44;
        this.spawnPickup("gold", enemy.x + Math.cos(a) * r, enemy.y + Math.sin(a) * r, 5);
      }
    } else {
      this.spawnBurst(enemy.x, enemy.y, particleColor, 7, shape);
      this.spawnBurst(enemy.x, enemy.y, accentColor, 3, "circle");

      // XP gem drop
      this.spawnPickup("xp", enemy.x, enemy.y, enemy.xpValue);

      // Gold coin drop chance
      const goldChance =
        enemy.kind === "brute" ? 0.5 : enemy.kind === "dasher" ? 0.42 : 0.25;
      if (Math.random() < goldChance) {
        const goldVal = enemy.kind === "brute" ? 3 : enemy.kind === "dasher" ? 2 : 1;
        this.spawnPickup(
          "gold",
          enemy.x + (Math.random() - 0.5) * 18,
          enemy.y + (Math.random() - 0.5) * 18,
          goldVal
        );
      }
    }
  }

  private spawnPickup(
    kind: "xp" | "gold",
    x: number,
    y: number,
    value: number
  ): void {
    // Keep pickup count reasonable in long runs by merging distant drops
    if (this.pickups.length > 260) {
      this.pickups.shift();
    }
    this.pickups.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      value,
      radius: kind === "xp" ? 6 : 6.5,
      magnetized: false,
      pullSpeed: 120,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private updatePickups(dt: number, events: GameEvents): void {
    const magnetRadius = this.getMagnetRadius();
    const magnetRadiusSq = magnetRadius * magnetRadius;
    const collectDist = this.player.radius + 10;
    const collectDistSq = collectDist * collectDist;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.bobPhase += dt * 4.5;

      const dx = this.player.x - p.x;
      const dy = this.player.y - p.y;
      const distSq = dx * dx + dy * dy;

      if (!p.magnetized && distSq <= magnetRadiusSq) {
        p.magnetized = true;
      }

      if (p.magnetized) {
        const dist = Math.sqrt(distSq) || 1;
        p.pullSpeed = Math.min(680, p.pullSpeed + 920 * dt);
        p.x += (dx / dist) * p.pullSpeed * dt;
        p.y += (dy / dist) * p.pullSpeed * dt;
      }

      const postDx = this.player.x - p.x;
      const postDy = this.player.y - p.y;
      if (postDx * postDx + postDy * postDy <= collectDistSq) {
        if (p.kind === "xp") {
          this.player.xp += p.value * this.loadout.xpMultiplier;
          this.score += 2;
          events.xpPickup = true;
        } else {
          const exactGold =
            p.value *
            this.metaBonuses.goldMultiplier *
            DIFFICULTY_CONFIGS[this.difficulty].rewardMult;
          this.goldFractional += exactGold;
          const whole = Math.floor(this.goldFractional);
          if (whole > 0) {
            this.goldEarned += whole;
            this.goldFractional -= whole;
          }
          this.score += 10;
          events.goldPickup = true;
          this.spawnFloatingText(
            this.player.x + (Math.random() - 0.5) * 16,
            this.player.y - 20,
            `+${Math.max(1, Math.round(exactGold))}G`,
            "#FBBF24",
            12
          );
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: "triangle" | "square" | "circle"
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const speed = 55 + Math.random() * 190;
      const maxLife = 0.28 + Math.random() * 0.34;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 4.5,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        shape,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 10,
      });
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    size: number
  ): void {
    if (this.floatingTexts.length >= MAX_FLOATING_TEXTS) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      size,
      life: 0.72,
      maxLife: 0.72,
    });
  }

  private updateParticles(dt: number): void {
    const drag = Math.pow(0.08, dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vx *= drag;
      pt.vy *= drag;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.rotationSpeed * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.35, dt);
    }
  }

  private addScreenShake(magnitude: number): void {
    this.screenShake = Math.min(14, Math.max(this.screenShake, magnitude));
  }

  private updateScreenShake(dt: number): void {
    if (this.screenShake <= 0.1) {
      this.screenShake = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      return;
    }
    this.screenShake *= Math.pow(0.0005, dt);
    const angle = Math.random() * Math.PI * 2;
    this.shakeOffsetX = Math.cos(angle) * this.screenShake;
    this.shakeOffsetY = Math.sin(angle) * this.screenShake;
  }

  private findNearestEnemy(
    fromX: number,
    fromY: number,
    maxRange: number
  ): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestDistSq = maxRange * maxRange;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      const dx = e.x - fromX;
      const dy = e.y - fromY;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = e;
      }
    }

    return best;
  }

  public generateUpgradeOptions(): UpgradeOption[] {
    const pool: UpgradeOption[] = [];

    const weaponIds: WeaponId[] = [
      "pulse_bolt",
      "orbit_blades",
      "shockwave_nova",
      "chain_spark",
    ];

    for (const key of weaponIds) {
      const current = this.weapons[key];
      if (current < MAX_WEAPON_LEVEL) {
        const nextLevel = current + 1;
        const meta = WEAPON_META[key];
        pool.push({
          id: `weapon:${key}:${nextLevel}`,
          kind: "weapon",
          key,
          title: meta.title,
          description: meta.descriptions[nextLevel] ?? meta.descriptions[5],
          nextLevel,
          accent: meta.accent,
        });
      }
    }

    const passiveIds: PassiveId[] = [
      "might",
      "haste",
      "magnet",
      "cooldown",
      "vitality",
    ];

    for (const key of passiveIds) {
      const current = this.passives[key];
      if (current < MAX_PASSIVE_LEVEL) {
        const nextLevel = current + 1;
        const meta = PASSIVE_META[key];
        pool.push({
          id: `passive:${key}:${nextLevel}`,
          kind: "passive",
          key,
          title: meta.title,
          description: meta.description,
          nextLevel,
          accent: meta.accent,
        });
      }
    }

    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const selected = pool.slice(0, 3);

    // Fallback options if all weapons & passives are maxed in ultra-late runs
    if (selected.length === 0) {
      return [
        {
          id: `passive:vitality:${this.passives.vitality + 1}`,
          kind: "passive",
          key: "vitality",
          title: "Hồi Phục Khẩn Cấp",
          description: "Hồi ngay 40 HP và tăng thêm +15 Máu tối đa.",
          nextLevel: this.passives.vitality + 1,
          accent: "#10B981",
        },
        {
          id: `passive:might:${this.passives.might + 1}`,
          kind: "passive",
          key: "might",
          title: "Quá Tải Sức Mạnh",
          description: "+18% sát thương toàn bộ vũ khí cho giai đoạn siêu cuối.",
          nextLevel: this.passives.might + 1,
          accent: "#F43F5E",
        },
        {
          id: `passive:haste:${this.passives.haste + 1}`,
          kind: "passive",
          key: "haste",
          title: "Gia Tốc Vô Cực",
          description: "+10% tốc độ di chuyển giúp thoát vòng vây.",
          nextLevel: this.passives.haste + 1,
          accent: "#34D399",
        },
      ];
    }

    return selected;
  }

  public applyUpgrade(option: UpgradeOption): void {
    if (option.kind === "weapon") {
      const weaponKey = option.key as WeaponId;
      this.weapons[weaponKey] = Math.min(
        MAX_WEAPON_LEVEL,
        this.weapons[weaponKey] + 1
      );

      // Immediately prime newly unlocked cooldown weapons so player sees instant payoff
      if (weaponKey === "shockwave_nova" && this.weapons[weaponKey] === 1) {
        this.novaCooldown = 0.25;
      }
      if (weaponKey === "chain_spark" && this.weapons[weaponKey] === 1) {
        this.chainCooldown = 0.25;
      }
    } else {
      const passiveKey = option.key as PassiveId;
      this.passives[passiveKey] += 1;

      if (passiveKey === "vitality") {
        const bonus = this.passives.vitality > MAX_PASSIVE_LEVEL ? 15 : 25;
        const heal = this.passives.vitality > MAX_PASSIVE_LEVEL ? 40 : 25;
        this.player.maxHp += bonus;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      }
    }

    if (this.phase === "levelup") {
      this.phase = "playing";
    }
  }

  public getHudSnapshot(muted: boolean): GameHudSnapshot {
    let bossActive = false;
    let bossHpRatio = 0;
    let secretBossActive = false;
    let secretBossHpRatio = 0;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.kind === "hidden_boss" && e.hp > 0) {
        secretBossActive = true;
        secretBossHpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
      } else if (e.kind === "boss" && e.hp > 0) {
        bossActive = true;
        bossHpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
      }
    }

    return {
      phase: this.phase,
      difficulty: this.difficulty,
      hp: Math.ceil(this.player.hp),
      maxHp: Math.ceil(this.player.maxHp),
      xp: Math.floor(this.player.xp),
      xpToNext: this.player.xpToNext,
      level: this.player.level,
      elapsedSeconds: this.elapsedSeconds,
      score: Math.floor(this.score),
      kills: this.kills,
      goldEarned: Math.floor(this.goldEarned),
      weapons: { ...this.weapons },
      muted,
      bossActive,
      bossHpRatio,
      enemyHpBonusPct: Math.round((this.getLevelEnemyHpMultiplier() - 1) * 100),
      enemyDmgBonusPct: Math.round((this.getLevelEnemyDmgMultiplier() - 1) * 100),
      inSecretArena: this.inSecretArena,
      secretBossActive,
      secretBossHpRatio,
      portalActive: Boolean(this.hiddenPortal),
      portalTimeLeft: this.hiddenPortal ? Math.ceil(this.hiddenPortal.life) : 0,
      nextPortalInSeconds: Math.max(
        0,
        Math.ceil(this.nextPortalTime - this.elapsedSeconds)
      ),
      secretRelicCount: this.secretRelicCount,
      bannerMessage: this.bannerMessage,
      bannerTone: this.bannerTone,
      equippedSkin: this.loadout.skin,
      equippedModule: this.loadout.module,
      xpBoostActive: this.loadout.xpMultiplier > 1,
    };
  }

  public getRunSummary(): GameRunSummary {
    return {
      score: Math.floor(this.score),
      survival_seconds: Math.floor(this.elapsedSeconds),
      kills: this.kills,
      level_reached: this.player.level,
      gold_earned: Math.floor(this.goldEarned),
    };
  }
}
