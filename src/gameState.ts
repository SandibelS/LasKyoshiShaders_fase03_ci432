import { vec3 } from 'gl-matrix';
import { GROUND_DEPTH, GROUND_WIDTH } from './constants';
import type { FrameInputActions } from './input';
import { nextCameraIndex } from './input';
import { OBSTACLES } from './obstacles';
import { resolveTankObstacles } from './collisions';
import {
    ball,
    computeTrajectory,
    findTrajectoryTargetHit,
    fire,
    GRAVITY,
    launchVelocity,
    TRAJECTORY_MAX_POINTS,
    updateFlight,
} from './projectile';
import {
    barrelDirection,
    barrelTip,
    updateTankMatrices,
    updateTankPower,
} from './tank';
import {
    TANK_HALF_DEPTH,
    TANK_HALF_HEIGHT,
    TANK_HALF_WIDTH,
} from './tankConstants';
import {
    checkGroundBoundsAndFall,
    stepTankPose,
    type TankFallState,
    type TankPose,
} from './tankPhysics';
import { resetTargets, targets } from './targets';
import { playFallSound, playFireSound, playTargetHitSound } from './audioConfig';
import type { GameParticleSystems } from './particles/effects';
import {
    burstCeremonialPillars,
    burstMuzzleFlashAt,
    CEREMONIAL_PILLAR_POSITIONS,
    clearGameParticles,
    spawnStoneDestructionAt,
    triggerSplashAt,
    updateGameParticles,
} from './particles/effects';

export let particles: GameParticleSystems | null = null;

export function setGameParticles(systems: GameParticleSystems): void {
    particles = systems;
    if (particles && CEREMONIAL_PILLAR_POSITIONS.length > 0) {
        particles.ash.setOrigin(CEREMONIAL_PILLAR_POSITIONS[0]);
        particles.ash.start();
    }
}

export interface GameState {
    pose: TankPose;
    power: number;
    cameraIndex: number;
    colorIndex: number;
    score: number;
    fall: TankFallState;
}

export const gameState: GameState = {
    pose: {
        x: 0,
        z: 0,
        bodyYawDeg: 0,
        turretYawDeg: 0,
        elevationDeg: 30,
    },
    power: 1,
    cameraIndex: 0,
    colorIndex: 0,
    score: 0,
    fall: {
        isFalling: false,
        yOffset: 0,
        vy: 0,
    },
};

export const aimState = {
    direction: vec3.create(),
    start: vec3.create(),
    velocity: vec3.create(),
};

export const trajectoryPreview = {
    points: new Float32Array(TRAJECTORY_MAX_POINTS * 3),
    count: 0,
    hitPoint: vec3.create(),
    hasHit: false,
};

export function resetGameState(): void {
    gameState.pose.x = 0;
    gameState.pose.z = 0;
    gameState.pose.bodyYawDeg = 0;
    gameState.pose.turretYawDeg = 0;
    gameState.pose.elevationDeg = 30;
    gameState.power = 1;
    gameState.score = 0;
    gameState.fall.isFalling = false;
    gameState.fall.yOffset = 0;
    gameState.fall.vy = 0;
    ball.mode = 'ready';
    resetTargets();

    if (particles) {
        clearGameParticles(particles);
        particles.trail.stop();
        if (CEREMONIAL_PILLAR_POSITIONS.length > 0) {
            particles.ash.setOrigin(CEREMONIAL_PILLAR_POSITIONS[0]);
            particles.ash.start();
        }
    }
}

export function stepSimulation(dt: number, actions: FrameInputActions): void {
    if (actions.reset) {
        resetGameState();
        return;
    }

    if (actions.powerSelect !== null) {
        gameState.power = actions.powerSelect;
    }
    if (actions.cyclePower) {
        gameState.power = (gameState.power % 3) + 1;
    }
    if (actions.cycleCamera) {
        gameState.cameraIndex = nextCameraIndex(gameState.cameraIndex);
    }

    stepTankPose(gameState.pose, actions.move, dt);
    resolveTankObstacles(
        gameState.pose,
        TANK_HALF_WIDTH,
        TANK_HALF_HEIGHT,
        TANK_HALF_DEPTH,
        OBSTACLES
    );

    const wasFalling = gameState.fall.isFalling;
    checkGroundBoundsAndFall(
        gameState.pose,
        gameState.fall,
        GROUND_WIDTH / 2,
        GROUND_DEPTH / 2,
        GRAVITY,
        dt,
        resetGameState
    );

    if (!wasFalling && gameState.fall.isFalling) {
        playFallSound();
        if (particles) {
            triggerSplashAt(particles, [gameState.pose.x, gameState.fall.yOffset, gameState.pose.z]);
        }
    }

    updateTankMatrices(gameState.pose, gameState.fall.yOffset);
    updateTankPower(gameState.power);
    barrelDirection(aimState.direction);
    barrelTip(aimState.start);

    if (ball.mode === 'ready') {
        barrelTip(ball.position);
        if (actions.fire) {
            fire(aimState.direction, gameState.power);
            playFireSound();
            if (particles) {
                burstMuzzleFlashAt(particles, aimState.start, aimState.direction);
                particles.trail.setOrigin(ball.position);
                particles.trail.start();
            }
        }
    } else if (ball.mode === 'flying') {
        const wasAlive = targets.map((t) => t.alive);
        const stillFlying = updateFlight(dt);

        if (particles) {
            particles.trail.setOrigin(ball.position);
        }

        let hitCount = 0;
        for (let i = 0; i < targets.length; i++) {
            if (wasAlive[i] && !targets[i].alive) {
                hitCount++;
                if (particles) {
                    spawnStoneDestructionAt(particles.splash, particles.dust, targets[i].position);
                }
            }
        }

        if (hitCount > 0) {
            gameState.score += hitCount * 100;
            playTargetHitSound();
        }

        if (!stillFlying) {
            barrelTip(ball.position);
            if (particles) {
                particles.trail.stop();
            }
        }
    }

    if (particles) {
        if (actions.particleTest.testMuzzle) {
            burstMuzzleFlashAt(particles, aimState.start, aimState.direction);
        }
        if (actions.particleTest.testTrailBurst) {
            particles.trail.burst(12, ball.position);
        }
        if (actions.particleTest.testAshBurst) {
            burstCeremonialPillars(particles.ash);
        }
        if (actions.particleTest.testSplash) {
            spawnStoneDestructionAt(particles.splash, particles.dust, aimState.start);
        }
    }

    launchVelocity(aimState.velocity, aimState.direction, gameState.power);
    trajectoryPreview.count = computeTrajectory(
        trajectoryPreview.points,
        aimState.start,
        aimState.velocity
    );
    trajectoryPreview.hasHit = findTrajectoryTargetHit(
        trajectoryPreview.points,
        trajectoryPreview.count,
        trajectoryPreview.hitPoint
    );

    if (particles) {
        updateGameParticles(particles, dt, aimState.start, aimState.direction, gameState.pose);
    }
}