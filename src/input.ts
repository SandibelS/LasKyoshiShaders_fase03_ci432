import { CAMERA_MODES } from './cameras';
import { unlockAudio } from './audioConfig';
import type { MoveInput } from './tankPhysics';

let wDown = false;
let aDown = false;
let sDown = false;
let dDown = false;

let leftDown = false;
let rightDown = false;
let upDown = false;
let downDown = false;

let cPressed = false;
let spacePressed = false;
let rPressed = false;
let fPressed = false;
let d1Pressed = false;
let d2Pressed = false;
let d3Pressed = false;

let zPressed = false;
let xPressed = false;
let bPressed = false;
let vPressed = false;

export interface ParticleTestKeys {
    testMuzzle: boolean;
    testTrailBurst: boolean;
    testAshBurst: boolean;
    testSplash: boolean;
}

export interface FrameInputActions {
    move: MoveInput;
    powerSelect: 1 | 2 | 3 | null;
    cyclePower: boolean;
    cycleCamera: boolean;
    fire: boolean;
    reset: boolean;
    particleTest: ParticleTestKeys;
}

export function setupInput(): void {
    window.addEventListener('keydown', (e) => {
        if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.key === 'Enter')) return;

        unlockAudio();
        if (e.code === 'Space' || e.code.startsWith('Arrow')) {
            e.preventDefault();
        }

        if (e.code === 'KeyW') wDown = true;
        if (e.code === 'KeyA') aDown = true;
        if (e.code === 'KeyS') sDown = true;
        if (e.code === 'KeyD') dDown = true;

        if (e.code === 'ArrowLeft') leftDown = true;
        if (e.code === 'ArrowRight') rightDown = true;
        if (e.code === 'ArrowUp') upDown = true;
        if (e.code === 'ArrowDown') downDown = true;

        if (e.repeat) return;

        if (e.code === 'Space') spacePressed = true;
        if (e.code === 'KeyR') rPressed = true;
        if (e.code === 'KeyF') fPressed = true;
        if (e.code === 'KeyC') cPressed = true;

        if (e.code === 'Digit1' || e.code === 'Numpad1') d1Pressed = true;
        if (e.code === 'Digit2' || e.code === 'Numpad2') d2Pressed = true;
        if (e.code === 'Digit3' || e.code === 'Numpad3') d3Pressed = true;

        if (e.code === 'KeyZ') zPressed = true;
        if (e.code === 'KeyX') xPressed = true;
        if (e.code === 'KeyB') bPressed = true;
        if (e.code === 'KeyV') vPressed = true;
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'KeyW') wDown = false;
        if (e.code === 'KeyA') aDown = false;
        if (e.code === 'KeyS') sDown = false;
        if (e.code === 'KeyD') dDown = false;

        if (e.code === 'ArrowLeft') leftDown = false;
        if (e.code === 'ArrowRight') rightDown = false;
        if (e.code === 'ArrowUp') upDown = false;
        if (e.code === 'ArrowDown') downDown = false;
    });

    window.addEventListener('blur', () => {
        wDown = aDown = sDown = dDown = false;
        leftDown = rightDown = upDown = downDown = false;
    });
}

function clearPressedFlags(): void {
    spacePressed = false;
    rPressed = false;
    fPressed = false;
    cPressed = false;
    d1Pressed = false;
    d2Pressed = false;
    d3Pressed = false;
    zPressed = false;
    xPressed = false;
    bPressed = false;
    vPressed = false;
}

export function consumeFrameInput(): FrameInputActions {
    let powerSelect: 1 | 2 | 3 | null = null;
    if (d1Pressed) powerSelect = 1;
    if (d2Pressed) powerSelect = 2;
    if (d3Pressed) powerSelect = 3;

    const actions: FrameInputActions = {
        move: {
            forward: wDown,
            backward: sDown,
            turnLeft: aDown,
            turnRight: dDown,
            turretLeft: leftDown,
            turretRight: rightDown,
            pitchUp: upDown,
            pitchDown: downDown,
        },
        powerSelect,
        cyclePower: fPressed,
        cycleCamera: cPressed,
        fire: spacePressed,
        reset: rPressed,
        particleTest: {
            testMuzzle: zPressed,
            testTrailBurst: xPressed,
            testAshBurst: bPressed,
            testSplash: vPressed,
        },
    };

    clearPressedFlags();
    return actions;
}

export function nextCameraIndex(currentIndex: number): number {
    return (currentIndex + 1) % CAMERA_MODES.length;
}