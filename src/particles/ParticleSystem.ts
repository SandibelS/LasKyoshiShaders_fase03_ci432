import { quat, vec3 } from 'gl-matrix';
import type { ReadonlyMat4, ReadonlyVec3 } from 'gl-matrix';
import {
    ATTRIB,
    //FOG,
    LIGHTING,
    TEXTURE_2D,
    TEXTURE_UNIT,
} from '../vendor/ff/ff';
import type { FixedFunction, RGBA } from '../vendor/ff/ff';


//==============================  TIPOS  ==============================

// BlendMode es un tipo auxiliar para definir el modo de mezcla de partículas (alpha o aditivo).
// alpha: transparencia normal, deja ver lo que hay detras (humo, ceniza, polvo, etc)
// additive: suma el color de la partícula al color del fondo (fuego, chispas, energía, etc)
export type BlendMode = 'alpha' | 'additive';


// ============================== INTERFACES ==============================

// Esta interfaz es para tener un rango de variacion aleatoria 
// (Asi tenemos diferentes tiempos de vida, tamaños, velocidades, etc para cada particula)
export interface Range2 {

    readonly min: number;
    readonly max: number;
    
}

// Configuracion de un efecto de partículas
export interface ParticleEffectConfig {

    name: string;

    // Número máximo de partículas activas al mismo tiempo
    maxParticles: number;
    // Partículas emitidas por segundo (0 si es puramente ráfaga / burst).
    emissionRate: number;
    // Cantidad de partículas que aparecen de golpe en un solo instante 
    burstCount?: number;


    // Rango de tiempo de vida de cada partícula
    lifetime: Range2;
    // Rango de velocidad de cada partícula
    speed: Range2;
    // Vector [x, y, z] en espacio del mundo que indica la dirección principal 
    // hacia donde salen disparadas las partículas
    direction: ReadonlyVec3;

    // Angulo maximo de dispersión (en radianes) alrededor de direction. 
    spreadRad: number;
    //  gravedad o flotar
    gravity: ReadonlyVec3;
    // En cada paso se va frenando progresivamente la velocidad de la partícula
    drag: number;

    startSize: Range2;
    endSize: Range2;
    startColor: RGBA;
    endColor: RGBA;

    // Subregión de textura en coordenadas UV
    uvRect?: readonly [number, number, number, number];
    // Textura opcional
    texture?: WebGLTexture | null;
    // Modo de mezcla opcional (por defecto alpha)
    blendMode?: BlendMode;

    // Funcion opcionl que sirve para transformar como cambian el tamaño 
    // y el color/opacidad entre el inicio y el final
    ease?: (t: number) => number;
}

// Interfaz interna para representar una partícula individual
interface Particle {
    // Indica si la partícula está viva
    active: boolean;
    // La edad actual de la partícula (0 al nacer, hasta lifetime)
    age: number;
    // Tiempo de vida total de la partícula
    lifetime: number;
    // Posición y velocidad en espacio del mundo
    pos: vec3;
    vel: vec3;
    // Tamaño inicial y final de la partícula
    startSize: number;
    endSize: number;
    // Color inicial y final de la partícula (RGBA)
    startColor?: Float32Array;
    endColor?: Float32Array;
}


// ============================== CONSTANTES ==============================

// vértice: x, y, z, r, g, b, a, s, t 
const FLOATS_PER_VERTEX = 9;
const VERTS_PER_QUAD = 4;
const INDICES_PER_QUAD = 6;

const UP = vec3.fromValues(0, 1, 0);
const ALT_UP = vec3.fromValues(1, 0, 0);

// Variables temporales reutilizadas para no crear objetos en cada frame
const tmpDir = vec3.create();
const tmpPerp = vec3.create();
const tmpQuat = quat.create();
const tmpToCam = vec3.create();
const tmpRight = vec3.create();
const tmpUp = vec3.create();

// =============================   FUNCIONES   =======================================

// Devuelve un número aleatorio dentro del rango especificado
function randRange(r: Range2): number {
    return r.min + Math.random() * (r.max - r.min);
}


// funcion auxiliar para interpolar linealmente entre dos valores
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ============================== CLASE PARTICLE SYSTEM ==============================


export class ParticleSystem {


    readonly gl: WebGL2RenderingContext;
    // Configuración del efecto de partículas
    readonly config: ParticleEffectConfig;
    // Arreglo de partículas activas
    readonly particles: Particle[];
    // Arreglo de vértices para dibujar las partículas
    readonly vertices: Float32Array;
    readonly vao: WebGLVertexArrayObject;
    readonly vbo: WebGLBuffer;
    readonly ibo: WebGLBuffer;

