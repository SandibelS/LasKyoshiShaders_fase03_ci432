// Este archivo contiene funciones para detectar y resolver colisiones AABB 

import { vec3 } from 'gl-matrix';
import type { ObstacleDef } from './obstacles';

//================================ INTERFACES ================================= //

// Interface que define un AABB 
export interface AABB {

    // Coordenadas de los limites de la caja
    minX: number;
    maxX: number;

    minY: number;
    maxY: number;

    minZ: number;
    maxZ: number;
}

// =============================== TIPOS Y CONSTANTES ===================================== //

// Definimos un tipo para el resultado de la colisión, que incluye un booleano y un vector de empuje
export type CollisionResult = [boolean, vec3];

// Vector temporal para evitar crear uno nuevo en cada colisión
const tempPush = vec3.create();

// =============================== FUNCIONES ============================================== //

// Funcion que calcula el AABB de un obstaculo
export function obstacleToAABB(obs: ObstacleDef): AABB {

    // Calculamos los limites de la caja a partir del centro y las semidimensiones
    const [cx, cy, cz] = obs.center;
    const [hx, hy, hz] = obs.halfExtents;

    return {
        minX: cx - hx,
        maxX: cx + hx,

        minY: cy - hy,
        maxY: cy + hy,

        minZ: cz - hz,
        maxZ: cz + hz,
    };
}



// Verifica colision entre dos AABB.
// Retorna [true, pushVector] si hay interseccion, donde pushVector es el desplazamiento
// minimo para separar A de B; o [false, (0, 0, 0)] si no hay colision.
export function testAABBCollision(a: AABB, b: AABB, outPush: vec3 = vec3.create()): CollisionResult {

    // Inicializamos el vector de empuje a cero
    vec3.set(outPush, 0, 0, 0);

    // Calculamos la superposicion en cada eje 
    const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
    const overlapY = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
    const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);

    // Si no hay superposicion en algun eje, no hay colision  
    if (overlapX <= 0 || overlapY <= 0 || overlapZ <= 0) return [false, outPush];
    

    // En movimiento sobre el suelo resolvemos principalmente el empuje horizontal
    const centerAX = (a.minX + a.maxX) * 0.5;
    const centerBX = (b.minX + b.maxX) * 0.5;
    const centerAZ = (a.minZ + a.maxZ) * 0.5;
    const centerBZ = (b.minZ + b.maxZ) * 0.5;

    // Determinamos el eje de empuje menor (X o Z) y calculamos el vector de empuje
    if (overlapX < overlapZ) {

        // Si la superposicion en X es menor, empujamos en X
        let signX = -1;
        if (centerAX >= centerBX) {
            signX = 1;
        }

        outPush[0] = signX * overlapX;

    } else {

        // Si la superposicion en Z es menor, empujamos en Z
        let signZ = -1;
        if (centerAZ >= centerBZ) {
            signZ = 1;
        }

        outPush[2] = signZ * overlapZ;
    }

    return [true, outPush];
}



// Resuelve la colisión horizontal del tanque contra todos los obstaculos activos.
// Modifica (x, z) directamente usando el vector de empuje devuelto.
export function resolveTankObstacles(tankPos: { x: number; z: number },
                                     tankHalfWidth: number,
                                     tankHalfHeight: number,
                                     tankHalfDepth: number,
                                     obstacles: readonly ObstacleDef[]
                                    ): boolean {

    // Inicializamos la variable que indica si hubo alguna colision
    let anyCollision = false;

    // Iteramos sobre todos los obstaculos
    for (const obs of obstacles) {

        // Si el obstaculo no esta activo, lo ignoramos
        if (obs.alive === false) continue;

        // Creamos el AABB del tanque a partir de su posicion y semidimensiones
        // Lo calculamos de nuevo porque se pudo mover por colisiones anteriores
        const tankBox: AABB = {
            minX: tankPos.x - tankHalfWidth,
            maxX: tankPos.x + tankHalfWidth,

            minY: 0,
            maxY: tankHalfHeight * 2,

            minZ: tankPos.z - tankHalfDepth,
            maxZ: tankPos.z + tankHalfDepth,
        };

        // Creamos el AABB del obstaculo a partir de su definicion
        const obsBox = obstacleToAABB(obs);
        const [hit, push] = testAABBCollision(tankBox, obsBox, tempPush);

        if (hit) {
            anyCollision = true;
            tankPos.x += push[0];
            tankPos.z += push[2];
        }
    }

    return anyCollision;
}

// Verifica si una esfera (proyectil) colisiona con un AABB (obstaculo).
export function sphereIntersectsAABB(center: readonly [number, number, number], radius: number, box: AABB): boolean {
 
    // Encontramos el punto más cercano en la caja al centro de la esfera
    const closestX = Math.max(box.minX, Math.min(center[0], box.maxX));
    const closestY = Math.max(box.minY, Math.min(center[1], box.maxY));
    const closestZ = Math.max(box.minZ, Math.min(center[2], box.maxZ));

    // Calculamos la distancia entre el centro de la esfera y el punto más cercano
    const dx = center[0] - closestX;
    const dy = center[1] - closestY;
    const dz = center[2] - closestZ;

    // Comparamos la distancia al cuadrado con el radio al cuadrado para determinar la colisión
    return dx * dx + dy * dy + dz * dz <= radius * radius;
}