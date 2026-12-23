// ============================================================================
// Game Controller (MVC Controller Layer — Owns Model, Sound, Input, RAF Loop)
// ============================================================================

import { GameEngineModel, type MoveInput } from "@/models/gameEngineModel";
import { SoundEngine } from "@/models/soundEngine";
import {
  DEFAULT_PLAYER_LOADOUT,
  type DifficultyId,
  type GameHudSnapshot,
  type GameRunSummary,
  type MetaBonuses,
  type PlayerLoadout,
  type UpgradeOption,
} from "@/models/types";

export interface GameControllerCallbacks {
  onRender: (model: GameEngineModel) => void;
  onHudChange: (snapshot: GameHudSnapshot) => void;
  onLevelUp: (options: UpgradeOption[]) => void;
  onGameOver: (summary: GameRunSummary) => void;
}

const HUD_THROTTLE_MS = 83; // ~12 FPS HUD updates

export class GameController {
  private readonly model: GameEngineModel;
  private readonly sound: SoundEngine;
  private readonly callbacks: GameControllerCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private lastHudEmit = 0;
  private destroyed = false;

  private viewportWidth = 1280;
  private viewportHeight = 720;

  private readonly pressedKeys = new Set<string>();
  private virtualInput: MoveInput = { dx: 0, dy: 0 };
  private pendingUpgrades: UpgradeOption[] = [];

  constructor(callbacks: GameControllerCallbacks) {
    this.callbacks = callbacks;
    this.model = new GameEngineModel();
    this.sound = new SoundEngine();

    if (typeof window !== "undefined") {
      this.viewportWidth = window.innerWidth;
      this.viewportHeight = window.innerHeight;
      window.addEventListener("keydown", this.handleKeyDown);
      window.addEventListener("keyup", this.handleKeyUp);
      window.addEventListener("blur", this.handleWindowBlur);
    }
  }

  public getHudSnapshot(): GameHudSnapshot {
    return this.model.getHudSnapshot(this.sound.isMuted);
  }

  public setViewport(width: number, height: number): void {
    if (width > 0 && height > 0) {
      this.viewportWidth = width;
      this.viewportHeight = height;
      this.callbacks.onRender(this.model);
    }
  }

  public setVirtualInput(dx: number, dy: number): void {
    this.virtualInput = { dx, dy };
  }

  public renderNow(): void {
    this.callbacks.onRender(this.model);
  }

  public start(
    bonuses: MetaBonuses,
    difficulty: DifficultyId = "normal",
    loadout: PlayerLoadout = DEFAULT_PLAYER_LOADOUT
  ): void {
    if (this.destroyed) return;
    this.sound.unlock();
    this.pressedKeys.clear();
    this.virtualInput = { dx: 0, dy: 0 };
    this.pendingUpgrades = [];

    this.model.reset(bonuses, "playing", difficulty, loadout);
    this.lastTimestamp = performance.now();
    this.emitHud(true);
    this.callbacks.onRender(this.model);
    this.ensureLoopRunning();
  }

  public pause(): void {
    if (this.model.phase !== "playing") return;
    this.model.phase = "paused";
    this.pressedKeys.clear();
    this.virtualInput = { dx: 0, dy: 0 };
    this.emitHud(true);
    this.callbacks.onRender(this.model);
  }

  public resume(): void {
    if (this.model.phase !== "paused") return;
    this.sound.unlock();
    this.model.phase = "playing";
    this.lastTimestamp = performance.now();
    this.emitHud(true);
    this.ensureLoopRunning();
  }

  public togglePause(): void {
    if (this.model.phase === "playing") {
      this.pause();
    } else if (this.model.phase === "paused") {
      this.resume();
    }
  }

  public selectUpgrade(option: UpgradeOption): void {
    if (this.model.phase !== "levelup") return;
    this.sound.unlock();
    this.pendingUpgrades = [];
    this.model.applyUpgrade(option);
    this.lastTimestamp = performance.now();
    this.emitHud(true);
    this.callbacks.onRender(this.model);
    this.ensureLoopRunning();
  }

