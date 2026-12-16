import { mat4, vec3 } from 'gl-matrix';
import { createFixedFunction, LIGHTING } from './vendor/ff/ff';
import { CAMERA_EYE, CAMERA_TARGET, CANVAS_HEIGHT, CANVAS_WIDTH } from './constants';
import { drawPart } from './mesh';
import { drawTank } from './tank';
import { targets } from './targets';
import { ball } from './projectile';
import { TRAJECTORY_COLOR } from './trajectory';
import { applyViewMatrix, computeCamera, getCameraMode } from './cameras';
import { OBSTACLES } from './obstacles';
import { drawCrosshair } from './crosshair';
import { drawTexturedPart, type SceneAssets } from './sceneMeshes';
import { aimState, gameState, trajectoryPreview } from './gameState';

type FF = ReturnType<typeof createFixedFunction>;

const identity = mat4.create();
const partMatrix = mat4.create();
const camEye = vec3.create();
const camTarget = vec3.create();
const viewMatrix = mat4.create();
const skyView = mat4.create();
const perspProj = mat4.create();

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
    aspect: number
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

    ff.setViewMatrix(viewMatrix);
    ff.enable(LIGHTING);
    ff.setColor([1, 1, 1, 1]);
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

    if (cam.showCrosshair) {
        drawCrosshair(gl, ff, crosshair, safeAspect, [1, 1, 1, 1]);
    }

    hud.render(ff, safeAspect);
}