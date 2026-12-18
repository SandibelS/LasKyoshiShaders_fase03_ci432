import { vec3, type ReadonlyVec3 } from 'gl-matrix';
import { GROUND_DEPTH, GROUND_WIDTH } from '../constants';
import { exhaustOutlets } from '../tank';
import type { TankPose } from '../tankPhysics';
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
  maxParticles: 1,
  emissionRate: 0,
  burstCount: 1,
  lifetime: { min: 0.32, max: 0.32 },
  speed: { min: 0, max: 0 },
  direction: [0, 0, -1],
  spreadRad: 0,
  gravity: [0, 0, 0],
  drag: 0,
  startSize: { min: 1.65, max: 1.65 },
  endSize: { min: 0.85, max: 0.85 },
  startColor: [1, 1, 1, 1],
  endColor: [1, 0.78, 0.48, 0],
  blendMode: 'alpha',
};

const muzzleSparksConfig: ParticleEffectConfig = {
  name: 'muzzleSparks',
  maxParticles: 40,
  emissionRate: 0,
  burstCount: 12,
  lifetime: { min: 0.18, max: 0.32 },
  speed: { min: 2.5, max: 5.5 },
  direction: [0, 0, -1],
  spreadRad: 2.5,
  gravity: [0, -3.5, 0],
  drag: 3.5,
  startSize: { min: 0.14, max: 0.27 },
  endSize: { min: 0.05, max: 0.1 },
  startColor: [1, 1, 0.8, 0.9],
  endColor: [1, 0.55, 0.15, 0],
  blendMode: 'additive',
};

