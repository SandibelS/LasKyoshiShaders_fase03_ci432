// Aqui estan las medidas, colores, piezas y transformaciones del tanque
// update usa estas matrices (la bala necesita la punta del cañón) y render las lee para dibujar.
import { mat4, vec3 } from 'gl-matrix';
import { SceneNode } from './sceneNode';
import type { Mesh } from './mesh';
import type { FixedFunction } from './vendor/ff/ff';


type Vector3 = readonly [number, number, number];

// Esta es la nueva interfaz que describe la pose del tanque.
export interface TankPose {
	x: number;
	z: number;
	// cuando esta en 0 el tanque mira hacia -Z
	bodyYawDeg: number;    
	// giro horizontal del cañon sobre la torreta 
	turretYawDeg: number;  
	// elevación del cañón (5 a 90)
	elevationDeg: number;  
}


//============================== COLORES ==============================

/** el tanque tanque sera gris oscuro #404045 para cuerpo, torreta y cañón. */
export const TANK_COLOR: readonly [number, number, number, number] = [0x40 / 255, 0x40 / 255, 0x45 / 255, 1];

/** Para algunos detalles usaremos gris más oscuro #262629 para orugas y escapes. */
export const DETAIL_COLOR: readonly [number, number, number, number] = [0x26 / 255, 0x26 / 255, 0x29 / 255, 1];

/** rojo para el emblem #BF1F14 para la media luna y la circunferencia. */
export const EMBLEM_COLOR: readonly [number, number, number, number] = [0xbf / 255, 0x1f / 255, 0x14 / 255, 1];

//==================== MEDIDAS DE LAS PARTES DEL TANQUE ==============================

// Cuerpo (un cubo) con ancho (x), alto (y), largo (z). El tanque mira hacia -Z.
export const BODY_SIZE: Vector3 = [1.6, 0.6, 2.2];

// Torreta (un cilindro acostado a lo largo de X) gira sobre su propio eje se ve igual en cualquier ángulo.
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

// Elevación del cañón en grados (Esto es fijo del enunciado).
export const MIN_ELEVATION = 5;
export const MAX_ELEVATION = 90;

//============================== NIVELES DE FUERZA ==============================

// Colores del indicador de fuerza.
// verde claro #6BE05A
export const POWER_ON_COLOR: readonly [number, number, number, number] = [0x6b / 255, 0xe0 / 255, 0x5a / 255, 1];
// verde oscuro #1F4A1C
export const POWER_OFF_COLOR: readonly [number, number, number, number] = [0x1f / 255, 0x4a / 255, 0x1c / 255, 1];

// barras en la cara de atras del cuerpo 
export const POWER_LEVELS = 3;
export const POWER_BAR_SIZE: Vector3 = [0.5, 0.08, 0.02];
// espc=acio entre las barras
const POWER_BAR_GAP = 0.04;

const POWER_BAR_Z = BODY_SIZE[2] / 2 + POWER_BAR_SIZE[2] / 2;
// distancia de una barra a la siguiente
const POWER_BAR_STEP = POWER_BAR_SIZE[1] + POWER_BAR_GAP; 

// Posicio de cada barra respecto al centro del cuerpo
export const POWER_BAR_OFFSETS: readonly Vector3[] = [
  [0, -POWER_BAR_STEP, POWER_BAR_Z], // abajo
  [0, 0, POWER_BAR_Z], // medio
  [0, POWER_BAR_STEP, POWER_BAR_Z], // arriba
];

//============================== PIEZAS FIJAS AL CUERPO ==============================

// Calculamos la mitad de las dimensiones del cuerpo para colocar las piezas respecto a su centro.
const BODY_HALF_W = BODY_SIZE[0] / 2;
const BODY_HALF_H = BODY_SIZE[1] / 2;

// Las orugas se meten un poco en el cuerpo de forma horizontal para que no quede una rendija entre ambos.
const TRACK_X = BODY_HALF_W + TRACK_SIZE[0] / 2 - 0.025;
const TRACK_Y = TRACK_SIZE[1] / 2 - BODY_HALF_H;

