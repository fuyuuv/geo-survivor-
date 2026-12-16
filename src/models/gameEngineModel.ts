// ============================================================================
// Game Engine Model (Pure TypeScript Simulation — Zero React Imports)
// ============================================================================

import type {
  EnemyKind,
  GameHudSnapshot,
  GamePhase,
  GameRunSummary,
  MetaBonuses,
  PassiveId,
  UpgradeOption,
  WeaponId,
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
  public metaBonuses: MetaBonuses = { ...DEFAULT_META_BONUSES };

  public player: PlayerState;
  public weapons: Record<WeaponId, number>;
  public passives: Record<PassiveId, number>;

  public enemies: EnemyEntity[] = [];
  public projectiles: ProjectileEntity[] = [];
  public pickups: PickupEntity[] = [];
  public particles: ParticleEntity[] = [];
  public floatingTexts: FloatingTextEntity[] = [];
  public shockwaves: ShockwaveEntity[] = [];
  public lightningArcs: LightningArcEntity[] = [];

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

  private pulseCooldown = 0.25;
  private novaCooldown = 1.5;
  private chainCooldown = 1.0;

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
    initialPhase: GamePhase = "playing"
  ): void {
    this.metaBonuses = { ...bonuses };
    this.phase = initialPhase;
    this.player = this.createInitialPlayer(this.metaBonuses);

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

    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.lightningArcs = [];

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
    this.novaCooldown = 1.2;
    this.chainCooldown = 0.9;
  }

  public getDamageMultiplier(): number {
    return this.metaBonuses.damageMultiplier * (1 + this.passives.might * 0.18);
  }

  public getMoveSpeed(): number {
    return (
      BASE_MOVE_SPEED *
      this.metaBonuses.speedMultiplier *
      (1 + this.passives.haste * 0.1)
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
    return Math.max(0.45, 1 - this.passives.cooldown * 0.1);
  }

  public getOrbitBlades(): OrbitBladePose[] {
    const level = this.weapons.orbit_blades;
    if (level <= 0) return [];

    const count = level + 1; // 2..6
    const orbitRadius = 66 + level * 8; // 74..106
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

    this.elapsedSeconds += dt;
    this.scoreAccumulator += dt * 4;
    if (this.scoreAccumulator >= 1) {
      const add = Math.floor(this.scoreAccumulator);
      this.score += add;
      this.scoreAccumulator -= add;
    }

    // 1. Update player movement & timers
    this.updatePlayer(dt, input);

    // 2. Spawning waves & bosses
    this.updateSpawning(dt, viewWidth, viewHeight, events);

    // 3. Auto-weapons
    this.updateWeapons(dt, events);

    // 4. Projectiles & Shockwaves
    this.updateProjectiles(dt, events);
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

    // 8. Check death
    if (this.player.hp <= 0) {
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
        `LEVEL ${this.player.level}!`,
        "#34D399",
        16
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

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }
    if (this.player.hurtFlash > 0) {
      this.player.hurtFlash = Math.max(0, this.player.hurtFlash - dt);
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

    // Smoothly ramp spawn cadence with survival time
    const progress = this.elapsedSeconds;
    const spawnInterval = Math.max(0.24, 1.05 - progress * 0.0042);
    this.spawnTimer = spawnInterval;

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
    const hpScale = 1 + this.elapsedSeconds / 55;
    const speedScale = 1 + Math.min(0.45, this.elapsedSeconds / 240);

    let radius = 12;
    let maxHp = 24 * hpScale;
    let speed = 115 * speedScale;
    let contactDamage = 9;
    let scoreValue = 15;
    let xpValue = 12;

    if (kind === "brute") {
      radius = 19;
      maxHp = 88 * hpScale;
      speed = 74 * speedScale;
      contactDamage = 16;
      scoreValue = 40;
      xpValue = 28;
    } else if (kind === "dasher") {
      radius = 14;
      maxHp = 46 * hpScale;
      speed = 92 * speedScale;
      contactDamage = 14;
      scoreValue = 35;
      xpValue = 24;
    } else if (kind === "boss") {
      radius = 36;
      maxHp = 520 + (this.bossSpawnCount - 1) * 460;
      speed = 88 * Math.min(1.28, speedScale);
      contactDamage = 24;
      scoreValue = 400 + (this.bossSpawnCount - 1) * 150;
      xpValue = 140;
    }

    const roundedHp = Math.round(maxHp);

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

    // 1. Pulse Bolt
    const pulseLvl = this.weapons.pulse_bolt;
    if (pulseLvl > 0) {
      this.pulseCooldown -= dt;
      if (this.pulseCooldown <= 0) {
        const baseCd = [0.72, 0.64, 0.56, 0.5, 0.42][pulseLvl - 1] ?? 0.42;
        const count = [1, 2, 2, 3, 4][pulseLvl - 1] ?? 4;
        const pierce = [1, 1, 2, 2, 3][pulseLvl - 1] ?? 3;
        const baseDmg = [22, 26, 32, 38, 46][pulseLvl - 1] ?? 46;
        const damage = Math.round(baseDmg * dmgMult);

        const target = this.findNearestEnemy(this.player.x, this.player.y, 680);
        const baseAngle = target
          ? Math.atan2(target.y - this.player.y, target.x - this.player.x)
          : this.player.facingAngle;

        const spreadStep = 0.14;
        const startOffset = -((count - 1) * spreadStep) / 2;
        const projSpeed = 570;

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
            radius: 5.5,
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

    // 2. Orbit Blades
    const orbitLvl = this.weapons.orbit_blades;
    if (orbitLvl > 0) {
      const spinSpeed = 2.55 + orbitLvl * 0.34;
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
              "#38BDF8",
              events
            );
            break;
          }
        }
      }
    }

    // 3. Shockwave Nova
    const novaLvl = this.weapons.shockwave_nova;
    if (novaLvl > 0) {
      this.novaCooldown -= dt;
      if (this.novaCooldown <= 0) {
        const baseCd = [4.6, 4.1, 3.6, 3.1, 2.55][novaLvl - 1] ?? 2.55;
        const maxRadius = [160, 190, 220, 255, 295][novaLvl - 1] ?? 295;
        const baseDmg = [28, 38, 50, 65, 84][novaLvl - 1] ?? 84;
        const knockback = [170, 200, 230, 265, 300][novaLvl - 1] ?? 300;
        const damage = Math.round(baseDmg * dmgMult);

        this.shockwaves.push({
          id: this.nextEntityId++,
          x: this.player.x,
          y: this.player.y,
          radius: 18,
          maxRadius,
          damage,
          knockback,
          life: 0.42,
          maxLife: 0.42,
          color: "#818CF8",
          hitEnemyIds: new Set<number>(),
        });

        this.novaCooldown = baseCd * cdMult;
        this.addScreenShake(4.5);
        events.nova = true;
      }
    }

    // 4. Chain Spark
    const chainLvl = this.weapons.chain_spark;
    if (chainLvl > 0) {
      this.chainCooldown -= dt;
      if (this.chainCooldown <= 0) {
        const baseCd = [2.2, 1.92, 1.66, 1.42, 1.18][chainLvl - 1] ?? 1.18;
        const jumps = [3, 4, 5, 6, 8][chainLvl - 1] ?? 8;
        const range = [260, 285, 310, 340, 375][chainLvl - 1] ?? 375;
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

    this.lightningArcs.push({
      points,
      life: 0.22,
      maxLife: 0.22,
      color: "#67E8F9",
    });

    for (const target of chainTargets) {
      this.damageEnemy(target, damage, 0, 0, "#67E8F9", events);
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

      // Dasher periodic burst behavior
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
    const kbResist = enemy.kind === "boss" ? 0.12 : enemy.kind === "brute" ? 0.45 : 1;
    enemy.knockVx += knockVx * kbResist;
    enemy.knockVy += knockVy * kbResist;
    events.hit = true;

    this.spawnFloatingText(
      enemy.x + (Math.random() - 0.5) * 14,
      enemy.y - enemy.radius - 4,
      `${amount}`,
      "#F8FAFC",
      enemy.kind === "boss" ? 14 : 12
    );

    if (enemy.hp <= 0) {
      this.handleEnemyDeath(enemy, accentColor);
    }
  }

  private handleEnemyDeath(enemy: EnemyEntity, accentColor: string): void {
    this.kills += 1;
    this.score += enemy.scoreValue;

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
          this.player.xp += p.value;
          this.score += 2;
          events.xpPickup = true;
        } else {
          const exactGold = p.value * this.metaBonuses.goldMultiplier;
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

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.kind === "boss" && e.hp > 0) {
        bossActive = true;
        bossHpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
        break;
      }
    }

    return {
      phase: this.phase,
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
