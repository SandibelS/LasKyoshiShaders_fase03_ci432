import { mat4, vec3 } from 'gl-matrix';
import { createFixedFunction, LIGHTING, TEXTURE_2D } from './vendor/ff/ff';
import { CAMERA_EYE, CAMERA_TARGET, CANVAS_HEIGHT, CANVAS_WIDTH } from './constants';
import { drawPart } from './mesh';
import { createCylinder } from './primitives';
import { drawTank } from './tank';
import { targets } from './targets';
import { ball } from './projectile';
import { TRAJECTORY_COLOR } from './trajectory';
import { applyViewMatrix, computeCamera, getCameraMode } from './cameras';
import { OBSTACLES } from './obstacles';
import { drawCrosshair } from './crosshair';
import { drawTexturedPart, type SceneAssets } from './sceneMeshes';
import { aimState, gameState, trajectoryPreview } from './gameState';
import { CEREMONIAL_PILLAR_POSITIONS, type GameParticleSystems } from './particles/effects';

type FF = ReturnType<typeof createFixedFunction>;

const identity = mat4.create();
const partMatrix = mat4.create();
const camEye = vec3.create();
const camTarget = vec3.create();
const viewMatrix = mat4.create();
const skyView = mat4.create();
const perspProj = mat4.create();
const appaSkyModel = mat4.fromTranslation(mat4.create(), [0, 25, -52]);

let brazierBaseMesh: ReturnType<typeof createCylinder> | null = null;
let brazierRimMesh: ReturnType<typeof createCylinder> | null = null;
let brazierEmbersMesh: ReturnType<typeof createCylinder> | null = null;

function drawAppaInSky(gl: WebGL2RenderingContext, ff: FF, assets: SceneAssets): void {
    const blendWasEnabled = gl.isEnabled(gl.BLEND);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    drawTexturedPart(gl, ff, assets.meshes.appa, appaSkyModel, assets.textures.appa);
    if (!blendWasEnabled) gl.disable(gl.BLEND);
}

function drawCeremonialBraziers(gl: WebGL2RenderingContext, ff: FF): void {
    if (!brazierBaseMesh || !brazierRimMesh || !brazierEmbersMesh) {
        brazierBaseMesh = createCylinder(gl, 0.65, 0.35, 16);
        brazierRimMesh = createCylinder(gl, 0.85, 0.22, 16);
        brazierEmbersMesh = createCylinder(gl, 0.68, 0.06, 16);
    }

    ff.enable(LIGHTING);
    for (const [px, py, pz] of CEREMONIAL_PILLAR_POSITIONS) {
        // Base del envase apoyada sobre la columna/murito (py - 0.55 es el tope del soporte)
        mat4.fromTranslation(partMatrix, [px, py - 0.375, pz]);
        drawPart(gl, ff, brazierBaseMesh, partMatrix, [0.16, 0.12, 0.11, 1]);

        // Aro/cuenco superior ancho y visible
        mat4.fromTranslation(partMatrix, [px, py - 0.13, pz]);
        drawPart(gl, ff, brazierRimMesh, partMatrix, [0.36, 0.18, 0.1, 1]);

        // Cama de brasas encendidas justo debajo del origen del fuego (py)
        ff.disable(LIGHTING);
        mat4.fromTranslation(partMatrix, [px, py - 0.01, pz]);
        drawPart(gl, ff, brazierEmbersMesh, partMatrix, [1.0, 0.32, 0.04, 1]);
        ff.enable(LIGHTING);
    }

    ff.setColor([1, 1, 1, 1]);
}

export function setupScene(ff: FF): void {
    ff.enable(LIGHTING);
    ff.setGlobalAmbient([0.2, 0.2, 0.2, 1]);
    ff.setLight(0, { position: [1, 1, 0.5, 0], diffuse: [1, 0.95, 0.85, 1] });
    ff.enableLight(0);

    const view = mat4.lookAt(mat4.create(), CAMERA_EYE, CAMERA_TARGET, [0, 1, 0]);
    ff.setViewMatrix(view);

    const projection = mat4.perspective(
        mat4.create(),
        Math.PI / 4,
        CANVAS_WIDTH / CANVAS_HEIGHT,
        0.1,
        100
    );
    ff.setProjectionMatrix(projection);
}

export function updateCameraAndHud(
    ff: FF,
    assets: SceneAssets,
    aspect: number
): void {
    const safeAspect = aspect > 0 ? aspect : 1;
    mat4.perspective(perspProj, Math.PI / 4, safeAspect, 0.1, 100);
    ff.setProjectionMatrix(perspProj);

    const cam = computeCamera(
        gameState.cameraIndex,
        gameState.pose,
        gameState.fall.yOffset,
        aimState.start,
        aimState.direction,
        camEye,
        camTarget
    );

    applyViewMatrix(viewMatrix, cam.eye, cam.target);
    ff.setViewMatrix(viewMatrix);

    assets.hud.update(
        {
            cameraMode: getCameraMode(gameState.cameraIndex),
            score: gameState.score,
            power: gameState.power,
        },
        safeAspect
    );
}

