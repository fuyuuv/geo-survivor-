"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import type {
  EnemyEntity,
  GameEngineModel,
} from "@/models/gameEngineModel";

export interface GameCanvasHandle {
  render: (model: GameEngineModel) => void;
}

interface GameCanvasProps {
  onResize?: (width: number, height: number) => void;
  onPointerMoveVector?: (dx: number, dy: number) => void;
}

interface VirtualStickState {
  active: boolean;
  pointerId: number | null;
  originX: number;
  originY: number;
  currX: number;
  currY: number;
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  const isFlash = e.hitFlash > 0;

  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.kind === "hidden_boss") {
    // Giant Abyssal Sovereign — Pulsing neon violet/fuchsia Octagon
    const pulse = 1 + Math.sin(performance.now() * 0.01) * 0.09;
    const aura = ctx.createRadialGradient(
      0,
      0,
      e.radius * 0.35,
      0,
      0,
      e.radius * 2.1 * pulse
    );
    aura.addColorStop(0, "rgba(232, 121, 249, 0.42)");
    aura.addColorStop(0.55, "rgba(147, 51, 234, 0.22)");
    aura.addColorStop(1, "rgba(147, 51, 234, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 2.1 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Dash telegraph laser guide
    if (e.dashTelegraph > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(e.dashDirX * 260, e.dashDirY * 260);
      ctx.strokeStyle = "rgba(244, 114, 182, 0.7)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.rotate(e.angle);
    drawPolygon(ctx, 8, e.radius);
    ctx.fillStyle = isFlash ? "#FFFFFF" : "rgba(147, 51, 234, 0.92)";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = isFlash ? "#FFFFFF" : "#E879F9";
    ctx.stroke();

    ctx.rotate(-e.angle * 2.2);
    drawPolygon(ctx, 4, e.radius * 0.62);
    ctx.fillStyle = isFlash ? "#FAE8FF" : "rgba(232, 121, 249, 0.85)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FDF4FF";
    ctx.stroke();
    ctx.restore();
  } else if (e.kind === "boss") {
    // Pulsing outer crimson/amber aura
    const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.07;
    const aura = ctx.createRadialGradient(
      0,
      0,
      e.radius * 0.4,
      0,
      0,
      e.radius * 1.75 * pulse
    );
    aura.addColorStop(0, "rgba(245, 158, 11, 0.32)");
    aura.addColorStop(0.55, "rgba(239, 68, 68, 0.16)");
    aura.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 1.75 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Outer rotating hexagon
    ctx.save();
    ctx.rotate(e.angle);
    drawPolygon(ctx, 6, e.radius);
    ctx.fillStyle = isFlash ? "#FFFFFF" : "rgba(239, 68, 68, 0.9)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isFlash ? "#FFFFFF" : "#F59E0B";
    ctx.stroke();

    // Counter-rotating inner hexagon
    ctx.rotate(-e.angle * 2);
    drawPolygon(ctx, 6, e.radius * 0.56);
    ctx.fillStyle = isFlash ? "#FEF3C7" : "rgba(245, 158, 11, 0.85)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#FEF3C7";
    ctx.stroke();
    ctx.restore();
  } else if (e.kind === "swarmer") {
    ctx.rotate(e.angle);
    const r = e.radius;
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.9, -r * 0.88);
    ctx.lineTo(-r * 0.55, 0);
    ctx.lineTo(-r * 0.9, r * 0.88);
    ctx.closePath();

    ctx.fillStyle = isFlash ? "#FFFFFF" : "#F43F5E";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isFlash ? "#FFFFFF" : "#FDA4AF";
    ctx.stroke();
  } else if (e.kind === "brute") {
    ctx.rotate(e.angle);
    const r = e.radius * 0.95;
    ctx.beginPath();
    ctx.rect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = isFlash ? "#FFFFFF" : "#EA580C";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isFlash ? "#FFFFFF" : "#FDBA74";
    ctx.stroke();

    // Inner core square
    ctx.beginPath();
    ctx.rect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
    ctx.strokeStyle = isFlash ? "#FFF7ED" : "rgba(255, 237, 213, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (e.kind === "dasher") {
    ctx.rotate(e.angle);
    const r = e.radius;
    const isCharging = e.dashTelegraph > 0 || e.dashTimer > 0;

    if (isCharging) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(192, 132, 252, 0.24)";
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(r * 1.35, 0);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(-r * 1.15, 0);
    ctx.lineTo(0, r * 0.85);
    ctx.closePath();

    ctx.fillStyle = isFlash ? "#FFFFFF" : isCharging ? "#C084FC" : "#A855F7";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = isFlash ? "#FFFFFF" : "#E9D5FF";
    ctx.stroke();
  }

  ctx.restore();

  // Mini HP bar above damaged Brutes and Bosses
  if ((e.kind === "brute" || e.kind === "boss") && e.hp < e.maxHp) {
    const barW = e.kind === "boss" ? 68 : 34;
    const barH = e.kind === "boss" ? 5 : 4;
    const bx = e.x - barW / 2;
    const by = e.y - e.radius - (e.kind === "boss" ? 14 : 10);
    const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = e.kind === "boss" ? "#F59E0B" : "#FB923C";
    ctx.fillRect(bx, by, barW * ratio, barH);
  }
}

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  function GameCanvas({ onResize, onPointerMoveVector }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
      width: 1280,
      height: 720,
      dpr: 1,
    });
    const stickRef = useRef<VirtualStickState>({
      active: false,
      pointerId: null,
      originX: 0,
      originY: 0,
      currX: 0,
      currY: 0,
    });

    const onResizeRef = useRef(onResize);
    onResizeRef.current = onResize;

    const onPointerVectorRef = useRef(onPointerMoveVector);
    onPointerVectorRef.current = onPointerMoveVector;

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const updateSize = () => {
        const rect = container.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        sizeRef.current = { width, height, dpr };
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        onResizeRef.current?.(width, height);
      };

      updateSize();

      const observer = new ResizeObserver(() => {
        updateSize();
      });
      observer.observe(container);
      window.addEventListener("resize", updateSize);

      return () => {
        observer.disconnect();
        window.removeEventListener("resize", updateSize);
      };
    }, []);

    useImperativeHandle(ref, () => ({
      render(model: GameEngineModel): void {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const { width, height, dpr } = sizeRef.current;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // 1. Background clear (Obsidian #0B1120)
        ctx.fillStyle = "#0B1120";
        ctx.fillRect(0, 0, width, height);

        const camX = model.player.x;
        const camY = model.player.y;
        const halfW = width / 2;
        const halfH = height / 2;

        ctx.save();
        ctx.translate(
          halfW - camX + model.shakeOffsetX,
          halfH - camY + model.shakeOffsetY
        );

        // 2. Infinite scrolling coordinate grid (#1E293B)
        const gridSize = 64;
        const minX = Math.floor((camX - halfW - 64) / gridSize) * gridSize;
        const maxX = Math.ceil((camX + halfW + 64) / gridSize) * gridSize;
        const minY = Math.floor((camY - halfH - 64) / gridSize) * gridSize;
        const maxY = Math.ceil((camY + halfH + 64) / gridSize) * gridSize;

        ctx.beginPath();
        for (let gx = minX; gx <= maxX; gx += gridSize) {
          ctx.moveTo(gx, minY);
          ctx.lineTo(gx, maxY);
        }
        for (let gy = minY; gy <= maxY; gy += gridSize) {
          ctx.moveTo(minX, gy);
          ctx.lineTo(maxX, gy);
        }
        ctx.strokeStyle = "#1E293B";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Subtle major sector lines every 5 cells (320px)
        const majorSize = gridSize * 5;
        const majorMinX = Math.floor(minX / majorSize) * majorSize;
        const majorMinY = Math.floor(minY / majorSize) * majorSize;
        ctx.beginPath();
        for (let gx = majorMinX; gx <= maxX; gx += majorSize) {
          ctx.moveTo(gx, minY);
          ctx.lineTo(gx, maxY);
        }
        for (let gy = majorMinY; gy <= maxY; gy += majorSize) {
          ctx.moveTo(minX, gy);
          ctx.lineTo(maxX, gy);
        }
        ctx.strokeStyle = "rgba(51, 65, 85, 0.55)";
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // 2b. Closed Secret Arena circular sealed wall
        if (model.inSecretArena) {
          const r = model.secretArenaRadius;
          const arenaGlow = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r + 60);
          arenaGlow.addColorStop(0, "rgba(88, 28, 135, 0.08)");
          arenaGlow.addColorStop(0.82, "rgba(147, 51, 234, 0.18)");
          arenaGlow.addColorStop(1, "rgba(232, 121, 249, 0)");
          ctx.fillStyle = arenaGlow;
          ctx.beginPath();
          ctx.arc(0, 0, r + 60, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.strokeStyle = "#C084FC";
          ctx.lineWidth = 4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(232, 121, 249, 0.45)";
          ctx.lineWidth = 2;
          ctx.setLineDash([12, 10]);
          ctx.stroke();
          ctx.restore();
        }

        // 2c. 5-Minute Hidden Boss Void Portal (in main arena)
        if (model.hiddenPortal && !model.inSecretArena) {
          const pt = model.hiddenPortal;
          const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
          ctx.save();
          ctx.translate(pt.x, pt.y);

          const pGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, pt.radius * 1.9 * pulse);
          pGrad.addColorStop(0, "rgba(240, 171, 252, 0.95)");
          pGrad.addColorStop(0.45, "rgba(168, 85, 247, 0.55)");
          pGrad.addColorStop(1, "rgba(168, 85, 247, 0)");
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(0, 0, pt.radius * 1.9 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.rotate(pt.spinAngle);
          drawPolygon(ctx, 6, pt.radius * pulse);
          ctx.strokeStyle = "#E879F9";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.rotate(-pt.spinAngle * 2.1);
          drawPolygon(ctx, 6, pt.radius * 0.62);
          ctx.fillStyle = "rgba(88, 28, 135, 0.85)";
          ctx.fill();
          ctx.strokeStyle = "#F5D0FE";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();

          ctx.textAlign = "center";
          ctx.font = "700 12px var(--font-mono), ui-monospace, monospace";
          ctx.fillStyle = "#F5D0FE";
          ctx.fillText(`CỔNG BOSS ẨN (${Math.ceil(pt.life)}s)`, 0, -pt.radius - 14);
          ctx.restore();
        }

        // 3. Shockwave expanding rings (double glowing ring when Hyper Nova module is equipped)
        const isHyperNova = model.loadout.module === "hyper_nova";
        for (let i = 0; i < model.shockwaves.length; i++) {
          const sw = model.shockwaves[i];
          const alpha = Math.max(0, sw.life / sw.maxLife);

          if (isHyperNova) {
            const grad = ctx.createRadialGradient(
              sw.x,
              sw.y,
              Math.max(1, sw.radius * 0.58),
              sw.x,
              sw.y,
              sw.radius
            );
            grad.addColorStop(0, "rgba(244, 63, 94, 0)");
            grad.addColorStop(
              0.7,
              `rgba(232, 121, 249, ${(alpha * 0.28).toFixed(3)})`
            );
            grad.addColorStop(
              1,
              `rgba(244, 63, 94, ${(alpha * 0.45).toFixed(3)})`
            );

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.fill();

            // Outer glowing rose-magenta ring
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(251, 113, 133, ${(alpha * 0.98).toFixed(3)})`;
            ctx.lineWidth = 3.8 * alpha + 1.4;
            ctx.stroke();

            // Inner glowing cyan secondary ring
            const innerR = Math.max(6, sw.radius * 0.78);
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, innerR, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(103, 232, 249, ${(alpha * 0.92).toFixed(3)})`;
            ctx.lineWidth = 2.4 * alpha + 1;
            ctx.stroke();
          } else {
            const grad = ctx.createRadialGradient(
              sw.x,
              sw.y,
              Math.max(1, sw.radius * 0.65),
              sw.x,
              sw.y,
              sw.radius
            );
            grad.addColorStop(0, "rgba(129, 140, 248, 0)");
            grad.addColorStop(
              1,
              `rgba(129, 140, 248, ${(alpha * 0.35).toFixed(3)})`
            );

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(165, 180, 252, ${(alpha * 0.95).toFixed(3)})`;
            ctx.lineWidth = 3 * alpha + 1;
            ctx.stroke();
          }
        }

        // 4. Pickups (XP emerald diamonds & Gold amber circles)
        for (let i = 0; i < model.pickups.length; i++) {
          const p = model.pickups[i];
          if (
            Math.abs(p.x - camX) > halfW + 40 ||
            Math.abs(p.y - camY) > halfH + 40
          ) {
            continue;
          }

          const bob = Math.sin(p.bobPhase) * 1.6;
          ctx.save();
          ctx.translate(p.x, p.y + bob);

          if (p.kind === "xp") {
            const r = p.radius;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.25);
            ctx.lineTo(r * 0.95, 0);
            ctx.lineTo(0, r * 1.25);
            ctx.lineTo(-r * 0.95, 0);
            ctx.closePath();
            ctx.fillStyle = "#10B981";
            ctx.fill();
            ctx.strokeStyle = "#6EE7B7";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          } else {
            const r = p.radius;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = "#F59E0B";
            ctx.fill();
            ctx.strokeStyle = "#FDE68A";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Inner shine dot
            ctx.beginPath();
            ctx.arc(-r * 0.28, -r * 0.28, r * 0.28, 0, Math.PI * 2);
            ctx.fillStyle = "#FEF3C7";
            ctx.fill();
          }

          ctx.restore();
        }

        // 5. Enemies
        for (let i = 0; i < model.enemies.length; i++) {
          const e = model.enemies[i];
          if (
            Math.abs(e.x - camX) > halfW + 80 ||
            Math.abs(e.y - camY) > halfH + 80
          ) {
            continue;
          }
          drawEnemy(ctx, e);
        }

        // 6. Orbit Blades (violet phantom blades when Phantom Orbit module is equipped)
        const blades = model.getOrbitBlades();
        const isPhantomOrbit = model.loadout.module === "phantom_orbit";
        if (blades.length > 0) {
          const orbitRadius = Math.hypot(
            blades[0].x - model.player.x,
            blades[0].y - model.player.y
          );
          ctx.beginPath();
          ctx.arc(model.player.x, model.player.y, orbitRadius, 0, Math.PI * 2);
          ctx.strokeStyle = isPhantomOrbit
            ? "rgba(192, 132, 252, 0.24)"
            : "rgba(56, 189, 248, 0.14)";
          ctx.lineWidth = isPhantomOrbit ? 1.6 : 1.2;
          ctx.stroke();

          for (let i = 0; i < blades.length; i++) {
            const b = blades[i];
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);

            // Glow halo
            ctx.beginPath();
            ctx.arc(0, 0, b.radius * 1.35, 0, Math.PI * 2);
            ctx.fillStyle = isPhantomOrbit
              ? "rgba(168, 85, 247, 0.3)"
              : "rgba(56, 189, 248, 0.22)";
            ctx.fill();

            // Sharp blade diamond
            const r = b.radius;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.3);
            ctx.lineTo(r * 0.68, 0);
            ctx.lineTo(0, r * 1.3);
            ctx.lineTo(-r * 0.68, 0);
            ctx.closePath();
            ctx.fillStyle = isPhantomOrbit ? "#C084FC" : "#38BDF8";
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = isPhantomOrbit ? "#FAF5FF" : "#E0F2FE";
            ctx.stroke();
            ctx.restore();
          }
        }

        // 7. Pulse Bolt Projectiles (superheated lime plasma beams with Plasma Rail module)
        const isPlasmaRail = model.loadout.module === "plasma_rail";
        for (let i = 0; i < model.projectiles.length; i++) {
          const p = model.projectiles[i];
          const trailScale = isPlasmaRail ? 0.048 : 0.035;
          const tailX = p.x - p.vx * trailScale;
          const tailY = p.y - p.vy * trailScale;

          const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
          grad.addColorStop(
            0,
            isPlasmaRail ? "rgba(163, 230, 53, 0)" : "rgba(34, 211, 238, 0)"
          );
          grad.addColorStop(
            1,
            isPlasmaRail
              ? "rgba(163, 230, 53, 0.98)"
              : "rgba(34, 211, 238, 0.95)"
          );

          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.radius * (isPlasmaRail ? 1.65 : 1.35);
          ctx.lineCap = "round";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.78, 0, Math.PI * 2);
          ctx.fillStyle = isPlasmaRail ? "#ECFCCB" : "#ECFEFF";
          ctx.fill();
        }

        // 8. Chain Spark Jagged Lightning Arcs (golden storm arcs with Storm Conduit module)
        const isStormConduit = model.loadout.module === "storm_conduit";
        for (let i = 0; i < model.lightningArcs.length; i++) {
          const arc = model.lightningArcs[i];
          if (arc.points.length < 2) continue;
          const alpha = Math.max(0, arc.life / arc.maxLife);

          ctx.save();
          ctx.lineJoin = "round";
          ctx.lineCap = "round";

          // Outer electric glow
          ctx.beginPath();
          ctx.moveTo(arc.points[0].x, arc.points[0].y);
          for (let j = 1; j < arc.points.length; j++) {
            ctx.lineTo(arc.points[j].x, arc.points[j].y);
          }
          ctx.strokeStyle = isStormConduit
            ? `rgba(250, 204, 21, ${(alpha * 0.68).toFixed(3)})`
            : `rgba(34, 211, 238, ${(alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = isStormConduit ? 8 : 6.5;
          ctx.stroke();

          // Bright core
          ctx.strokeStyle = isStormConduit
            ? `rgba(254, 249, 195, ${alpha.toFixed(3)})`
            : `rgba(236, 254, 255, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isStormConduit ? 2.8 : 2.2;
          ctx.stroke();
          ctx.restore();
        }

        // 9. Player (supports equipped geometric skins: default, neon_prism, solar_hexagon)
        const pl = model.player;
        const activeSkin = model.loadout.skin;
        const nowSpin = performance.now() * 0.0018;

        // 9a. Geometric skin motion trail
        if (activeSkin !== "default" && model.playerTrail.length > 0) {
          for (let i = 0; i < model.playerTrail.length; i++) {
            const tr = model.playerTrail[i];
            const scale = 0.55 + tr.alpha * 0.65;
            ctx.save();
            ctx.translate(tr.x, tr.y);
            ctx.globalAlpha = Math.max(0, tr.alpha * 0.48);
            if (activeSkin === "neon_prism") {
              drawPolygon(ctx, 4, pl.radius * 1.12 * scale);
              ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
              ctx.strokeStyle = "#22D3EE";
              ctx.lineWidth = 1.6;
              ctx.fill();
              ctx.stroke();
            } else if (activeSkin === "solar_hexagon") {
              ctx.rotate(nowSpin * 0.8);
              drawPolygon(ctx, 6, pl.radius * 1.08 * scale);
              ctx.fillStyle = "rgba(245, 158, 11, 0.25)";
              ctx.strokeStyle = "#FBBF24";
              ctx.lineWidth = 1.6;
              ctx.fill();
              ctx.stroke();
            } else if (activeSkin === "void_star") {
              ctx.rotate(nowSpin * 1.2);
              drawPolygon(ctx, 4, pl.radius * 1.15 * scale);
              ctx.strokeStyle = "#E879F9";
              ctx.fillStyle = "rgba(168, 85, 247, 0.26)";
              ctx.lineWidth = 1.5;
              ctx.fill();
              ctx.stroke();
            } else if (activeSkin === "crimson_vortex") {
              ctx.rotate(-nowSpin * 1.4);
              drawPolygon(ctx, 3, pl.radius * 1.18 * scale);
              ctx.strokeStyle = "#FB7185";
              ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
              ctx.lineWidth = 1.6;
              ctx.fill();
              ctx.stroke();
            } else {
              // frost_crystal
              drawPolygon(ctx, 6, pl.radius * 1.08 * scale);
              ctx.strokeStyle = "#7DD3FC";
              ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
              ctx.lineWidth = 1.5;
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        ctx.save();
        ctx.translate(pl.x, pl.y);

        // Subtle magnet radius aura hint
        const magnetR = model.getMagnetRadius();
        ctx.beginPath();
        ctx.arc(0, 0, magnetR, 0, Math.PI * 2);
        ctx.strokeStyle =
          activeSkin === "solar_hexagon"
            ? "rgba(251, 191, 36, 0.08)"
            : activeSkin === "neon_prism"
              ? "rgba(52, 211, 153, 0.08)"
              : activeSkin === "void_star"
                ? "rgba(192, 132, 252, 0.09)"
                : activeSkin === "crimson_vortex"
                  ? "rgba(244, 63, 94, 0.09)"
                  : activeSkin === "frost_crystal"
                    ? "rgba(125, 211, 252, 0.09)"
                    : "rgba(34, 211, 238, 0.06)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 7]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Soft player glow
        const playerGlow = ctx.createRadialGradient(
          0,
          0,
          pl.radius * 0.5,
          0,
          0,
          pl.radius * 2.45
        );
        if (pl.hurtFlash > 0) {
          playerGlow.addColorStop(0, "rgba(244, 63, 94, 0.45)");
          playerGlow.addColorStop(1, "rgba(244, 63, 94, 0)");
        } else if (activeSkin === "neon_prism") {
          playerGlow.addColorStop(0, "rgba(52, 211, 153, 0.48)");
          playerGlow.addColorStop(0.55, "rgba(34, 211, 238, 0.25)");
          playerGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
        } else if (activeSkin === "solar_hexagon") {
          playerGlow.addColorStop(0, "rgba(251, 191, 36, 0.52)");
          playerGlow.addColorStop(0.55, "rgba(245, 158, 11, 0.22)");
          playerGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
        } else if (activeSkin === "void_star") {
          playerGlow.addColorStop(0, "rgba(192, 132, 252, 0.55)");
          playerGlow.addColorStop(0.55, "rgba(168, 85, 247, 0.25)");
          playerGlow.addColorStop(1, "rgba(168, 85, 247, 0)");
        } else if (activeSkin === "crimson_vortex") {
          playerGlow.addColorStop(0, "rgba(244, 63, 94, 0.55)");
          playerGlow.addColorStop(0.55, "rgba(251, 146, 60, 0.25)");
          playerGlow.addColorStop(1, "rgba(244, 63, 94, 0)");
        } else if (activeSkin === "frost_crystal") {
          playerGlow.addColorStop(0, "rgba(125, 211, 252, 0.55)");
          playerGlow.addColorStop(0.55, "rgba(56, 189, 248, 0.24)");
          playerGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
        } else {
          playerGlow.addColorStop(0, "rgba(34, 211, 238, 0.38)");
          playerGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
        }
        ctx.fillStyle = playerGlow;
        ctx.beginPath();
        ctx.arc(0, 0, pl.radius * 2.45, 0, Math.PI * 2);
        ctx.fill();

        // Main player body
        const blinkAlpha =
          pl.invulnTimer > 0 && Math.floor(pl.invulnTimer * 20) % 2 === 0
            ? 0.55
            : 1;
        ctx.globalAlpha = blinkAlpha;

        if (activeSkin === "neon_prism") {
          // Outer Neon Prism Diamond
          drawPolygon(ctx, 4, pl.radius * 1.28);
          ctx.fillStyle =
            pl.hurtFlash > 0 ? "#FB7185" : "rgba(6, 182, 212, 0.35)";
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = pl.hurtFlash > 0 ? "#FFE4E6" : "#22D3EE";
          ctx.stroke();

          // Rotating dashed inner square
          ctx.save();
          ctx.rotate(nowSpin);
          const sq = pl.radius * 1.05;
          ctx.strokeStyle = "#6EE7B7";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(-sq / 2, -sq / 2, sq, sq);
          ctx.setLineDash([]);
          ctx.restore();

          // Glowing emerald-cyan core
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.48, 0, Math.PI * 2);
          ctx.fillStyle = "#34D399";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = "#0B1120";
          ctx.fill();
        } else if (activeSkin === "solar_hexagon") {
          // Rotating Solar Hexagon body
          ctx.save();
          ctx.rotate(nowSpin * 0.75);
          drawPolygon(ctx, 6, pl.radius * 1.24);
          ctx.fillStyle =
            pl.hurtFlash > 0 ? "#FB7185" : "rgba(245, 158, 11, 0.36)";
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = pl.hurtFlash > 0 ? "#FFE4E6" : "#FBBF24";
          ctx.stroke();
          ctx.restore();

          // Counter-rotating inner dashed hexagon
          ctx.save();
          ctx.rotate(-nowSpin * 1.15);
          drawPolygon(ctx, 6, pl.radius * 0.78);
          ctx.strokeStyle = "#FEF08A";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Bright solar core
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.44, 0, Math.PI * 2);
          ctx.fillStyle = "#F59E0B";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.2, 0, Math.PI * 2);
          ctx.fillStyle = "#FEF9C3";
          ctx.fill();
        } else if (activeSkin === "void_star") {
          // 8-point Void Star (two rotating overlapping diamonds)
          ctx.save();
          ctx.rotate(nowSpin * 0.9);
          drawPolygon(ctx, 4, pl.radius * 1.32);
          ctx.fillStyle =
            pl.hurtFlash > 0 ? "#FB7185" : "rgba(168, 85, 247, 0.36)";
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = pl.hurtFlash > 0 ? "#FFE4E6" : "#A855F7";
          ctx.stroke();

          ctx.rotate(Math.PI / 4);
          drawPolygon(ctx, 4, pl.radius * 1.18);
          ctx.strokeStyle = "#F0ABFC";
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();

          // Dark abyssal event-horizon center
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = "#1E1B4B";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#E879F9";
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.18, 0, Math.PI * 2);
          ctx.fillStyle = "#F5D0FE";
          ctx.fill();
        } else if (activeSkin === "crimson_vortex") {
          // Dual counter-rotating Crimson/Orange triangles
          ctx.save();
          ctx.rotate(nowSpin * 1.35);
          drawPolygon(ctx, 3, pl.radius * 1.36);
          ctx.fillStyle =
            pl.hurtFlash > 0 ? "#FDA4AF" : "rgba(244, 63, 94, 0.36)";
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = "#F43F5E";
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.rotate(-nowSpin * 1.35 + Math.PI);
          drawPolygon(ctx, 3, pl.radius * 1.24);
          ctx.strokeStyle = "#FB923C";
          ctx.lineWidth = 1.9;
          ctx.stroke();
          ctx.restore();

          // Fiery core
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = "#F43F5E";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.18, 0, Math.PI * 2);
          ctx.fillStyle = "#FFF1F2";
          ctx.fill();
        } else if (activeSkin === "frost_crystal") {
          // 6-spoke Frost Crystal prism
          ctx.save();
          ctx.rotate(nowSpin * 0.55);
          for (let s = 0; s < 3; s++) {
            const a = (s * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(
              Math.cos(a) * -pl.radius * 1.38,
              Math.sin(a) * -pl.radius * 1.38
            );
            ctx.lineTo(
              Math.cos(a) * pl.radius * 1.38,
              Math.sin(a) * pl.radius * 1.38
            );
            ctx.strokeStyle = "#BAE6FD";
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
          drawPolygon(ctx, 6, pl.radius * 1.15);
          ctx.fillStyle =
            pl.hurtFlash > 0 ? "#FB7185" : "rgba(56, 189, 248, 0.34)";
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = "#38BDF8";
          ctx.stroke();
          ctx.restore();

          // Glacier diamond center
          drawPolygon(ctx, 4, pl.radius * 0.56);
          ctx.fillStyle = "#E0F2FE";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.2, 0, Math.PI * 2);
          ctx.fillStyle = "#0284C7";
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius, 0, Math.PI * 2);
          ctx.fillStyle = pl.hurtFlash > 0 ? "#FB7185" : "#06B6D4";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = pl.hurtFlash > 0 ? "#FFE4E6" : "#A5F3FC";
          ctx.stroke();

          // Inner bright core
          ctx.beginPath();
          ctx.arc(0, 0, pl.radius * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = "#ECFEFF";
          ctx.fill();
        }

        // Directional chevron indicator
        ctx.save();
        ctx.rotate(pl.facingAngle);
        ctx.beginPath();
        ctx.moveTo(pl.radius + 9, 0);
        ctx.lineTo(pl.radius + 2, -4.5);
        ctx.lineTo(pl.radius + 4, 0);
        ctx.lineTo(pl.radius + 2, 4.5);
        ctx.closePath();
        ctx.fillStyle =
          activeSkin === "solar_hexagon"
            ? "#FDE047"
            : activeSkin === "neon_prism"
              ? "#6EE7B7"
              : activeSkin === "void_star"
                ? "#F0ABFC"
                : activeSkin === "crimson_vortex"
                  ? "#FB7185"
                  : activeSkin === "frost_crystal"
                    ? "#BAE6FD"
                    : "#67E8F9";
        ctx.fill();
        ctx.restore();

        ctx.globalAlpha = 1;

        // Under-player HP bar
        const hpRatio = Math.max(0, Math.min(1, pl.hp / Math.max(1, pl.maxHp)));
        const hpBarW = 38;
        const hpBarH = 5;
        const hpBarX = -hpBarW / 2;
        const hpBarY = pl.radius + 10;

        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fillRect(hpBarX - 1, hpBarY - 1, hpBarW + 2, hpBarH + 2);
        ctx.fillStyle =
          hpRatio > 0.5 ? "#10B981" : hpRatio > 0.25 ? "#F59E0B" : "#F43F5E";
        ctx.fillRect(hpBarX, hpBarY, hpBarW * hpRatio, hpBarH);

        ctx.restore();

        // 5b. Hidden Boss Enemy Void Orbs
        for (let i = 0; i < model.enemyProjectiles.length; i++) {
          const ep = model.enemyProjectiles[i];
          ctx.save();
          ctx.translate(ep.x, ep.y);
          const og = ctx.createRadialGradient(0, 0, 1, 0, 0, ep.radius * 2.1);
          og.addColorStop(0, "#FDF4FF");
          og.addColorStop(0.45, ep.color);
          og.addColorStop(1, "rgba(168, 85, 247, 0)");
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(0, 0, ep.radius * 2.1, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
          ctx.fillStyle = "#FAF5FF";
          ctx.strokeStyle = "#E879F9";
          ctx.lineWidth = 2;
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // 10. Geometric death & hit particles
        for (let i = 0; i < model.particles.length; i++) {
          const pt = model.particles[i];
          ctx.save();
          ctx.globalAlpha = pt.alpha;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rotation);
          ctx.fillStyle = pt.color;

          if (pt.shape === "triangle") {
            const s = pt.size;
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.88, s * 0.75);
            ctx.lineTo(-s * 0.88, s * 0.75);
            ctx.closePath();
            ctx.fill();
          } else if (pt.shape === "square") {
            const s = pt.size;
            ctx.fillRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, pt.size * 0.68, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        // 11. Floating damage & event numbers
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < model.floatingTexts.length; i++) {
          const ft = model.floatingTexts[i];
          const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = `700 ${ft.size}px var(--font-mono), ui-monospace, SFMono-Regular, monospace`;
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(11, 17, 32, 0.9)";
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }

        ctx.restore();

        // 12. Subtle screen-space radial vignette
        const vignette = ctx.createRadialGradient(
          halfW,
          halfH,
          Math.min(width, height) * 0.36,
          halfW,
          halfH,
          Math.max(width, height) * 0.72
        );
        vignette.addColorStop(0, "rgba(11, 17, 32, 0)");
        vignette.addColorStop(1, "rgba(2, 6, 23, 0.55)");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, width, height);

        // 12b. Off-screen directional arrow pointing to Hidden Boss Portal
        if (model.hiddenPortal && !model.inSecretArena) {
          const sx = model.hiddenPortal.x - camX + halfW;
          const sy = model.hiddenPortal.y - camY + halfH;
          if (sx < 24 || sx > width - 24 || sy < 24 || sy > height - 24) {
            const angle = Math.atan2(sy - halfH, sx - halfW);
            const margin = 46;
            const ix = Math.max(margin, Math.min(width - margin, halfW + Math.cos(angle) * (halfW - margin)));
            const iy = Math.max(margin + 40, Math.min(height - margin, halfH + Math.sin(angle) * (halfH - margin)));
            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(14, 0);
            ctx.lineTo(-10, -9);
            ctx.lineTo(-6, 0);
            ctx.lineTo(-10, 9);
            ctx.closePath();
            ctx.fillStyle = "#E879F9";
            ctx.fill();
            ctx.strokeStyle = "#FAF5FF";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        }

        // 13. Subtle virtual joystick indicator when touch/pointer dragging
        const stick = stickRef.current;
        if (stick.active && model.phase === "playing") {
          const maxPull = 44;
          const dx = stick.currX - stick.originX;
          const dy = stick.currY - stick.originY;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(dist, maxPull);
          const angle = Math.atan2(dy, dx);
          const knobX = stick.originX + Math.cos(angle) * clamped;
          const knobY = stick.originY + Math.sin(angle) * clamped;

          ctx.save();
          ctx.beginPath();
          ctx.arc(stick.originX, stick.originY, maxPull, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(34, 211, 238, 0.28)";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(knobX, knobY, 16, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(34, 211, 238, 0.25)";
          ctx.fill();
          ctx.strokeStyle = "rgba(165, 243, 252, 0.55)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }
      },
    }));

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      stickRef.current = {
        active: true,
        pointerId: e.pointerId,
        originX: x,
        originY: y,
        currX: x,
        currY: y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const stick = stickRef.current;
      if (!stick.active || stick.pointerId !== e.pointerId) return;

      const rect = e.currentTarget.getBoundingClientRect();
      stick.currX = e.clientX - rect.left;
      stick.currY = e.clientY - rect.top;

      const dx = stick.currX - stick.originX;
      const dy = stick.currY - stick.originY;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        onPointerVectorRef.current?.(dx / dist, dy / dist);
      } else {
        onPointerVectorRef.current?.(0, 0);
      }
    };

    const endPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const stick = stickRef.current;
      if (!stick.active || stick.pointerId !== e.pointerId) return;
      stick.active = false;
      stick.pointerId = null;
      onPointerVectorRef.current?.(0, 0);
    };

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden bg-obsidian touch-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          className="block w-full h-full cursor-crosshair"
        />
      </div>
    );
  }
);