// Los escapes se apoyan sobre el techo.
const EXHAUST_Y = BODY_HALF_H + EXHAUST_HEIGHT / 2;

// Mallas que puede usar una pieza fija. Sus nombres deben existir en createMeshes.
export type BodyPartMesh = 'track' | 'exhaust';

// Deberiamos agregar el nombre de cada pieza?
// Piezas que van pegadas al cuerpo del tanque: su malla y donde van respecto al centro del cuerpo del tanque. 
export const BODY_PARTS: readonly { mesh: BodyPartMesh; offset: Vector3 }[] = [
    { mesh: 'track',   offset: [-TRACK_X, TRACK_Y, 0] },    // oruga izquierda
    { mesh: 'track',   offset: [TRACK_X, TRACK_Y, 0] },     // oruga derecha
    { mesh: 'exhaust', offset: [-0.6, EXHAUST_Y, 0.9] },    // escape trasero izquierdo
    { mesh: 'exhaust', offset: [0.6, EXHAUST_Y, 0.9] },     // escape trasero derecho
];

// el emblema va apenas por encima del techo para evitar el z-fighting.
const EMBLEM_Y = BODY_HALF_H + 0.005;
const EMBLEM_Z = 0.6;
export const CRESCENT_OFFSET: Vector3 = [0, EMBLEM_Y, EMBLEM_Z];
// La circunferencia va dentro del hueco de la media luna, separada de ella.
export const EMBLEM_CIRCLE_OFFSET: Vector3 = [0, EMBLEM_Y, EMBLEM_Z + 0.06];

//============================== DIMENSIONES DEL TANQUE ==============================

// Semidimensiones del AABB del tanque derivadas de su geo real
export const TANK_HALF_WIDTH = TRACK_X + TRACK_SIZE[0] / 2;
export const TANK_HALF_DEPTH = Math.max(BODY_SIZE[2], TRACK_SIZE[2]) / 2;
export const TANK_HALF_HEIGHT = BODY_HALF_H + EXHAUST_HEIGHT / 2;

//============================== MATRICES ==============================

export const DEG = Math.PI / 180;

// Creamos un nodo para cada pieza principal del tanque
const baseNode = new SceneNode('Cuerpo');
const turretPivotNode = new SceneNode('Pivote de torreta');
const turretNode = new SceneNode('Torreta');
const barrelNode = new SceneNode('Cañon');

// Establecemos las relaciones entre las piezas

// El pivote depende del cuerpo del tanque
baseNode.addChild(turretPivotNode);

// La torreta y el cañon dependen del pivote
turretPivotNode.addChild(turretNode);
turretPivotNode.addChild(barrelNode);

//arreglo que guarda los nodos de las piezas fijas junto con el nombre de la malla que utiliza cada una
export const bodyPartNodes: {
    mesh: BodyPartMesh;
    node: SceneNode;
}[] = [];

//creamos un nodo para cada oruga y escape
for (const part of BODY_PARTS) {

    const partNode = new SceneNode(part.mesh);

    // Colocamos la pieza respecto al centro del cuerpo
    mat4.fromTranslation(
        partNode.localMatrix,
        part.offset
    );

    // La pieza debe acompañar al cuerpo del tanque, por eso la agregamos como hija de la base
    baseNode.addChild(partNode);

    // Guardamos el nodo y el nombre de su malla para poder dibujarlo posteriormente
    bodyPartNodes.push({
        mesh: part.mesh,
        node: partNode
    });
}

// NODOS DEL EMBLEMA

// Creamos los dos nodos que forman el emblema
export const crescentNode = new SceneNode('Media luna');
export const emblemCircleNode = new SceneNode('Circulo del emblema');

// Colocamos la media luna respecto al cuerpo
mat4.fromTranslation(
    crescentNode.localMatrix,
    CRESCENT_OFFSET
);

// Colocamos el circulo respecto al cuerpo
mat4.fromTranslation(
    emblemCircleNode.localMatrix,
    EMBLEM_CIRCLE_OFFSET
);

