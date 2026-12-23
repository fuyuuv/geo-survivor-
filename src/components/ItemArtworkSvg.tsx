"use client";

import React from "react";
import {
  resolveModuleIdFromItem,
  resolveSkinIdFromItem,
  type ItemCategory,
  type PlayerSkinId,
  type StoreItem,
  type WeaponModuleId,
} from "@/models/types";

export function SkinArtworkSvg({
  skinId,
  className = "w-24 h-24",
}: {
  skinId: PlayerSkinId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {skinId === "default" && (
        <>
          <circle
            cx="60"
            cy="60"
            r="36"
            stroke="#22D3EE"
            strokeWidth="2.5"
            fill="rgba(6, 182, 212, 0.22)"
          />
          <circle cx="60" cy="60" r="15" fill="#ECFEFF" />
        </>
      )}

      {skinId === "neon_prism" && (
        <>
          <polygon
            points="60,10 110,60 60,110 10,60"
            stroke="#22D3EE"
            strokeWidth="2.5"
            fill="rgba(6, 182, 212, 0.18)"
          />
          <rect
            x="34"
            y="34"
            width="52"
            height="52"
            rx="6"
            stroke="#6EE7B7"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <circle cx="60" cy="60" r="14" fill="#34D399" />
          <circle cx="60" cy="60" r="6" fill="#0B1120" />
        </>
      )}

      {skinId === "solar_hexagon" && (
        <>
          {/* Outer solar rays */}
          <circle
            cx="60"
            cy="60"
            r="50"
            stroke="#F59E0B"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="3 5"
          />
          {/* Amber outer hexagon */}
          <polygon
            points="60,12 102,36 102,84 60,108 18,84 18,36"
            stroke="#FBBF24"
            strokeWidth="2.8"
            fill="rgba(245, 158, 11, 0.2)"
          />
          {/* Inner counter-rotated hexagon */}
          <polygon
            points="60,26 90,43 90,77 60,94 30,77 30,43"
            stroke="#FEF08A"
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          {/* Solar core */}
          <circle cx="60" cy="60" r="15" fill="#F59E0B" />
          <circle cx="60" cy="60" r="7" fill="#FEF9C3" />
        </>
      )}

      {skinId === "void_star" && (
        <>
          {/* Outer event horizon halo */}
          <circle
            cx="60"
            cy="60"
            r="48"
            stroke="#C084FC"
            strokeOpacity="0.4"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          {/* 8-point Void Star (two overlapping squares) */}
          <polygon
            points="60,10 73,47 110,60 73,73 60,110 47,73 10,60 47,47"
            stroke="#A855F7"
            strokeWidth="2.5"
            fill="rgba(168, 85, 247, 0.22)"
          />
          <polygon
            points="32,32 60,44 88,32 76,60 88,88 60,76 32,88 44,60"
            stroke="#F0ABFC"
            strokeWidth="1.6"
          />
          {/* Abyssal black hole center */}
          <circle
            cx="60"
            cy="60"
            r="14"
            fill="#1E1B4B"
            stroke="#E879F9"
            strokeWidth="2.5"
          />
          <circle cx="60" cy="60" r="5" fill="#F5D0FE" />
        </>
      )}

      {skinId === "crimson_vortex" && (
        <>
          {/* Outer fiery ring */}
          <circle
            cx="60"
            cy="60"
            r="46"
            stroke="#FB923C"
            strokeOpacity="0.5"
            strokeWidth="2"
            strokeDasharray="10 6"
          />
          {/* Upward sharp crimson triangle */}
          <polygon
            points="60,12 104,90 16,90"
            stroke="#F43F5E"
            strokeWidth="2.8"
            fill="rgba(244, 63, 94, 0.2)"
          />
          {/* Downward fiery orange triangle */}
          <polygon
            points="60,108 100,34 20,34"
            stroke="#FB923C"
            strokeWidth="2"
            fill="rgba(251, 146, 60, 0.1)"
          />
          {/* Burning core */}
          <circle cx="60" cy="60" r="12" fill="#F43F5E" />
          <circle cx="60" cy="60" r="5" fill="#FEF2F2" />
        </>
      )}

      {skinId === "frost_crystal" && (
        <>
          {/* 6-spoke crystal axes */}
          <line
            x1="60"
            y1="10"
            x2="60"
            y2="110"
            stroke="#7DD3FC"
            strokeWidth="2"
          />
          <line
            x1="16"
            y1="35"
            x2="104"
            y2="85"
            stroke="#7DD3FC"
            strokeWidth="2"
          />
          <line
            x1="104"
            y1="35"
            x2="16"
            y2="85"
            stroke="#7DD3FC"
            strokeWidth="2"
          />
          {/* Outer crystal octagon */}
          <polygon
            points="60,14 96,36 96,84 60,106 24,84 24,36"
            stroke="#38BDF8"
            strokeWidth="2.5"
            fill="rgba(56, 189, 248, 0.16)"
          />
          {/* Inner ice diamond */}
          <polygon
            points="60,30 84,60 60,90 36,60"
            stroke="#E0F2FE"
            strokeWidth="2"
            fill="rgba(224, 242, 254, 0.18)"
          />
          <circle cx="60" cy="60" r="10" fill="#E0F2FE" />
          <circle cx="60" cy="60" r="4" fill="#0284C7" />
        </>
      )}
    </svg>
  );
}

