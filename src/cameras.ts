import { mat4, vec3 } from 'gl-matrix';
import type { TankPose } from './tankPhysics';

export const CAMERA_MODES = ['THIRD_PERSON', 'TOP_DOWN', 'FIRST_PERSON'] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];

export interface CameraOutput {
    mode: CameraMode;
    eye: vec3;
    target: vec3;
    showCrosshair: boolean;
}

const DEG = Math.PI / 180;

// Vectores reutilizables para no alocar memoria en cada frame
const tempDir = vec3.create();
const tempOffset = vec3.create();

// Parámetros ajustables de cada cámara
const THIRD_PERSON_DIST = 6.5;
const THIRD_PERSON_HEIGHT = 3.2;
const THIRD_PERSON_LOOK_AHEAD = 3.0;

const TOP_DOWN_HEIGHT = 24.0;
const TOP_DOWN_Z_EPSILON = 0.01; 

const FIRST_PERSON_LOOK_AHEAD = 10.0;
const FIRST_PERSON_BACK_OFFSET = 0.6;
const FIRST_PERSON_EYE_UP = 0.35;
const FIRST_PERSON_TARGET_DROP = 1.4;

export function getCameraMode(index: number): CameraMode {
    const safeIndex = ((index % CAMERA_MODES.length) + CAMERA_MODES.length) % CAMERA_MODES.length;
    return CAMERA_MODES[safeIndex];
}


export function computeCamera(
    cameraIndex: number,
    pose: TankPose,
    yOffset: number,
    barrelTipWorld: vec3,
    barrelDirWorld: vec3,
    outEye: vec3,
    outTarget: vec3): CameraOutput {

    const mode = getCameraMode(cameraIndex);
    const tankY = yOffset + 0.6;

    if (mode === 'THIRD_PERSON') {

        const yawRad = pose.bodyYawDeg * DEG;
        const forwardX = -Math.sin(yawRad);
        const forwardZ = -Math.cos(yawRad);

        vec3.set(
            outEye,
            pose.x - forwardX * THIRD_PERSON_DIST,
            tankY + THIRD_PERSON_HEIGHT,
            pose.z - forwardZ * THIRD_PERSON_DIST
        );

        vec3.set(
            outTarget,
            pose.x + forwardX * THIRD_PERSON_LOOK_AHEAD,
            tankY + 0.5,
            pose.z + forwardZ * THIRD_PERSON_LOOK_AHEAD
        );

        return { mode, eye: outEye, target: outTarget, showCrosshair: false };
    }

    if (mode === 'TOP_DOWN') {

        // Vista cenital 
        vec3.set(outEye, pose.x, TOP_DOWN_HEIGHT, pose.z + TOP_DOWN_Z_EPSILON);
        vec3.set(outTarget, pose.x, tankY, pose.z);
        return { mode, eye: outEye, target: outTarget, showCrosshair: false };

    }

    // FIRST_PERSON
    vec3.normalize(tempDir, barrelDirWorld);

    // Ligeramente atrás y arriba de la punta del cañón para ganar perspectiva del arco
    vec3.set(
        outEye,
        barrelTipWorld[0] - tempDir[0] * FIRST_PERSON_BACK_OFFSET,
        barrelTipWorld[1] + FIRST_PERSON_EYE_UP,
        barrelTipWorld[2] - tempDir[2] * FIRST_PERSON_BACK_OFFSET
    );

    // Miramos hacia adelante a lo largo del cañón pero un poco más abajo para ver cómo cae la parábola
    vec3.scale(tempOffset, tempDir, FIRST_PERSON_LOOK_AHEAD);
    vec3.add(outTarget, outEye, tempOffset);
    outTarget[1] -= FIRST_PERSON_TARGET_DROP;

    return { mode, eye: outEye, target: outTarget, showCrosshair: true };
}

export function applyViewMatrix(outView: mat4, eye: vec3, target: vec3): mat4 {
    return mat4.lookAt(outView, eye, target, [0, 1, 0]);
}