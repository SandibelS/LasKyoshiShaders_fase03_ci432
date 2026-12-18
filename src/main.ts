import './style.css';
import { createFixedFunction } from './vendor/ff/ff';
import { CANVAS_HEIGHT, CANVAS_WIDTH, CLEAR_COLOR } from './constants';
import { setupTankMeshes } from './tank';
import { consumeFrameInput, setupInput } from './input';
import { createSceneAssets } from './sceneMeshes';
import { gameState, setGameParticles, stepSimulation } from './gameState';
import { renderScene, setupScene, updateCameraAndHud } from './renderer';
import { createGameParticles } from './particles/effects';
import { audioConfig, unlockAudio } from './audioConfig';

const MAX_DT = 0.1;

function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext {
    const gl = canvas.getContext('webgl2');
    if (!gl) throw new Error('WebGL2 is not available.');
    return gl;
}

function setupState(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...CLEAR_COLOR);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
}

async function run(canvas: HTMLCanvasElement): Promise<void> {
    const gl = getContext(canvas);
    const ff = createFixedFunction(gl, { debug: true });

    setupState(gl, canvas);
    setupScene(ff);

    const assets = await createSceneAssets(gl);
    const particles = createGameParticles(gl, assets.textures);
    setGameParticles(particles);

    setupTankMeshes(assets.meshes);
    setupInput();

    let last: number | null = null;

    function frame(now: number): void {
        if (last === null) last = now;
        const dt = Math.min((now - last) / 1000, MAX_DT);
        last = now;

        const actions = consumeFrameInput();
        stepSimulation(dt, actions);

        const aspect = canvas.height > 0 ? canvas.width / canvas.height : 1;
        updateCameraAndHud(ff, assets, aspect);
        renderScene(gl, ff, assets, aspect, particles);

        requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
}

void gameState;

const musicToggle = document.querySelector<HTMLButtonElement>('#music-toggle')!;
musicToggle.addEventListener('click', (event) => {
    audioConfig.music = !audioConfig.music;
    unlockAudio();
    musicToggle.textContent = audioConfig.music ? 'Mute' : 'Unmute';
    // After a pointer click, Space should fire again without needing to refocus the game.
    if (event.detail > 0) musicToggle.blur();
});

const canvas = document.createElement('canvas');
document.getElementById('stage')!.append(canvas);
run(canvas).catch((error) => {
    console.error('Error al inicializar el juego:', error);
});