    //  vectores para la posición de origen de las partículas y dirección personalizada 
    readonly origin = vec3.create();
    readonly customDir = vec3.create();
    useCustomDir = false;
    // indica si el sistema de partículas está emitiendo partículas activamente
    emitting = false;
    // acumulador de tiempo para controlar la emisión de partículas según emissionRate
    spawnAccum = 0;

    // Constructor de la clase ParticleSystem
    constructor(gl: WebGL2RenderingContext, config: ParticleEffectConfig) {

        // seteamos nuestras variables de la clase
        this.gl = gl;
        this.config = config;

        // Inicializamos el arreglo de partículas según el número máximo especificado en la configuración
        const maxP = Math.max(1, config.maxParticles);
        this.particles = new Array(maxP);
        for (let i = 0; i < maxP; i++) {
            this.particles[i] = {
                active: false,
                age: 0,
                lifetime: 1,
                pos: [0, 0, 0],
                vel: [0, 0, 0],
                startSize: 0.2,
                endSize: 0.05,
            };
        }

        // Creamos el arreglo de vértices y de índices para dibujar los quads de las partículas
        this.vertices = new Float32Array(maxP * VERTS_PER_QUAD * FLOATS_PER_VERTEX);
        const indices = new Uint16Array(maxP * INDICES_PER_QUAD);

        // Llenamos el arreglo de índices para dibujar los quads de las partículas
        for (let i = 0; i < maxP; i++) {

            const v = i * VERTS_PER_QUAD;
            const idx = i * INDICES_PER_QUAD;

            indices[idx + 0] = v;
            indices[idx + 1] = v + 1;
            indices[idx + 2] = v + 2;
            indices[idx + 3] = v;
            indices[idx + 4] = v + 2;
            indices[idx + 5] = v + 3;
        }

        // Creamos el vao y los buffers de vértices e índices
        this.vao = gl.createVertexArray()!;
        this.vbo = gl.createBuffer()!;
        this.ibo = gl.createBuffer()!;
        
        const stride = FLOATS_PER_VERTEX * Float32Array.BYTES_PER_ELEMENT;
        gl.bindVertexArray(this.vao);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, this.vertices.byteLength, gl.DYNAMIC_DRAW);