// Ambas piezas deben acompañar al cuerpo del tanque
baseNode.addChild(crescentNode);
baseNode.addChild(emblemCircleNode);


//NODOS DE FUERZA

// Arreglo donde guardaremos los nodos de las barras
export const powerBarNodes: SceneNode[] = [];
// Creamos un nodo para cada barra de fuerza
for (let i = 0; i < POWER_LEVELS; i++) {

    const barNode = new SceneNode('Barra ' + (i + 1));

    // Colocamos la barra respecto al cuerpo
    mat4.fromTranslation(
        barNode.localMatrix,
        POWER_BAR_OFFSETS[i]
    );

    // La barra depende del cuerpo del tanque
    baseNode.addChild(barNode);

    // Guardamos el nodo para utilizarlo posteriormente
    powerBarNodes.push(barNode);
}

// Actualiza las transformaciones locales de las piezas y luego calcula sus transformaciones globales
export function updateTankMatrices(pose: TankPose, yOffset = 0): void {
    const bodyYawRad = pose.bodyYawDeg * DEG;
    const turretYawRad = pose.turretYawDeg * DEG;
    const elevationRad = pose.elevationDeg * DEG;

    //Cuerpo del tanque: posición en (x, z) apoyado en el suelo + yOffset, rotado en Y
    mat4.fromTranslation(baseNode.localMatrix, [pose.x, BODY_HALF_H + yOffset, pose.z]);
    mat4.rotateY(baseNode.localMatrix, baseNode.localMatrix, bodyYawRad);

    //Pivote de torreta: encima del cuerpo, gira en Y (torreta) y luego eleva en X (cañón)
    mat4.fromTranslation(turretPivotNode.localMatrix, [0, BODY_HALF_H + TURRET_RADIUS, 0]);
    mat4.rotateY(turretPivotNode.localMatrix, turretPivotNode.localMatrix, turretYawRad);
    mat4.rotateX(turretPivotNode.localMatrix, turretPivotNode.localMatrix, elevationRad);

    //Torreta acostada a lo largo del eje X
    mat4.fromZRotation(turretNode.localMatrix, Math.PI / 2);

    //Cañón apuntando hacia -Z con un extremo unido al pivote
    mat4.fromXRotation(barrelNode.localMatrix, -Math.PI / 2);
    mat4.translate(barrelNode.localMatrix, barrelNode.localMatrix, [0, BARREL_LENGTH / 2, 0]);

    //Propagar matrices por todo el árbol de escena
    baseNode.updateWorldMatrix();
}

const localTip = vec3.create();
const localBase = vec3.create();

//punta del cañon en coordenadas globales
export function barrelTip(out: vec3): vec3 {
  vec3.set(localTip, 0, BARREL_LENGTH / 2, 0);
  return vec3.transformMat4(out, localTip, barrelNode.worldMatrix);
}

// Base del cañon en coordenadas globales
const barrelBase = vec3.create();

//calcula la direccion hacia donde apunta el cañon
export function barrelDirection(out: vec3): vec3 {
  vec3.set(localBase, 0, -BARREL_LENGTH / 2, 0);
  vec3.transformMat4(barrelBase, localBase, barrelNode.worldMatrix);
  barrelTip(out);
  vec3.subtract(out, out, barrelBase);
  if (vec3.length(out) > 1e-6) {
    vec3.normalize(out, out);
  }
  return out;
}

// primero creamos la estructura del tanque y después le asignamos su geometría, estamos reutilizando las mallas que ya tenemos

