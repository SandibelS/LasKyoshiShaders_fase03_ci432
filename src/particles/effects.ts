import type { ReadonlyVec3 } from 'gl-matrix';
import { ParticleSystem, type ParticleEffectConfig } from './ParticleSystem';

// Altura de las brasas (py) en murito cercano y en las 8 columnas altas de obstacles.ts
export const CEREMONIAL_PILLAR_POSITIONS: readonly ReadonlyVec3[] = [
  [0.0, 2.05, -5.5],     // murito_centro_cerca (tope 1.5 + 0.55 de altura del pebetero)
  [-16.5, 7.75, 23.5],   // col_esq_del_izq_alta
  [16.5, 7.95, 23.5],    // col_esq_del_der_alta
  [-16.5, 8.55, -24.5],  // col_esq_tra_izq_alta
  [16.5, 8.35, -24.5],   // col_esq_tra_der_alta
  [-12.5, 7.55, -13.5],  // col_media_izq_alta
  [12.5, 7.75, -8.0],    // col_media_der_alta
  [-4.2, 8.15, -23.0],   // col_fondo_izq_alta
  [4.2, 8.05, -23.0],    // col_fondo_der_alta
];

// 1. Ráfagas balísticas y de impulso: fogonazo/chispas al disparar
export const muzzleFlashConfig: ParticleEffectConfig = {
  name: 'muzzleFlash',
  maxParticles: 40,
  emissionRate: 0,
  burstCount: 16,
  lifetime: { min: 0.12, max: 0.25 },
  speed: { min: 3, max: 7 },
  direction: [0, 0, -1],
  spreadRad: 0.45,
  gravity: [0, -2, 0],
  drag: 4,
  startSize: { min: 0.25, max: 0.45 },
  endSize: { min: 0.05, max: 0.1 },
  startColor: [1, 0.85, 0.3, 1],
  endColor: [1, 0.35, 0.05, 0],
  blendMode: 'additive',
};

// 2. Estelas, cintas y movimiento anclado: estela del proyectil en vuelo
export const trailConfig: ParticleEffectConfig = {
  name: 'projectileTrail',
  maxParticles: 120,
  emissionRate: 45,
  lifetime: { min: 0.25, max: 0.5 },
  speed: { min: 0.2, max: 0.8 },
  direction: [0, 1, 0],
  spreadRad: 0.8,
  gravity: [0, 0.5, 0],
  drag: 1.5,
  startSize: { min: 0.16, max: 0.26 },
  endSize: { min: 0.4, max: 0.65 },
  startColor: [1, 0.65, 0.2, 0.75],
  endColor: [0.5, 0.5, 0.55, 0],
  blendMode: 'alpha',
};

// 3. Fluidos y gases flotantes: fuego ceremonial grande y continuo
export const ceremonialFireConfig: ParticleEffectConfig = {
  name: 'ceremonialFire',
  maxParticles: 340,
  emissionRate: 100,
  burstCount: 28,
  lifetime: { min: 0.55, max: 1.1 },
  speed: { min: 0.8, max: 2.2 },
  direction: [0, 1, 0],
  spreadRad: 0.5,
  gravity: [0, 1.8, 0],
  drag: 1.0,
  startSize: { min: 0.55, max: 0.95 },
  endSize: { min: 0.15, max: 0.32 },
  startColor: [1, 0.85, 0.28, 0.95],
  endColor: [0.95, 0.25, 0.05, 0],
  blendMode: 'additive',
};

// 4a. Fragmentos de piedra al romperse un objetivo o impactar
export const stoneDebrisConfig: ParticleEffectConfig = {
  name: 'stoneDebris',
  maxParticles: 90,
  emissionRate: 0,
  burstCount: 20,
  lifetime: { min: 0.35, max: 0.7 },
  speed: { min: 2.5, max: 7.5 },
  direction: [0, 1, 0],
  spreadRad: 1.35,
  gravity: [0, -14, 0],
  drag: 0.9,
  startSize: { min: 0.14, max: 0.3 },
  endSize: { min: 0.06, max: 0.14 },
  startColor: [0.52, 0.48, 0.44, 1],
  endColor: [0.35, 0.32, 0.29, 0],
  blendMode: 'alpha',
};