export function ModuleArtworkSvg({
  moduleId,
  className = "w-24 h-24",
}: {
  moduleId: Exclude<WeaponModuleId, "none">;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {moduleId === "hyper_nova" && (
        <>
          <circle
            cx="60"
            cy="60"
            r="46"
            stroke="#F43F5E"
            strokeWidth="2.5"
            strokeDasharray="7 5"
          />
          <circle
            cx="60"
            cy="60"
            r="34"
            stroke="#67E8F9"
            strokeWidth="2"
          />
          <polygon
            points="60,18 94,86 26,86"
            stroke="#FB7185"
            strokeWidth="2.2"
            fill="rgba(244, 63, 94, 0.18)"
          />
          <circle cx="60" cy="62" r="10" fill="#F43F5E" />
          <circle cx="60" cy="62" r="4" fill="#FFF1F2" />
        </>
      )}

      {moduleId === "plasma_rail" && (
        <>
          {/* Targeting scope ring */}
          <circle
            cx="60"
            cy="60"
            r="44"
            stroke="#84CC16"
            strokeOpacity="0.45"
            strokeWidth="1.8"
            strokeDasharray="5 5"
          />
          {/* Parallel plasma railgun beams */}
          <line
            x1="20"
            y1="82"
            x2="88"
            y2="14"
            stroke="#A3E635"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="106"
            x2="100"
            y2="38"
            stroke="#A3E635"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Central superheated beam */}
          <line
            x1="18"
            y1="102"
            x2="102"
            y2="18"
            stroke="#ECFCCB"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Target reticle diamond */}
          <polygon
            points="60,36 84,60 60,84 36,60"
            stroke="#4ADE80"
            strokeWidth="2.2"
            fill="rgba(132, 204, 22, 0.2)"
          />
          <circle cx="60" cy="60" r="7" fill="#ECFCCB" />
        </>
      )}

      {moduleId === "phantom_orbit" && (
        <>
          {/* Orbital path */}
          <circle
            cx="60"
            cy="60"
            r="38"
            stroke="#A78BFA"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <circle
            cx="60"
            cy="60"
            r="14"
            stroke="#DDD6FE"
            strokeWidth="2"
            fill="rgba(139, 92, 246, 0.25)"
          />
          {/* 3 Phantom blades around orbit */}
          <polygon
            points="60,10 68,24 60,34 52,24"
            fill="#C084FC"
            stroke="#F5F3FF"
            strokeWidth="1.8"
          />
          <polygon
            points="102,84 86,84 80,72 96,72"
            fill="#A855F7"
            stroke="#F5F3FF"
            strokeWidth="1.8"
          />
          <polygon
            points="18,84 34,84 40,72 24,72"
            fill="#A855F7"
            stroke="#F5F3FF"
            strokeWidth="1.8"
          />
          <circle cx="60" cy="60" r="6" fill="#F5F3FF" />
        </>
      )}

      {moduleId === "storm_conduit" && (
        <>
          {/* Electric diamond conduit */}
          <polygon
            points="60,10 108,60 60,110 12,60"
            stroke="#F59E0B"
            strokeOpacity="0.65"
            strokeWidth="2.2"
            fill="rgba(245, 158, 11, 0.14)"
          />
          <circle
            cx="60"
            cy="60"
            r="34"
            stroke="#FDE047"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          {/* Jagged storm lightning bolt */}
          <polygon
            points="67,20 38,63 58,63 51,100 84,54 63,54"
            fill="#FACC15"
            stroke="#FEF9C3"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

export function getItemGlowGradient(item: Pick<StoreItem, "title" | "category">): string {
  const skinId = resolveSkinIdFromItem(item);
  if (skinId) {
    switch (skinId) {
      case "solar_hexagon":
        return "from-amber-500/25 via-yellow-500/10 to-transparent";
      case "void_star":
        return "from-purple-500/28 via-fuchsia-500/10 to-transparent";
      case "crimson_vortex":
        return "from-rose-500/28 via-orange-500/10 to-transparent";
      case "frost_crystal":
        return "from-sky-400/28 via-cyan-300/10 to-transparent";
      default:
        return "from-cyan-500/25 via-emerald-500/10 to-transparent";
    }
  }

  const modId = resolveModuleIdFromItem(item);
  if (modId && modId !== "none") {
    switch (modId) {
      case "plasma_rail":
        return "from-lime-500/25 via-emerald-500/10 to-transparent";
      case "phantom_orbit":
        return "from-violet-500/28 via-purple-500/10 to-transparent";
      case "storm_conduit":
        return "from-amber-500/28 via-yellow-400/10 to-transparent";
      default:
        return "from-rose-500/25 via-fuchsia-500/10 to-transparent";
    }
  }

  if (item.category === "Gói Vàng") {
    return "from-amber-500/22 via-amber-500/5 to-transparent";
  }
  return "from-emerald-500/22 via-emerald-500/5 to-transparent";
}

export function StoreItemArtwork({
  item,
  className = "w-24 h-24",
}: {
  item: Pick<StoreItem, "title" | "category">;
  className?: string;
}) {
  const skinId = resolveSkinIdFromItem(item);
  if (skinId) {
    return <SkinArtworkSvg skinId={skinId} className={className} />;
  }

  const modId = resolveModuleIdFromItem(item);
  if (modId && modId !== "none") {
    return <ModuleArtworkSvg moduleId={modId} className={className} />;
  }

  const cat: ItemCategory = item.category;
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {cat === "Gói Vàng" ? (
        <>
          <polygon
            points="60,12 102,36 102,84 60,108 18,84 18,36"
            stroke="#F59E0B"
            strokeWidth="2.2"
            fill="rgba(245, 158, 11, 0.16)"
          />
          <polygon
            points="60,28 88,44 88,76 60,92 32,76 32,44"
            stroke="#FEF08A"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle cx="60" cy="60" r="14" fill="#F59E0B" />
          <circle cx="60" cy="60" r="6" fill="#0B1120" />
        </>
      ) : (
        <>
          <rect
            x="22"
            y="14"
            width="76"
            height="92"
            rx="10"
            stroke="#10B981"
            strokeWidth="2.2"
            fill="rgba(16, 185, 129, 0.16)"
          />
          <polyline
            points="40,74 60,52 80,74"
            stroke="#A7F3D0"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="40,56 60,34 80,56"
            stroke="#10B981"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="44"
            y1="88"
            x2="76"
            y2="88"
            stroke="#10B981"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