        gl.enableVertexAttribArray(ATTRIB.POSITION);
        gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, stride, 0);

        gl.enableVertexAttribArray(ATTRIB.COLOR);
        gl.vertexAttribPointer(ATTRIB.COLOR, 4, gl.FLOAT, false, stride, 12);

        gl.enableVertexAttribArray(ATTRIB.UV);
        gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, stride, 28);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }

    public setOrigin(pos: ReadonlyVec3, dir?: ReadonlyVec3): void {

        vec3.copy(this.origin, pos);
        // se verifica si se paso un dir valido y con longitud mayor a 0
        if (dir && vec3.length(dir) > 1e-6) {
            vec3.normalize(this.customDir, dir);
            this.useCustomDir = true;
        }
    }

    public start(): void {
        this.emitting = true;
    }

    public stop(): void {
        this.emitting = false;
    }

    public burst(count?: number, pos?: ReadonlyVec3, dir?: ReadonlyVec3): void {

        let total = 15;

        // Si se especifica un count, se usa ese valor. 
        // Si no, se usa el burstCount de la configuración si está definido. 
        // Si ninguno está definido, se usa un valor por defecto de 15.
        if (count !== undefined) {
            total = count;
        } else if (this.config.burstCount !== undefined) {
            total = this.config.burstCount;
        }

        // Si se especifica una posición, se usa esa posición como origen de las partículas.
        // Si no, se usa la posición actual del sistema de partículas.
        if (pos) {
            this.setOrigin(pos, dir);
        } else if (dir) {
            this.setOrigin(this.origin, dir);
        }

        // Se generan las partículas de golpe según el total calculado
        for (let i = 0; i < total; i++) {
            this.spawnParticle();
        }
    }

    
    public clear(): void {

        // Desactiva todas las partículas y reinicia el acumulador de spawn
        for (const p of this.particles) p.active = false;
        this.spawnAccum = 0;
        
    }

    private spawnParticle(): void {
        const p = this.particles.find((item) => !item.active);
        if (!p) return; // pool lleno: simplemente no crea más

        p.active = true;
        p.age = 0;
        p.lifetime = Math.max(0.01, randRange(this.config.lifetime));
        p.startSize = randRange(this.config.startSize);
        p.endSize = randRange(this.config.endSize);
        vec3.copy(p.pos, this.origin);

        const base = this.useCustomDir ? this.customDir : this.config.direction;
        vec3.normalize(tmpDir, base);
        if (vec3.length(tmpDir) < 1e-6) vec3.copy(tmpDir, UP);

        if (this.config.spreadRad > 0) {
        const ref = Math.abs(vec3.dot(tmpDir, UP)) > 0.99 ? ALT_UP : UP;
        vec3.cross(tmpPerp, tmpDir, ref);
        vec3.normalize(tmpPerp, tmpPerp);

        // Desvío en ángulo y giro alrededor de la dirección base
        quat.setAxisAngle(tmpQuat, tmpPerp, (Math.random() - 0.5) * this.config.spreadRad);
        vec3.transformQuat(tmpDir, tmpDir, tmpQuat);

        quat.setAxisAngle(tmpQuat, base, Math.random() * Math.PI * 2);
        vec3.transformQuat(tmpDir, tmpDir, tmpQuat);
        }

        vec3.scale(p.vel, tmpDir, randRange(this.config.speed));
    }

    public update(dt: number): void {
        if (dt <= 0) return;
        const step = Math.min(dt, 0.1);

        if (this.emitting && this.config.emissionRate > 0) {
        this.spawnAccum += this.config.emissionRate * step;
        while (this.spawnAccum >= 1) {
            this.spawnParticle();
            this.spawnAccum -= 1;
        }
        }

        const damping = Math.max(0, 1 - this.config.drag * step);

        for (const p of this.particles) {
        if (!p.active) continue;
        p.age += step;
        if (p.age >= p.lifetime) {
            p.active = false;
            continue;
        }

        p.vel[0] = (p.vel[0] + this.config.gravity[0] * step) * damping;
        p.vel[1] = (p.vel[1] + this.config.gravity[1] * step) * damping;
        p.vel[2] = (p.vel[2] + this.config.gravity[2] * step) * damping;

        p.pos[0] += p.vel[0] * step;
        p.pos[1] += p.vel[1] * step;
        p.pos[2] += p.vel[2] * step;
        }
    }

    public render(ff: FixedFunction, _viewMatrix: ReadonlyMat4, eyePosition: ReadonlyVec3): void {
        const [s0, t0, s1, t1] = this.config.uvRect ?? [0, 0, 1, 1];
        const ease = this.config.ease ?? ((t: number) => t);
        const [r0, g0, b0, a0] = this.config.startColor;
        const [r1, g1, b1, a1] = this.config.endColor;

        let count = 0;
        let offset = 0;

        for (const p of this.particles) {
        if (!p.active) continue;

        const t = ease(Math.min(1, p.age / p.lifetime));
        const half = lerp(p.startSize, p.endSize, t) * 0.5;

        const r = lerp(r0, r1, t);
        const g = lerp(g0, g1, t);
        const b = lerp(b0, b1, t);
        const a = lerp(a0, a1, t);

        // Billboard esférico mirando a la cámara
        vec3.subtract(tmpToCam, eyePosition, p.pos);
        if (vec3.length(tmpToCam) < 1e-6) vec3.copy(tmpToCam, UP);
        vec3.normalize(tmpToCam, tmpToCam);

        const refUp = Math.abs(vec3.dot(tmpToCam, UP)) > 0.99 ? ALT_UP : UP;
        vec3.cross(tmpRight, refUp, tmpToCam);
        vec3.normalize(tmpRight, tmpRight);
        vec3.cross(tmpUp, tmpToCam, tmpRight);

        const rx = tmpRight[0] * half;
        const ry = tmpRight[1] * half;
        const rz = tmpRight[2] * half;
        const ux = tmpUp[0] * half;
        const uy = tmpUp[1] * half;
        const uz = tmpUp[2] * half;
        const [px, py, pz] = p.pos;

        // 4 esquinas del quad con color y UV
        this.vertices.set([
            px - rx - ux, py - ry - uy, pz - rz - uz, r, g, b, a, s0, t0,
            px + rx - ux, py + ry - uy, pz + rz - uz, r, g, b, a, s1, t0,
            px + rx + ux, py + ry + uy, pz + rz + uz, r, g, b, a, s1, t1,
            px - rx + ux, py - ry + uy, pz - rz + uz, r, g, b, a, s0, t1,
        ], offset);

        offset += VERTS_PER_QUAD * FLOATS_PER_VERTEX;
        count++;
        }

        if (count === 0) return;

        const gl = this.gl;
        ff.disable(LIGHTING);
        if (this.config.texture) {
        ff.enable(TEXTURE_2D);
        gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
        gl.bindTexture(gl.TEXTURE_2D, this.config.texture);
        } else {
        ff.disable(TEXTURE_2D);
        }

        gl.enable(gl.BLEND);
        if (this.config.blendMode === 'additive') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        }
        gl.depthMask(false);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vertices.subarray(0, offset));

        gl.bindVertexArray(this.vao);
        ff.drawElements(gl.TRIANGLES, count * INDICES_PER_QUAD, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);

        gl.depthMask(true);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    public dispose(): void {
        this.gl.deleteBuffer(this.vbo);
        this.gl.deleteBuffer(this.ibo);
        this.gl.deleteVertexArray(this.vao);
    }
}