// 4b. Polvo de impacto que acompaña a los fragmentos
export const impactDustConfig: ParticleEffectConfig = {
  name: 'impactDust',
  maxParticles: 70,
  emissionRate: 0,
  burstCount: 14,
  lifetime: { min: 0.45, max: 0.9 },
  speed: { min: 0.6, max: 2.2 },
  direction: [0, 1, 0],
  spreadRad: 1.5,
  gravity: [0, 0.4, 0],
  drag: 2.4,
  startSize: { min: 0.18, max: 0.32 },
  endSize: { min: 0.45, max: 0.75 },
  startColor: [0.72, 0.7, 0.68, 0.55],
  endColor: [0.6, 0.58, 0.56, 0],
  blendMode: 'alpha',
};

export interface GameParticleSystems {
  muzzle: ParticleSystem;
  trail: ParticleSystem;
  ash: ParticleSystem;
  splash: ParticleSystem;
  dust: ParticleSystem;
}

let pillarIndex = 0;

export function createGameParticles(gl: WebGL2RenderingContext): GameParticleSystems {
  const systems: GameParticleSystems = {
    muzzle: new ParticleSystem(gl, muzzleFlashConfig),
    trail: new ParticleSystem(gl, trailConfig),
    ash: new ParticleSystem(gl, ceremonialFireConfig),
    splash: new ParticleSystem(gl, stoneDebrisConfig),
    dust: new ParticleSystem(gl, impactDustConfig),
  };

  if (CEREMONIAL_PILLAR_POSITIONS.length > 0) {
    systems.ash.setOrigin(CEREMONIAL_PILLAR_POSITIONS[0]);
    systems.ash.start();
  }

  return systems;
}

export function updateGameParticles(systems: GameParticleSystems, dt: number): void {
  systems.muzzle.update(dt);
  systems.trail.update(dt);
  systems.splash.update(dt);
  systems.dust.update(dt);

  if (CEREMONIAL_PILLAR_POSITIONS.length > 0 && systems.ash.emitting) {
    const step = Math.min(Math.max(dt, 0), 0.1);
    const steps = Math.max(
      1,
      Math.ceil((ceremonialFireConfig.emissionRate * step) / CEREMONIAL_PILLAR_POSITIONS.length)
    );
    for (let i = 0; i < steps; i++) {
      systems.ash.setOrigin(CEREMONIAL_PILLAR_POSITIONS[pillarIndex]);
      pillarIndex = (pillarIndex + 1) % CEREMONIAL_PILLAR_POSITIONS.length;
    }
  }

  systems.ash.update(dt);
}

export function clearGameParticles(systems: GameParticleSystems): void {
  systems.muzzle.clear();
  systems.trail.clear();
  systems.ash.clear();
  systems.splash.clear();
  systems.dust.clear();
}

export function disposeGameParticles(systems: GameParticleSystems): void {
  systems.muzzle.dispose();
  systems.trail.dispose();
  systems.ash.dispose();
  systems.splash.dispose();
  systems.dust.dispose();
}

export function burstCeremonialPillars(
  system: ParticleSystem,
  count = ceremonialFireConfig.burstCount ?? 28
): void {
  for (const pos of CEREMONIAL_PILLAR_POSITIONS) {
    system.burst(count, pos);
  }
}

export function spawnStoneDestructionAt(
  debrisSystem: ParticleSystem,
  dustSystem: ParticleSystem,
  pos: ReadonlyVec3
): void {
  debrisSystem.burst(stoneDebrisConfig.burstCount, pos);
  dustSystem.burst(impactDustConfig.burstCount, pos);
}

export function triggerSplashAt(systems: GameParticleSystems, pos: ReadonlyVec3): void {
  spawnStoneDestructionAt(systems.splash, systems.dust, pos);
}