export function renderScene(
    gl: WebGL2RenderingContext,
    ff: FF,
    assets: SceneAssets,
    aspect: number,
    particles?: GameParticleSystems
): void {
    const safeAspect = aspect > 0 ? aspect : 1;
    const { meshes, textures, trajectory, crosshair, hud } = assets;

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Cielo esférico sin escritura de profundidad ni traslación de cámara.
    const cullWasEnabled = gl.isEnabled(gl.CULL_FACE);
    const previousDepthMask = gl.getParameter(gl.DEPTH_WRITEMASK);

    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    ff.disable(LIGHTING);

    const skyRadius = 60;
    mat4.copy(skyView, viewMatrix);
    skyView[12] = 0;
    skyView[13] = 0;
    skyView[14] = 0;
    ff.setViewMatrix(skyView);

    mat4.identity(partMatrix);
    mat4.scale(partMatrix, partMatrix, [skyRadius, skyRadius, skyRadius]);
    drawTexturedPart(gl, ff, meshes.sky, partMatrix, textures.sky);
    ff.setColor([1, 1, 1, 1]);
    drawAppaInSky(gl, ff, assets);

    ff.setViewMatrix(viewMatrix);
    ff.enable(LIGHTING);
    gl.depthMask(previousDepthMask);
    if (cullWasEnabled) {
        gl.enable(gl.CULL_FACE);
    }

    // Suelo y tanque.
    drawTexturedPart(gl, ff, meshes.ground, identity, textures.ground);
    drawTank(gl, ff);

    // Obstáculos activos.
    for (const obstacle of OBSTACLES) {
        if (obstacle.alive === false) continue;

        const width = obstacle.halfExtents[0] * 2;
        const height = obstacle.halfExtents[1] * 2;
        const depth = obstacle.halfExtents[2] * 2;

        mat4.fromTranslation(partMatrix, obstacle.center);
        mat4.scale(partMatrix, partMatrix, [width, height, depth]);
        drawTexturedPart(gl, ff, meshes.obstacle, partMatrix, textures.box);
    }

    // Envases/pebeteros debajo del fuego ceremonial.
    drawCeremonialBraziers(gl, ff);

    // Objetivos activos.
    for (const target of targets) {
        if (!target.alive) continue;
        mat4.fromTranslation(partMatrix, target.position);
        drawTexturedPart(gl, ff, meshes.target, partMatrix, textures.sphere);
    }

    // Proyectil.
    mat4.fromTranslation(partMatrix, ball.position);
    drawTexturedPart(gl, ff, meshes.ball, partMatrix, textures.projectile);

    // Trayectoria y marcador de impacto previsto.
    trajectory.update(gl, trajectoryPreview.points, trajectoryPreview.count);
    trajectory.draw(gl, ff, TRAJECTORY_COLOR);
    ff.setColor([1, 1, 1, 1]);

    if (trajectoryPreview.hasHit) {
        mat4.fromTranslation(partMatrix, trajectoryPreview.hitPoint);
        ff.disable(LIGHTING);
        ff.setColor([1, 1, 1, 1]);
        drawPart(gl, ff, meshes.hitMarker, partMatrix, [1, 0.92, 0.25, 1]);
        ff.enable(LIGHTING);
    }

    const cam = computeCamera(
        gameState.cameraIndex,
        gameState.pose,
        gameState.fall.yOffset,
        aimState.start,
        aimState.direction,
        camEye,
        camTarget
    );

    if (particles) {
        // Las partículas ya están en coordenadas del mundo.
        ff.setModelMatrix(identity);
        particles.windSand.render(ff, viewMatrix, camEye);
        particles.trail.render(ff, viewMatrix, camEye);
        particles.muzzleSparks.render(ff, viewMatrix, camEye);
        particles.muzzle.render(ff, viewMatrix, camEye);
        particles.ash.render(ff, viewMatrix, camEye);
        particles.splash.render(ff, viewMatrix, camEye);
        particles.dust.render(ff, viewMatrix, camEye);
        for (const smoke of particles.exhaustSmoke) {
            smoke.render(ff, viewMatrix, camEye);
        }
        ff.disable(TEXTURE_2D);
        ff.setColor([1, 1, 1, 1]);
    }

    if (cam.showCrosshair) {
        drawCrosshair(gl, ff, crosshair, safeAspect, [1, 1, 1, 1]);
    }

    hud.render(ff, safeAspect);
}