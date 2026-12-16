export type Vector3 = readonly [number, number, number];
export type ColorRGBA = readonly [number, number, number, number];

export const DEG = Math.PI / 180;

// ============================== COLORES ==============================

/** Gris oscuro #404045 para cuerpo, torreta y cañón. */
export const TANK_COLOR: ColorRGBA = [0x40 / 255, 0x40 / 255, 0x45 / 255, 1];

/** Gris más oscuro #262629 para orugas y escapes. */
export const DETAIL_COLOR: ColorRGBA = [0x26 / 255, 0x26 / 255, 0x29 / 255, 1];

/** Rojo #BF1F14 para la media luna y la circunferencia del emblema. */
export const EMBLEM_COLOR: ColorRGBA = [0xbf / 255, 0x1f / 255, 0x14 / 255, 1];

// Colores del indicador de fuerza.
export const POWER_ON_COLOR: ColorRGBA = [0x6b / 255, 0xe0 / 255, 0x5a / 255, 1];
export const POWER_OFF_COLOR: ColorRGBA = [0x1f / 255, 0x4a / 255, 0x1c / 255, 1];

// ==================== MEDIDAS DE LAS PARTES DEL TANQUE ====================

// Cuerpo (un cubo) con ancho (x), alto (y), largo (z). El tanque mira hacia -Z.
export const BODY_SIZE: Vector3 = [1.6, 0.6, 2.2];
export const BODY_HALF_W = BODY_SIZE[0] / 2;
export const BODY_HALF_H = BODY_SIZE[1] / 2;

// Torreta (un cilindro acostado a lo largo de X).
export const TURRET_RADIUS = 0.35;
export const TURRET_LENGTH = 1.0;

// Cañón (un cilindro) que sale de la torreta hacia -Z.
export const BARREL_RADIUS = 0.1;
export const BARREL_LENGTH = 1.4;

// Orugas (cajas largas y bajas a los lados del cuerpo).
export const TRACK_SIZE: Vector3 = [0.35, 0.5, 2.4];

// Escapes (cilindros verticales en las esquinas de atrás).
export const EXHAUST_RADIUS = 0.08;
export const EXHAUST_HEIGHT = 0.5;

// Emblema (media luna y circunferencia sobre el techo, detrás de la torreta).
export const CRESCENT_RADIUS = 0.25;
export const CRESCENT_WIDTH = 0.08;
export const EMBLEM_CIRCLE_RADIUS = 0.08;
export const EMBLEM_CIRCLE_HEIGHT = 0.01;

// Elevación del cañón en grados.
export const MIN_ELEVATION = 5;
export const MAX_ELEVATION = 90;

// ============================== NIVELES DE FUERZA ==============================

export const POWER_LEVELS = 3;
export const POWER_BAR_SIZE: Vector3 = [0.5, 0.08, 0.02];
const POWER_BAR_GAP = 0.04;
const POWER_BAR_Z = BODY_SIZE[2] / 2 + POWER_BAR_SIZE[2] / 2;
const POWER_BAR_STEP = POWER_BAR_SIZE[1] + POWER_BAR_GAP;

export const POWER_BAR_OFFSETS: readonly Vector3[] = [
    [0, -POWER_BAR_STEP, POWER_BAR_Z], // abajo
    [0, 0, POWER_BAR_Z],              // medio
    [0, POWER_BAR_STEP, POWER_BAR_Z],  // arriba
];

// ============================== PIEZAS FIJAS AL CUERPO ==============================

// Las orugas se meten un poco en el cuerpo horizontalmente para evitar rendijas.
export const TRACK_X = BODY_HALF_W + TRACK_SIZE[0] / 2 - 0.025;
const TRACK_Y = TRACK_SIZE[1] / 2 - BODY_HALF_H;

// Los escapes se apoyan sobre el techo.
const EXHAUST_Y = BODY_HALF_H + EXHAUST_HEIGHT / 2;

export type BodyPartMesh = 'track' | 'exhaust';

export const BODY_PARTS: readonly { mesh: BodyPartMesh; offset: Vector3 }[] = [
    { mesh: 'track', offset: [-TRACK_X, TRACK_Y, 0] },   // oruga izquierda
    { mesh: 'track', offset: [TRACK_X, TRACK_Y, 0] },    // oruga derecha
    { mesh: 'exhaust', offset: [-0.6, EXHAUST_Y, 0.9] }, // escape trasero izquierdo
    { mesh: 'exhaust', offset: [0.6, EXHAUST_Y, 0.9] },  // escape trasero derecho
];

// El emblema va apenas por encima del techo para evitar z-fighting.
const EMBLEM_Y = BODY_HALF_H + 0.005;
const EMBLEM_Z = 0.6;
export const CRESCENT_OFFSET: Vector3 = [0, EMBLEM_Y, EMBLEM_Z];
export const EMBLEM_CIRCLE_OFFSET: Vector3 = [0, EMBLEM_Y, EMBLEM_Z + 0.06];

// ============================== DIMENSIONES DEL TANQUE ==============================

// Semidimensiones del AABB del tanque derivadas de su geometría real.
export const TANK_HALF_WIDTH = TRACK_X + TRACK_SIZE[0] / 2;
export const TANK_HALF_DEPTH = Math.max(BODY_SIZE[2], TRACK_SIZE[2]) / 2;
export const TANK_HALF_HEIGHT = BODY_HALF_H + EXHAUST_HEIGHT / 2;

// ============================== VELOCIDADES DE MOVIMIENTO ==============================

// Unidades / seg y grados / seg.
export const MOVE_SPEED = 4.0;
export const BODY_TURN_SPEED = 90.0;
export const TURRET_TURN_SPEED = 30.0;
export const ELEVATION_SPEED = 30.0;