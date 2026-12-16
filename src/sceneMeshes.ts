import sandTextureUrl from './assets/texture/ground/sand_01_color_1k.png?url';
import boxTextureUrl from './assets/texture/box/cliff_rocks_02_baseColor_1k.png?url';
import projectileTextureUrl from './assets/texture/projectile/fuego_grande.avif?url';
import sphereTextureUrl from './assets/texture/spheres/cliff_rocks_08_baseColor_1k.png?url';
import skyTextureUrl from './assets/texture/sky/skybox-day.png?url';
import fontTextureUrl from './assets/font/round_6x6.png?url';

import type { mat4 } from 'gl-matrix';
import { TEXTURE_2D, TEXTURE_UNIT, type FixedFunction } from './vendor/ff/ff';
import { loadTexture } from './textures';
import { GROUND_DEPTH, GROUND_WIDTH } from './constants';
import { createPlane, createBox, createCylinder, createCrescent, createSphere } from './primitives';
import { Mesh, drawPart } from './mesh';
import type { TankMeshes } from './tank';
import {
    BARREL_LENGTH,
    BARREL_RADIUS,
    BODY_SIZE,
    CRESCENT_RADIUS,
    CRESCENT_WIDTH,
    EMBLEM_CIRCLE_HEIGHT,
    EMBLEM_CIRCLE_RADIUS,
    EXHAUST_HEIGHT,
    EXHAUST_RADIUS,
    POWER_BAR_SIZE,
    TRACK_SIZE,
    TURRET_LENGTH,
    TURRET_RADIUS,
} from './tankConstants';
import { BALL_RADIUS, TRAJECTORY_MAX_POINTS } from './projectile';
import { TARGET_RADIUS } from './targets';
import { TrajectoryLine } from './trajectory';
import { createCrosshair, type Crosshair } from './crosshair';
import { buildGridFontAtlas } from './font';
import { Hud } from './hud';

const ROUND_6X6_ROWS = [
    'ABCDEFGHIJKLM',
    'NOPQRSTUVWXYZ',
    'abcdefghijklm',
    'nopqrstuvwxyz',
    '0123456789+-=',
    '()[]{}<>/\\:#%',
    '!?.,\'"@&$',
] as const;

export interface SceneTextures {
    ground: WebGLTexture;
    box: WebGLTexture;
    projectile: WebGLTexture;
    sphere: WebGLTexture;
    sky: WebGLTexture;
}

export interface SceneMeshes extends TankMeshes {
    ground: Mesh;
    target: Mesh;
    ball: Mesh;
    hitMarker: Mesh;
    obstacle: Mesh;
    sky: Mesh;
}

export interface SceneAssets {
    textures: SceneTextures;
    meshes: SceneMeshes;
    trajectory: TrajectoryLine;
    crosshair: Crosshair;
    hud: Hud;
}

export function drawTexturedPart(
    gl: WebGL2RenderingContext,
    ff: FixedFunction,
    mesh: Mesh,
    model: mat4,
    texture: WebGLTexture
): void {
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    ff.enable(TEXTURE_2D);
    drawPart(gl, ff, mesh, model, [1, 1, 1, 1]);

    ff.disable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
}

export async function createSceneAssets(gl: WebGL2RenderingContext): Promise<SceneAssets> {
    const fontTexture = await loadTexture(gl, fontTextureUrl);
    const fontAtlas = buildGridFontAtlas(gl, fontTexture, ROUND_6X6_ROWS);
    const hud = new Hud(gl, fontAtlas);

    const textures: SceneTextures = {
        ground: await loadTexture(gl, sandTextureUrl, true),
        box: await loadTexture(gl, boxTextureUrl),
        projectile: await loadTexture(gl, projectileTextureUrl),
        sphere: await loadTexture(gl, sphereTextureUrl),
        sky: await loadTexture(gl, skyTextureUrl),
    };

    const meshes: SceneMeshes = {
        ground: createPlane(gl, GROUND_WIDTH, GROUND_DEPTH),
        body: createBox(gl, ...BODY_SIZE),
        turret: createCylinder(gl, TURRET_RADIUS, TURRET_LENGTH),
        barrel: createCylinder(gl, BARREL_RADIUS, BARREL_LENGTH),
        track: createBox(gl, ...TRACK_SIZE),
        exhaust: createCylinder(gl, EXHAUST_RADIUS, EXHAUST_HEIGHT),
        crescent: createCrescent(gl, CRESCENT_RADIUS, CRESCENT_WIDTH),
        emblemCircle: createCylinder(gl, EMBLEM_CIRCLE_RADIUS, EMBLEM_CIRCLE_HEIGHT),
        powerBar: createBox(gl, ...POWER_BAR_SIZE),
        target: createSphere(gl, TARGET_RADIUS),
        ball: createSphere(gl, BALL_RADIUS),
        hitMarker: createBox(gl, 0.15, 0.15, 0.15),
        obstacle: createBox(gl, 1, 1, 1),
        sky: createSphere(gl, 1, 32, 16),
    };

    const trajectory = new TrajectoryLine(gl, TRAJECTORY_MAX_POINTS);
    const crosshair = createCrosshair(gl);

    return { textures, meshes, trajectory, crosshair, hud };
}