// 2. Estelas, cintas y movimiento anclado: estela del proyectil en vuelo
export const trailConfig: ParticleEffectConfig = {
  name: 'projectileTrail',
  maxParticles: 120,
  emissionRate: 75,
  lifetime: { min: 0.25, max: 0.45 },
  speed: { min: 0.2, max: 0.8 },
  direction: [0, 1, 0],
  spreadRad: 0.8,
  gravity: [0, 0.5, 0],
  drag: 1.5,
  startSize: { min: 0.33, max: 0.48 },
  endSize: { min: 0.44, max: 0.64 },
  startColor: [1, 1, 1, 0.92],
  endColor: [0.9, 0.57, 0.35, 0],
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
  startSize: { min: 0.75, max: 1.08 },
  endSize: { min: 0.2, max: 0.38 },
  startColor: [1, 1, 1, 0.95],
  endColor: [1, 0.74, 0.5, 0],
  blendMode: 'alpha',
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

const windSandConfig: ParticleEffectConfig = {
  name: 'windSand',
  maxParticles: 420,
  emissionRate: 92,
  lifetime: { min: 2.8, max: 4.6 },
  speed: { min: 2.8, max: 4.8 },
  direction: [1, 0, 0],
  spreadRad: 0.23,
  gravity: [0.12, 0.09, 0],
  drag: 0.12,
  startSize: { min: 0.27, max: 0.52 },
  endSize: { min: 0.13, max: 0.34 },
  startColor: [1, 0.84, 0.54, 0.66],
  endColor: [0.84, 0.62, 0.34, 0],
  blendMode: 'alpha',
};

const exhaustSmokeConfig: ParticleEffectConfig = {
  name: 'exhaustSmoke',
  maxParticles: 28,
  emissionRate: 11,
  lifetime: { min: 1.1, max: 1.65 },
  speed: { min: 0.63, max: 1.13 },
  direction: [0, 1, 0],
  spreadRad: 0.55,
  gravity: [0.45, 0.13, 0.06],
  drag: 0.4,
  startSize: { min: 0.24, max: 0.36 },
  endSize: { min: 0.68, max: 0.98 },
  startColor: [0.28, 0.27, 0.27, 0.74],
  endColor: [0.56, 0.55, 0.55, 0],
  blendMode: 'alpha',
};

export interface GameParticleSystems {
  muzzle: ParticleSystem;
  muzzleSparks: ParticleSystem;
  trail: ParticleSystem;
  ash: ParticleSystem;
  splash: ParticleSystem;
  dust: ParticleSystem;
  windSand: ParticleSystem;
  windSandSpawnAccumulator: number;
  exhaustSmoke: ParticleSystem[];
}

let pillarIndex = 0;
const MUZZLE_FLASH_OFFSET = 0.3;
const muzzleFlashPosition = vec3.create();
const windSandOrigin = vec3.create();

export function createGameParticles(
  gl: WebGL2RenderingContext,
  textures: {
    muzzleFlash: WebGLTexture;
    projectileTrail: WebGLTexture;
    ceremonialFire: WebGLTexture;
    stoneDebris: WebGLTexture;
    impactDust: WebGLTexture;
    windSand: WebGLTexture;
    exhaustSmoke: WebGLTexture;
  }
): GameParticleSystems {
  const systems: GameParticleSystems = {
    muzzle: new ParticleSystem(gl, { ...muzzleFlashConfig, texture: textures.muzzleFlash }),
    muzzleSparks: new ParticleSystem(gl, { ...muzzleSparksConfig, texture: textures.muzzleFlash }),
    trail: new ParticleSystem(gl, { ...trailConfig, texture: textures.projectileTrail }),
    ash: new ParticleSystem(gl, { ...ceremonialFireConfig, texture: textures.ceremonialFire }),
    splash: new ParticleSystem(gl, { ...stoneDebrisConfig, texture: textures.stoneDebris }),
    dust: new ParticleSystem(gl, { ...impactDustConfig, texture: textures.impactDust }),
    windSand: new ParticleSystem(gl, { ...windSandConfig, texture: textures.windSand }),
    windSandSpawnAccumulator: 0,
    exhaustSmoke: exhaustOutlets.map(() => new ParticleSystem(gl, { ...exhaustSmokeConfig, texture: textures.exhaustSmoke })),
  };

  for (const smoke of systems.exhaustSmoke) smoke.start();

  if (CEREMONIAL_PILLAR_POSITIONS.length > 0) {
    systems.ash.setOrigin(CEREMONIAL_PILLAR_POSITIONS[0]);
    systems.ash.start();
  }

  return systems;
}

function updateWindSand(systems: GameParticleSystems, dt: number, pose: TankPose): void {
  const halfWidth = GROUND_WIDTH / 2;
  const halfDepth = GROUND_DEPTH / 2;
  const x = Math.max(-halfWidth, Math.min(halfWidth, pose.x));
  const z = Math.max(-halfDepth, Math.min(halfDepth, pose.z));
  const minX = Math.max(-halfWidth, x - 18);
  const maxX = Math.min(halfWidth, x + 12);
  const minZ = Math.max(-halfDepth, z - 22);
  const maxZ = Math.min(halfDepth, z + 18);

  systems.windSandSpawnAccumulator += dt * windSandConfig.emissionRate;
  while (systems.windSandSpawnAccumulator >= 1) {
    vec3.set(windSandOrigin,
      minX + Math.random() * (maxX - minX),
      0.18 + Math.random() ** 2 * 2.1,
      minZ + Math.random() * (maxZ - minZ)
    );
    // Cada emisión nace en un punto distinto para repartir la arena por el campo.
    systems.windSand.burst(1, windSandOrigin);
    systems.windSandSpawnAccumulator -= 1;
  }
  systems.windSand.update(dt);
}

export function updateGameParticles(
  systems: GameParticleSystems,
  dt: number,
  barrelTip: ReadonlyVec3,
  barrelDirection: ReadonlyVec3,
  pose: TankPose
): void {
  systems.muzzle.update(dt);
  for (const particle of systems.muzzle.particles) {
    if (particle.active) vec3.scaleAndAdd(particle.pos, barrelTip, barrelDirection, MUZZLE_FLASH_OFFSET);
  }
  systems.muzzleSparks.update(dt);
  systems.trail.update(dt);
  systems.splash.update(dt);
  systems.dust.update(dt);
  updateWindSand(systems, dt, pose);
  for (const [index, smoke] of systems.exhaustSmoke.entries()) {
    smoke.setOrigin(exhaustOutlets[index]);
    smoke.update(dt);
  }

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
  systems.muzzleSparks.clear();
  systems.trail.clear();
  systems.ash.clear();
  systems.splash.clear();
  systems.dust.clear();
  systems.windSand.clear();
  systems.windSandSpawnAccumulator = 0;
  for (const smoke of systems.exhaustSmoke) smoke.clear();
}

export function disposeGameParticles(systems: GameParticleSystems): void {
  systems.muzzle.dispose();
  systems.muzzleSparks.dispose();
  systems.trail.dispose();
  systems.ash.dispose();
  systems.splash.dispose();
  systems.dust.dispose();
  systems.windSand.dispose();
  for (const smoke of systems.exhaustSmoke) smoke.dispose();
}

export function burstMuzzleFlashAt(
  systems: GameParticleSystems,
  barrelTip: ReadonlyVec3,
  barrelDirection: ReadonlyVec3
): void {
  // Separa el fogonazo del proyectil al salir de la boca del cañón.
  vec3.scaleAndAdd(muzzleFlashPosition, barrelTip, barrelDirection, MUZZLE_FLASH_OFFSET);
  systems.muzzle.clear();
  systems.muzzle.burst(undefined, muzzleFlashPosition);
  systems.muzzleSparks.burst(undefined, muzzleFlashPosition, barrelDirection);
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