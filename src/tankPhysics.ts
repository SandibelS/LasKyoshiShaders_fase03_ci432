import {
    BODY_TURN_SPEED,
    DEG,
    ELEVATION_SPEED,
    MAX_ELEVATION,
    MIN_ELEVATION,
    MOVE_SPEED,
    TURRET_TURN_SPEED,
} from './tankConstants';


// ============================== INTERFACES ==============================

export interface TankPose {
    x: number;
    z: number;
    // Cuando está en 0 el tanque mira hacia -Z.
    bodyYawDeg: number;
    // Giro horizontal del cañón sobre la torreta.
    turretYawDeg: number;
    // Elevación del cañón (MIN_ELEVATION a MAX_ELEVATION).
    elevationDeg: number;
}

export interface MoveInput {
    forward: boolean;     // W
    backward: boolean;    // S
    turnLeft: boolean;    // A
    turnRight: boolean;   // D
    turretLeft: boolean;  // ArrowLeft
    turretRight: boolean; // ArrowRight
    pitchUp: boolean;     // ArrowUp
    pitchDown: boolean;   // ArrowDown
}

export interface TankFallState {
    isFalling: boolean;
    yOffset: number;
    vy: number;
}


// ============================== FUNCIONES ==============================


/** Avanza la pose del tanque, torreta y cañón según la entrada y el delta de tiempo. */
export function stepTankPose(pose: TankPose, input: MoveInput, dt: number): void {
    // Girar base del vehículo (A / D).
    if (input.turnLeft) pose.bodyYawDeg += BODY_TURN_SPEED * dt;
    if (input.turnRight) pose.bodyYawDeg -= BODY_TURN_SPEED * dt;

    // Avanzar / retroceder en la dirección hacia donde apunta el cuerpo.
    const moveDir = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    if (moveDir !== 0) {
        const yawRad = pose.bodyYawDeg * DEG;
        const forwardX = -Math.sin(yawRad);
        const forwardZ = -Math.cos(yawRad);
        const step = MOVE_SPEED * moveDir * dt;
        pose.x += forwardX * step;
        pose.z += forwardZ * step;
    }

    // Rotar torreta (Flechas izquierda / derecha).
    if (input.turretLeft) pose.turretYawDeg += TURRET_TURN_SPEED * dt;
    if (input.turretRight) pose.turretYawDeg -= TURRET_TURN_SPEED * dt;

    // Subir / bajar cañón (Flechas arriba / abajo) entre MIN_ELEVATION y MAX_ELEVATION.
    if (input.pitchUp) pose.elevationDeg += ELEVATION_SPEED * dt;
    if (input.pitchDown) pose.elevationDeg -= ELEVATION_SPEED * dt;

    if (pose.elevationDeg < MIN_ELEVATION) pose.elevationDeg = MIN_ELEVATION;
    if (pose.elevationDeg > MAX_ELEVATION) pose.elevationDeg = MAX_ELEVATION;
}

/** Verifica si el tanque sale del suelo y gestiona su caída y reinicio. */
export function checkGroundBoundsAndFall(
    pose: TankPose,
    fall: TankFallState,
    halfWidth: number,
    halfDepth: number,
    gravity: number,
    dt: number,
    onReset: () => void,
    onFallStart?: () => void
): void {
    const outOfBounds = Math.abs(pose.x) > halfWidth || Math.abs(pose.z) > halfDepth;

    // Se dispara solo en el instante en que cruza el borde.
    if (outOfBounds && !fall.isFalling) {
        fall.isFalling = true;
        fall.vy = 0;
        onFallStart?.();
    }

    if (fall.isFalling) {
        fall.vy += gravity * dt;
        fall.yOffset += fall.vy * dt;

        if (fall.yOffset < -10) {
            fall.isFalling = false;
            fall.yOffset = 0;
            fall.vy = 0;
            onReset();
        }
    }
}