  public toggleMute(): boolean {
    const muted = this.sound.toggleMute();
    this.emitHud(true);
    return muted;
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", this.handleKeyDown);
      window.removeEventListener("keyup", this.handleKeyUp);
      window.removeEventListener("blur", this.handleWindowBlur);
    }
    this.pressedKeys.clear();
    this.pendingUpgrades = [];
    this.sound.dispose();
  }

  private ensureLoopRunning(): void {
    if (this.destroyed || this.rafId !== null || typeof window === "undefined") {
      return;
    }
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    if (this.destroyed) {
      this.rafId = null;
      return;
    }

    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (this.model.phase === "playing") {
      const prevLevel = this.model.player.level;
      const input = this.computeMoveInput();
      const events = this.model.update(
        dt,
        input,
        this.viewportWidth,
        this.viewportHeight
      );

      // Dispatch procedural SFX
      if (events.shot) this.sound.playShoot();
      if (events.hit) this.sound.playHit();
      if (events.xpPickup) this.sound.playPickupXp();
      if (events.goldPickup) this.sound.playPickupGold();
      if (events.nova) this.sound.playNova();
      if (events.bossSpawn) this.sound.playBossSpawn();
      if (events.hurt) this.sound.playHurt();

      if (events.gameOver) {
        this.sound.playGameOver();
        this.pressedKeys.clear();
        this.virtualInput = { dx: 0, dy: 0 };
        this.emitHud(true);
        this.callbacks.onRender(this.model);
        this.callbacks.onGameOver(this.model.getRunSummary());
        this.rafId = null;
        return;
      }

      if (events.levelUp) {
        this.sound.playLevelUp();
        this.pressedKeys.clear();
        this.virtualInput = { dx: 0, dy: 0 };
        const options = this.model.generateUpgradeOptions();
        this.pendingUpgrades = options;
        this.emitHud(true);
        this.callbacks.onRender(this.model);
        this.callbacks.onLevelUp(options);
      } else {
        const forceHud = this.model.player.level !== prevLevel;
        this.emitHud(forceHud);
      }
    }

    this.callbacks.onRender(this.model);

    if (this.model.phase === "playing") {
      this.rafId = window.requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
    }
  };

  private computeMoveInput(): MoveInput {
    let dx = 0;
    let dy = 0;

    if (this.pressedKeys.has("KeyW") || this.pressedKeys.has("ArrowUp")) {
      dy -= 1;
    }
    if (this.pressedKeys.has("KeyS") || this.pressedKeys.has("ArrowDown")) {
      dy += 1;
    }
    if (this.pressedKeys.has("KeyA") || this.pressedKeys.has("ArrowLeft")) {
      dx -= 1;
    }
    if (this.pressedKeys.has("KeyD") || this.pressedKeys.has("ArrowRight")) {
      dx += 1;
    }

    if (dx === 0 && dy === 0) {
      return this.virtualInput;
    }
    return { dx, dy };
  }

  private emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < HUD_THROTTLE_MS) {
      return;
    }
    this.lastHudEmit = now;
    this.callbacks.onHudChange(this.model.getHudSnapshot(this.sound.isMuted));
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }

    const code = event.code;

    // Prevent page scroll while playing
    if (
      this.model.phase === "playing" &&
      (code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space")
    ) {
      event.preventDefault();
    }

    // Mute shortcut works in any phase
    if (code === "KeyM" && !event.repeat) {
      this.toggleMute();
      return;
    }

    // Pause / Resume toggle
    if ((code === "Escape" || code === "KeyP") && !event.repeat) {
      if (this.model.phase === "playing" || this.model.phase === "paused") {
        event.preventDefault();
        this.togglePause();
        return;
      }
    }

    // Level-up quick selection via 1 / 2 / 3
    if (this.model.phase === "levelup" && !event.repeat) {
      let pickIndex = -1;
      if (code === "Digit1" || code === "Numpad1") pickIndex = 0;
      else if (code === "Digit2" || code === "Numpad2") pickIndex = 1;
      else if (code === "Digit3" || code === "Numpad3") pickIndex = 2;

      if (pickIndex >= 0 && pickIndex < this.pendingUpgrades.length) {
        event.preventDefault();
        this.selectUpgrade(this.pendingUpgrades[pickIndex]);
        return;
      }
    }

    this.pressedKeys.add(code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private readonly handleWindowBlur = (): void => {
    this.pressedKeys.clear();
    this.virtualInput = { dx: 0, dy: 0 };
  };
}
