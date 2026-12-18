
import { mat4, vec3 } from 'gl-matrix';
import { SceneNode } from './sceneNode';
import type { Mesh } from './mesh';
import type { FixedFunction } from './vendor/ff/ff';
import {
    BARREL_LENGTH,
    BODY_HALF_H,
    BODY_PARTS,
    CRESCENT_OFFSET,
    DEG,
    DETAIL_COLOR,
    EMBLEM_CIRCLE_OFFSET,
    EMBLEM_COLOR,
    EXHAUST_HEIGHT,
    POWER_BAR_OFFSETS,
    POWER_LEVELS,
    POWER_OFF_COLOR,
    POWER_ON_COLOR,
    TANK_COLOR,
    TURRET_RADIUS,
    type BodyPartMesh,
} from './tankConstants';
import type { TankPose } from './tankPhysics';

// ============================== GRAFO DE ESCENA ==============================

const baseNode = new SceneNode('Cuerpo');
const turretPivotNode = new SceneNode('Pivote de torreta');
const turretNode = new SceneNode('Torreta');
const barrelNode = new SceneNode('Cañon');

baseNode.addChild(turretPivotNode);
turretPivotNode.addChild(turretNode);
turretPivotNode.addChild(barrelNode);

export const bodyPartNodes: {
    mesh: BodyPartMesh;
    node: SceneNode;
}[] = [];

for (const part of BODY_PARTS) {
    const partNode = new SceneNode(part.mesh);
    mat4.fromTranslation(partNode.localMatrix, part.offset);
    baseNode.addChild(partNode);
    bodyPartNodes.push({
        mesh: part.mesh,
        node: partNode,
    });
}

const exhaustNodes = bodyPartNodes.filter(({ mesh }) => mesh === 'exhaust');
const exhaustTipLocal = vec3.fromValues(0, EXHAUST_HEIGHT / 2, 0);
export const exhaustOutlets = exhaustNodes.map(() => vec3.create());

export const crescentNode = new SceneNode('Media luna');
export const emblemCircleNode = new SceneNode('Circulo del emblema');

mat4.fromTranslation(crescentNode.localMatrix, CRESCENT_OFFSET);
mat4.fromTranslation(emblemCircleNode.localMatrix, EMBLEM_CIRCLE_OFFSET);

baseNode.addChild(crescentNode);
baseNode.addChild(emblemCircleNode);

export const powerBarNodes: SceneNode[] = [];

for (let i = 0; i < POWER_LEVELS; i++) {
    const barNode = new SceneNode('Barra ' + (i + 1));
    mat4.fromTranslation(barNode.localMatrix, POWER_BAR_OFFSETS[i]);
    baseNode.addChild(barNode);
    powerBarNodes.push(barNode);
}

// ============================== TRANSFORMACIONES ==============================

/** Actualiza las transformaciones locales de las piezas y propaga matrices globales. */
export function updateTankMatrices(pose: TankPose, yOffset = 0): void {
    const bodyYawRad = pose.bodyYawDeg * DEG;
    const turretYawRad = pose.turretYawDeg * DEG;
    const elevationRad = pose.elevationDeg * DEG;

    // Cuerpo del tanque: posición en (x, z) apoyado en el suelo + yOffset, rotado en Y.
    mat4.fromTranslation(baseNode.localMatrix, [pose.x, BODY_HALF_H + yOffset, pose.z]);
    mat4.rotateY(baseNode.localMatrix, baseNode.localMatrix, bodyYawRad);

    // Pivote de torreta: encima del cuerpo, gira en Y (torreta) y luego eleva en X (cañón).
    mat4.fromTranslation(turretPivotNode.localMatrix, [0, BODY_HALF_H + TURRET_RADIUS, 0]);
    mat4.rotateY(turretPivotNode.localMatrix, turretPivotNode.localMatrix, turretYawRad);
    mat4.rotateX(turretPivotNode.localMatrix, turretPivotNode.localMatrix, elevationRad);

    // Torreta acostada a lo largo del eje X.
    mat4.fromZRotation(turretNode.localMatrix, Math.PI / 2);

    // Cañón apuntando hacia -Z con un extremo unido al pivote.
    mat4.fromXRotation(barrelNode.localMatrix, -Math.PI / 2);
    mat4.translate(barrelNode.localMatrix, barrelNode.localMatrix, [0, BARREL_LENGTH / 2, 0]);

    baseNode.updateWorldMatrix();

    for (const [index, { node }] of exhaustNodes.entries()) {
        vec3.transformMat4(exhaustOutlets[index], exhaustTipLocal, node.worldMatrix);
    }
}

const localTip = vec3.create();
const localBase = vec3.create();
const barrelBase = vec3.create();

/** Calcula la posición de la punta del cañón en coordenadas globales. */
export function barrelTip(out: vec3): vec3 {
    vec3.set(localTip, 0, BARREL_LENGTH / 2, 0);
    return vec3.transformMat4(out, localTip, barrelNode.worldMatrix);
}

/** Calcula la dirección normalizada hacia donde apunta el cañón en coordenadas globales. */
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

// ============================== MALLAS Y DIBUJO ==============================

export interface TankMeshes {
    body: Mesh;
    turret: Mesh;
    barrel: Mesh;
    track: Mesh;
    exhaust: Mesh;
    crescent: Mesh;
    emblemCircle: Mesh;
    powerBar: Mesh;
}

/** Asigna geometría y colores base a todos los nodos del tanque. */
export function setupTankMeshes(meshes: TankMeshes): void {
    baseNode.mesh = meshes.body;
    baseNode.color = TANK_COLOR;

    turretNode.mesh = meshes.turret;
    turretNode.color = TANK_COLOR;

    barrelNode.mesh = meshes.barrel;
    barrelNode.color = TANK_COLOR;

    for (const part of bodyPartNodes) {
        part.node.mesh = meshes[part.mesh];
        part.node.color = DETAIL_COLOR;
    }

    crescentNode.mesh = meshes.crescent;
    crescentNode.color = EMBLEM_COLOR;

    emblemCircleNode.mesh = meshes.emblemCircle;
    emblemCircleNode.color = EMBLEM_COLOR;

    for (const barNode of powerBarNodes) {
        barNode.mesh = meshes.powerBar;
        barNode.color = POWER_OFF_COLOR;
    }
}

/** Actualiza el color de las barras de fuerza según el nivel activo. */
export function updateTankPower(power: number): void {
    for (let i = 0; i < powerBarNodes.length; i++) {
        const barNode = powerBarNodes[i];
        barNode.color = i < power ? POWER_ON_COLOR : POWER_OFF_COLOR;
    }
}

/** Dibuja todas las piezas del tanque recorriendo su árbol de escena. */
export function drawTank(gl: WebGL2RenderingContext, ff: FixedFunction): void {
    baseNode.draw(gl, ff);
}