// Asigna la geometria y los colores a los nodos del tanque
// Recibe las mallas que fueron creadas en main.ts
export function setupTankMeshes(meshes: {
    body: Mesh;
    turret: Mesh;
    barrel: Mesh;
    track: Mesh;
    exhaust: Mesh;
    crescent: Mesh;
    emblemCircle: Mesh;
    powerBar: Mesh;
}): void {

    // Cuerpo del tanque
    baseNode.mesh = meshes.body;
    baseNode.color = TANK_COLOR;

    // Torreta
    turretNode.mesh = meshes.turret;
    turretNode.color = TANK_COLOR;

    // Cañon
    barrelNode.mesh = meshes.barrel;
    barrelNode.color = TANK_COLOR;

    // Orugas y escapes
    for (const part of bodyPartNodes) {

        part.node.mesh = meshes[part.mesh];
        part.node.color = DETAIL_COLOR;
    }

    // Media luna del emblema
    crescentNode.mesh = meshes.crescent;
    crescentNode.color = EMBLEM_COLOR;

    // Circulo del emblema
    emblemCircleNode.mesh = meshes.emblemCircle;
    emblemCircleNode.color = EMBLEM_COLOR;

    // Barras de fuerza
    for (const barNode of powerBarNodes) {

        barNode.mesh = meshes.powerBar;
        barNode.color = POWER_OFF_COLOR;
    }
}

//Actualiza el color de las barras segun la fuerza elegida
//esta función permite dibujar el tanque completo sin que main.ts tenga que conocer todos sus nodos
export function updateTankPower(power: number): void {
    for (let i = 0; i < powerBarNodes.length; i++) {
        const barNode = powerBarNodes[i];
        if (i < power) {
            barNode.color = POWER_ON_COLOR;
        } else {
            barNode.color = POWER_OFF_COLOR;
        }
    }
}

// Dibuja todas las piezas del tanque recorriendo el arbol de escena desde el nodo principal.
export function drawTank(
    gl: WebGL2RenderingContext,
    ff: FixedFunction
): void {

    baseNode.draw(gl, ff);
}


// Nuevas cosntantes del movimiento del tanque, la torreta y el cañón.

// Unidades / seg
export const MOVE_SPEED = 4.0;        
// grados / seg
export const BODY_TURN_SPEED = 90.0;   
export const TURRET_TURN_SPEED = 30.0; 
export const ELEVATION_SPEED = 30.0;   

export interface MoveInput {
  forward: boolean;    // W
  backward: boolean;   // S
  turnLeft: boolean;   // A
  turnRight: boolean;  // D
  turretLeft: boolean; // ArrowLeft
  turretRight: boolean;// ArrowRight
  pitchUp: boolean;    // ArrowUp
  pitchDown: boolean;  // ArrowDown
}

export function stepTankPose(pose: TankPose, input: MoveInput, dt: number): void {

  // Girar base del vehículo (A / D)
  if (input.turnLeft) pose.bodyYawDeg += BODY_TURN_SPEED * dt;
  if (input.turnRight) pose.bodyYawDeg -= BODY_TURN_SPEED * dt;

  // Avanzar / retroceder en la dirección hacia donde apunta el cuerpo
  const moveDir = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  if (moveDir !== 0) {
    const yawRad = pose.bodyYawDeg * DEG;
    const forwardX = -Math.sin(yawRad);
    const forwardZ = -Math.cos(yawRad);
    const step = MOVE_SPEED * moveDir * dt;
    pose.x += forwardX * step;
    pose.z += forwardZ * step;
  }

  // Rotar torreta (Flechas izquierda / derecha)
  if (input.turretLeft) pose.turretYawDeg += TURRET_TURN_SPEED * dt;
  if (input.turretRight) pose.turretYawDeg -= TURRET_TURN_SPEED * dt;

  // Subir / bajar cañón (Flechas arriba / abajo) entre MIN_ELEVATION y MAX_ELEVATION
  if (input.pitchUp) pose.elevationDeg += ELEVATION_SPEED * dt;
  if (input.pitchDown) pose.elevationDeg -= ELEVATION_SPEED * dt;

  if (pose.elevationDeg < MIN_ELEVATION) pose.elevationDeg = MIN_ELEVATION;
  if (pose.elevationDeg > MAX_ELEVATION) pose.elevationDeg = MAX_ELEVATION;
}

// Caida del tanque
export interface TankFallState {
    isFalling: boolean;
    yOffset: number;
    vy: number;
}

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

    // Se dispara solo en el instante en que cruza el borde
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