// Rotating cube, FixedFunction (FF) version.
import sandTextureUrl from './assets/texture/ground/sand_01_color_1k.png?url';
import boxTextureUrl from './assets/texture/box/cliff_rocks_02_baseColor_1k.png?url';
import projectileTextureUrl from './assets/texture/projectile/fuego_grande.avif?url';
import sphereTextureUrl from './assets/texture/spheres/cliff_rocks_08_baseColor_1k.png?url';
import skyTextureUrl from './assets/texture/sky/skybox-day.png?url';
import './style.css';
import {  mat4, vec3} from 'gl-matrix';
import {  createFixedFunction, LIGHTING, TEXTURE_2D, TEXTURE_UNIT} from './vendor/ff/ff';
import { loadTexture } from './textures';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CLEAR_COLOR,
//   NORMAL_OFFSET_BYTES,
//   STRIDE_BYTES,
  GROUND_WIDTH,
  GROUND_DEPTH,
  CAMERA_EYE,
  CAMERA_TARGET,

} from './constants';
import { createPlane, createBox, createCylinder, createCrescent, createSphere } from './primitives';
import { Mesh, drawPart } from './mesh';
import {
    updateTankMatrices,
    setupTankMeshes,
    updateTankPower,
    drawTank,
    barrelTip,
    barrelDirection,
    BODY_SIZE,
    TURRET_RADIUS,
    TURRET_LENGTH,
    BARREL_RADIUS,
    BARREL_LENGTH,
    TRACK_SIZE,
    EXHAUST_RADIUS,
    EXHAUST_HEIGHT,
    CRESCENT_RADIUS,
    CRESCENT_WIDTH,
    EMBLEM_CIRCLE_RADIUS,
    EMBLEM_CIRCLE_HEIGHT,
    POWER_BAR_SIZE, 
	BODY_TURN_SPEED,
	DEG,
	MOVE_SPEED,
	TURRET_TURN_SPEED,
	TankPose,
	checkGroundBoundsAndFall,
	TANK_HALF_DEPTH,
	TANK_HALF_HEIGHT,
	TANK_HALF_WIDTH,
} from './tank';

import { resetTargets, TARGET_RADIUS, targets } from './targets';

import {
		ball, BALL_RADIUS,
		fire, updateFlight,
		launchVelocity, computeTrajectory, TRAJECTORY_MAX_POINTS,GRAVITY,
		findTrajectoryTargetHit
} from './projectile';

import { TrajectoryLine, TRAJECTORY_COLOR } from './trajectory';
import { CAMERA_MODES, computeCamera, applyViewMatrix } from './cameras';
import { resolveTankObstacles } from './collisions';
import { OBSTACLES } from './obstacles';
import { createCrosshair, Crosshair, drawCrosshair } from './crosshair';

import {
	unlockAudio,
	playFireSound,
	playTargetHitSound,
	playFallSound,
} from './audioConfig';

import fontTextureUrl from './assets/font/round_6x6.png?url';
import { getCameraMode } from './cameras';
import { buildGridFontAtlas } from './font';
import { Hud } from './hud';

// ============================== TIPOS ==============================
type FF = ReturnType<typeof createFixedFunction>;


// ============================== INTERFACES  ==============================
interface Meshes {
	// Suelo
	ground: Mesh;

	// Tanque
	body: Mesh;
	turret: Mesh;
	barrel: Mesh;

	// Piezas fijas al cuerpo
	track: Mesh;
	exhaust: Mesh;

	// Emblema
	crescent: Mesh;
	emblemCircle: Mesh;

	powerBar: Mesh;
	target: Mesh;
	ball: Mesh;
	hitMarker: Mesh;

}

// ============================== CONSTANTES ==============================

const MAX_DT = 0.1; // seconds

// maitrz identidad
const identity = mat4.create();
// se reutiliza para las piezas fijas al cuerpo
const partMatrix = mat4.create();  

// // Limites horizontales para el tanque (Ojo, si cambiamos la camara es posible que tengamos que modificar esto)
// const MAX_X = 3.5
// const MIN_X = -3.5 

// // Velocidad del tanque
// const TANK_SPEED = 3

// limites del cañon
const MIN_ELEVATION = 5
const MAX_ELEVATION = 90

// no se si esto funcione
const ELEVATION_SPEED = 20;

// Vectores y matrices de cámara reutilizables por frame
const camEye = vec3.create();
const camTarget = vec3.create();
const viewMatrix = mat4.create();
const perspProj = mat4.create();
let showCrosshair = false;

const ROUND_6X6_ROWS = [
    'ABCDEFGHIJKLM',
    'NOPQRSTUVWXYZ',
    'abcdefghijklm',
    'nopqrstuvwxyz',
    '0123456789+-=',
    '()[]{}<>/\\:#%',
    '!?.,\'"@&$',
] as const;

// ============================== FUNCIONES ==============================

// Step 1. Get the WebGL2 context.
function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL2 is not available.');
  return gl;
}

// // Step 2. Shaders and program: FF creates and owns them.
// // Step 3. Vertex specification: copy the vertex and index data to the GPU.
// function createVertexBuffer(gl: WebGL2RenderingContext, data: Float32Array): WebGLBuffer {
//   const buffer = gl.createBuffer()!;
//   gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
//   gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
//   return buffer;
// }

// function createIndexBuffer(gl: WebGL2RenderingContext, data: Uint16Array): WebGLBuffer {
//   const buffer = gl.createBuffer()!;
//   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
//   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
//   return buffer;
// }

// // Step 4. Describe how the vertex data is laid out, using FF's attribute slots.
// // No ATTRIB.COLOR: lit colors come from the material.
// function createVAO(gl: WebGL2RenderingContext, vertices: WebGLBuffer, indices: WebGLBuffer): WebGLVertexArrayObject {
//   const vao = gl.createVertexArray()!;
//   gl.bindVertexArray(vao);
//   gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
//   gl.enableVertexAttribArray(ATTRIB.POSITION);
//   gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
//   gl.enableVertexAttribArray(ATTRIB.NORMAL);
//   gl.vertexAttribPointer(ATTRIB.NORMAL, 3, gl.FLOAT, false, STRIDE_BYTES, NORMAL_OFFSET_BYTES);
//   // The VAO remembers the ELEMENT_ARRAY_BUFFER bound while it is bound.
//   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
//   gl.bindVertexArray(null);
//   return vao;
// }

// Step 5. Pipeline state: canvas size, viewport, clear color, depth test, face culling.
function setupState(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...CLEAR_COLOR);
  gl.enable(gl.DEPTH_TEST); // new vs. the triangle: nearer faces must hide farther ones
  gl.enable(gl.CULL_FACE); // skip back faces; front faces are counter-clockwise (the default)
}

// Step 6. Scene: lighting, one directional light, camera.
function setupScene(ff: FF): void {
	ff.enable(LIGHTING);
	ff.setGlobalAmbient([0.2, 0.2, 0.2, 1]); // the FF default, set explicitly to make it visible

	// The light TRAVELS in direction (-1, -1, -0.5): down, left, slightly away from the camera.
	// FF's position (w = 0) points TOWARD the light, so the sign flips: (1, 1, 0.5, 0).
	// Passing the travel direction instead lights the faces that point away from the light.
	ff.setLight(0, { position: [1, 1, 0.5, 0], diffuse: [1, 0.95, 0.85, 1] });
	ff.enableLight(0);

	// Provisional	
	const view = mat4.lookAt(mat4.create(), CAMERA_EYE, CAMERA_TARGET, [0, 1, 0]);
	ff.setViewMatrix(view);
	// Aspect = width / height of the drawing buffer (4:3). A wrong aspect stretches the cube.
	const projection = mat4.perspective(mat4.create(), Math.PI / 4, CANVAS_WIDTH / CANVAS_HEIGHT, 0.1, 100);
	ff.setProjectionMatrix(projection);
}

// ---------------------------------------------------------------------------
// Game loop. Every frame does three separate phases:
//   1. processInput: read what the user did.
//   2. update(dt): advance the simulation by the elapsed time dt.
//   3. render: draw the current state.
// Keep the phases apart: render never changes the state, and update never calls WebGL.
// ---------------------------------------------------------------------------

//=================================== ESTADO DEL JUEGO ==================================================



// Game state: everything the simulation needs, nothing about WebGL.
const state = {
		pose: {
		x: 0,
		z: 0,
		bodyYawDeg: 0,
		turretYawDeg: 0,
		elevationDeg: 30,
	} as TankPose,
	power: 1,
	fire: false,
	cameraIndex: 0,
	colorIndex: 0,
	score: 0,
	fall: {
		isFalling: false,
		yOffset: 0,
		vy: 0,
	},
};
// Vectores de apoyo para apuntar. Se crean una vez y se reutilizan cada frame.
const aimDirection = vec3.create(); // hacia donde apunta el cañon (largo 1)
const aimStart = vec3.create();     // punta del cañon
const aimVelocity = vec3.create();  // velocidad que tendria la bala si disparamos ahora
 
// Puntos de la linea de trayectoria (x, y, z por punto) y cuantos se usan.
const trajectoryPoints = new Float32Array(TRAJECTORY_MAX_POINTS * 3);
let trajectoryCount = 0;
const trajectoryHitPoint = vec3.create();
let hasTrajectoryHit = false;

//=================================== ENTRADA POR TECLADO ===============================================

// Input: the keydown listener only records presses. processInput handles them later, once per frame.
let wDown = false;
let aDown = false;
let sDown = false;
let dDown = false;

let leftDown = false;
let rightDown = false;
let upDown = false;
let downDown = false;

let cPressed = false;
// let vPressed = false;
let spacePressed = false;
let rPressed = false;
let fPressed = false;
let d1Pressed = false;
let d2Pressed = false;
let d3Pressed = false;


function setupInput(): void {
	window.addEventListener('keydown', (e) => {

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
		// if (e.code === 'KeyV') vPressed = true;

		if (e.code === 'Digit1' || e.code === 'Numpad1') d1Pressed = true;
		if (e.code === 'Digit2' || e.code === 'Numpad2') d2Pressed = true;
		if (e.code === 'Digit3' || e.code === 'Numpad3') d3Pressed = true;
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

function clearInput(): void {
	spacePressed = false;

	rPressed = false;
	fPressed = false;

	cPressed = false;
  	// vPressed = false;

	d1Pressed = false;
	d2Pressed = false;
	d3Pressed = false;

}

// Loop phase 1. Space selects the next color. R toggles the rotation.
// Each flag is cleared after use, so each press counts once.
//
function processInput(): void {

	if (d1Pressed) state.power = 1;
	if (d2Pressed) state.power = 2;
	if (d3Pressed) state.power = 3;
	if (fPressed) state.power = (state.power % 3) + 1; 

	if (cPressed) state.cameraIndex = (state.cameraIndex + 1) % CAMERA_MODES.length;
  	
	// if (vPressed) state.colorIndex = (state.colorIndex + 1) % COLOR_VARIANTS.length;

	if (spacePressed) state.fire = true; 
	if (rPressed) resetGame();

}

function resetGame(): void {
	state.pose.x = 0;
	state.pose.z = 0;
	state.pose.bodyYawDeg = 0;
	state.pose.turretYawDeg = 0;
	state.pose.elevationDeg = 30;
	state.power = 1;
	state.fire = false;
	state.score = 0;
	state.fall.isFalling = false;
	state.fall.yOffset = 0;
	state.fall.vy = 0;
	ball.mode = 'ready';
	state.fall.isFalling = false;
	state.fall.yOffset = 0;
	state.fall.vy = 0;
	resetTargets();
}
// Actualiza el estado del juego en cada frame
function update(dt: number, ff: FF): void {

	// ----- Giro y avance/retroceso del cuerpo del tanque (A/D y W/S) -----
	if (aDown) {
		state.pose.bodyYawDeg += BODY_TURN_SPEED * dt;
	}
	if (dDown) {
		state.pose.bodyYawDeg -= BODY_TURN_SPEED * dt;
	}

	const moveDir = (wDown ? 1 : 0) - (sDown ? 1 : 0);
	if (moveDir !== 0) {
		const yawRad = state.pose.bodyYawDeg * DEG;
		const forwardX = -Math.sin(yawRad);
		const forwardZ = -Math.cos(yawRad);
		const displacement = MOVE_SPEED * moveDir * dt;

		state.pose.x += forwardX * displacement;
		state.pose.z += forwardZ * displacement;
	}

	// ----- Rotación de la torreta (Flechas izquierda / derecha) -----
	if (leftDown) {
		state.pose.turretYawDeg += TURRET_TURN_SPEED * dt;
	}
	if (rightDown) {
		state.pose.turretYawDeg -= TURRET_TURN_SPEED * dt;
	}

	// ----- Elevación del cañón (Flechas arriba / abajo) -----
	const elevationAmount = ELEVATION_SPEED * dt;
	if (upDown) {
		state.pose.elevationDeg += elevationAmount;
	}
	if (downDown) {
		state.pose.elevationDeg	 -= elevationAmount;
	}

	if (state.pose.elevationDeg < MIN_ELEVATION) {
		state.pose.elevationDeg = MIN_ELEVATION;
	}
	if (state.pose.elevationDeg > MAX_ELEVATION) {
		state.pose.elevationDeg = MAX_ELEVATION;
	}

	resolveTankObstacles(state.pose, TANK_HALF_WIDTH, TANK_HALF_HEIGHT, TANK_HALF_DEPTH, OBSTACLES);

  	// caída fuera del suelo 
	const wasFalling = state.fall.isFalling;
	checkGroundBoundsAndFall(state.pose, state.fall, GROUND_WIDTH / 2, GROUND_DEPTH / 2, GRAVITY, dt, resetGame);

	if (!wasFalling && state.fall.isFalling) {
		playFallSound();
	}

	// Actualización jerárquica del tanque
	updateTankMatrices(state.pose, state.fall.yOffset);
	updateTankPower(state.power);
	barrelDirection(aimDirection);

	// Proyectil y puntaje
	if (ball.mode === 'ready') {
		barrelTip(ball.position);

		if (state.fire) {
			fire(aimDirection, state.power);
			playFireSound();
		}
	}

	if (ball.mode === 'flying') {
		// Guardamos cuántos objetivos estaban vivos antes del paso de vuelo
		const aliveBefore = targets.filter((t) => t.alive).length;
		const stillFlying = updateFlight(dt);
		const aliveAfter = targets.filter((t) => t.alive).length;

		if (aliveAfter < aliveBefore) {
			state.score += (aliveBefore - aliveAfter) * 100;
			playTargetHitSound();
		}

		if (!stillFlying) {
			barrelTip(ball.position);
		}
	}

	state.fire = false;

	// 7. Vista previa de trayectoria
	barrelTip(aimStart);
	launchVelocity(aimVelocity, aimDirection, state.power);
	trajectoryCount = computeTrajectory(trajectoryPoints, aimStart, aimVelocity);

	hasTrajectoryHit = findTrajectoryTargetHit(trajectoryPoints, trajectoryCount, trajectoryHitPoint);

	const aspect = canvas.height > 0 ? canvas.width / canvas.height : 1;
	if (aspect > 0) {
		mat4.perspective(perspProj, Math.PI / 4, aspect, 0.1, 100);
	} else {
		mat4.perspective(perspProj, Math.PI / 4, 1, 0.1, 100);
	}
	ff.setProjectionMatrix(perspProj);

	const cam = computeCamera(
		state.cameraIndex,
		state.pose,
		state.fall.yOffset,
		aimStart,
		aimDirection,
		camEye,
		camTarget
	);

	applyViewMatrix(viewMatrix, cam.eye, cam.target);
	ff.setViewMatrix(viewMatrix);
	showCrosshair = cam.showCrosshair;

	// Limpiar flags de pulsación única del frame
	clearInput();

}

// Loop phase 3. Draw the current state. render reads the state and never changes it.
// setMaterial runs every frame, so FF re-uploads the material each frame. That costs a few
// uniforms and keeps render simple. Exercise: set the material only when colorIndex changes.
// const model = mat4.create();
// const normalMatrix = mat3.create();

// Texturas utilizadas por los objetos del escenario.
type SceneTextures = {
    ground: WebGLTexture;
    box: WebGLTexture;
    projectile: WebGLTexture;
    sphere: WebGLTexture;
    sky: WebGLTexture;
};

// Dibuja una malla utilizando una textura 2D.
function drawTexturedPart(
    gl: WebGL2RenderingContext,
    ff: FF,
    mesh: Mesh,
    model: mat4,
    texture: WebGLTexture
): void {

    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    ff.enable(TEXTURE_2D);

    // Material blanco para conservar el color de la imagen.
    drawPart(gl, ff, mesh, model, [1, 1, 1, 1]);

    // Evitamos afectar los siguientes dibujos.
    ff.disable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
}

function render(
    gl: WebGL2RenderingContext,
    ff: FF,
    meshes: Meshes,
    trajectory: TrajectoryLine,
    crosshair: Crosshair,
    textures: SceneTextures,
	obstacleMesh: Mesh,
	hud: Hud,
    skyMesh: Mesh
): void {
	
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

	//cuelo-----
	// Guardamos estados que modificaremos temporalmente
	const cullWasEnabled = gl.isEnabled(gl.CULL_FACE);
	const previousDepthMask = gl.getParameter(gl.DEPTH_WRITEMASK);

	// El cielo no debe escribir profundidad, porque solo actúa como fondo del escenario
	gl.depthMask(false);

	// Queremos ver la esfera por dentro, así que desactivamos el culling momentáneamente
	gl.disable(gl.CULL_FACE);

	// Desactivamos la iluminación para que la textura del cielo se vea con sus colores originales
	ff.disable(LIGHTING);

	// Radio inferior al plano lejano de la cámara
	const skyRadius = 60;
	// Copiamos la matriz de vista de la cámara activa
	const skyView = mat4.clone(viewMatrix);
	// Eliminamos únicamente su traslación
	skyView[12] = 0;
	skyView[13] = 0;
	skyView[14] = 0;

	// Conservamos la orientación de la cámara
	ff.setViewMatrix(skyView);

	// Centramos la esfera en el origen
	mat4.identity(partMatrix);

	// Escalamos la esfera unitaria
	mat4.scale( partMatrix, partMatrix, [skyRadius, skyRadius, skyRadius]);

	drawTexturedPart( gl, ff, skyMesh, partMatrix, textures.sky);
	// Recuperamos la vista original para dibujar el mundo
	ff.setViewMatrix(viewMatrix);

	// Restauramos los estados
	ff.enable(LIGHTING);
	// Utilizamos blanco para evitar teñir la textura del cielo
	ff.setColor([1, 1, 1, 1]);
	gl.depthMask(previousDepthMask);
	if (cullWasEnabled) {
		gl.enable(gl.CULL_FACE);
	}

	// Suelo-----
  	// Dibujamos el suelo utilizando su textura.
	drawTexturedPart( gl, ff, meshes.ground, identity, textures.ground);

	// Dibujamos todas las piezas del tanque recorriendo su arbol de escena
	drawTank(gl, ff);
	
	// Dibujamos los obstáculos que siguen activos----
	for (const obstacle of OBSTACLES) {

		if (obstacle.alive === false) {
			continue;
		}

		// Dimensiones completas a partir de las semiextensiones.
		const width = obstacle.halfExtents[0] * 2;
		const height = obstacle.halfExtents[1] * 2;
		const depth = obstacle.halfExtents[2] * 2;

		// Posicionamos y escalamos la caja unitaria.
		mat4.fromTranslation(partMatrix, obstacle.center);

		mat4.scale(
			partMatrix,
			partMatrix,
			[width, height, depth]
		);

		drawTexturedPart(
			gl, ff, obstacleMesh,
			partMatrix, textures.box
		);
	}

	// Objetivos esféricos texturizados----
	for (const target of targets) {

		if (!target.alive) {
			continue;
		}
		mat4.fromTranslation(partMatrix, target.position);
		drawTexturedPart(gl, ff, meshes.target, partMatrix, textures.sphere);
	}

	// Proyectil texturizado---
	mat4.fromTranslation(partMatrix, ball.position);
	drawTexturedPart( gl, ff, meshes.ball, partMatrix, textures.projectile );

	// Trayectoria, subimos los puntos calculados en update y dibujamos la linea
	trajectory.update(gl, trajectoryPoints, trajectoryCount);
	trajectory.draw(gl, ff, TRAJECTORY_COLOR);

	// Restauramos el color neutral para evitar
	// teñir otros objetos texturizados.
	ff.setColor([1, 1, 1, 1]);
	
	// Si la trayectoria choca con un objetivo, dibujamos una cubo amarilla en el punto de impacto
	if (hasTrajectoryHit) {
		mat4.fromTranslation(partMatrix, trajectoryHitPoint);
		ff.disable(LIGHTING);
		// Color blanco para no teñir la textura cuando la iluminación está desactivada
		ff.setColor([1, 1, 1, 1]);
		drawPart(gl, ff, meshes.hitMarker, partMatrix, [1, 0.92, 0.25, 1]);
		ff.enable(LIGHTING);
	}

	const aspect = canvas.height > 0 ? canvas.width / canvas.height : 1;

	if (showCrosshair) {
		drawCrosshair(gl, ff, crosshair, aspect, [1, 1, 1, 1]);
	} 
	// En otras cámaras (tercera persona, cenital, etc.) no se dibuja la mira

	hud.render(ff, aspect);
	
}

async function run(canvas: HTMLCanvasElement): Promise<void> {
	//========= CONSTANTES =========
	const gl = getContext(canvas);
	const ff = createFixedFunction(gl, { debug: true });
	const fontTexture = await loadTexture(gl, fontTextureUrl);
	const fontAtlas = buildGridFontAtlas(gl, fontTexture, ROUND_6X6_ROWS);
	const hud = new Hud(gl, fontAtlas);

	setupState(gl, canvas);
	setupScene(ff);

	/// Cargamos las texturas una sola vez
	const textures: SceneTextures = {
    ground: await loadTexture(gl, sandTextureUrl, true),
    box: await loadTexture(gl, boxTextureUrl),
    projectile: await loadTexture(gl, projectileTextureUrl),
    sphere: await loadTexture(gl, sphereTextureUrl),
    sky: await loadTexture(gl, skyTextureUrl)
	};

	// Malla reutilizable para el cielo.
	// Usamos una esfera porque la textura del cielo
	// se proyecta bien sobre una superficie esférica.
	const skyMesh = createSphere(gl, 1, 32, 16);

	// Malla reutilizable para todos los obstáculos
	const obstacleMesh = createBox(gl, 1, 1, 1);

	const crosshair = createCrosshair(gl);

	// Vamos a crear nuestras mallas las cuales vamos a reutilizar en cada frameal
	// Luego lo pasamos a una funcion
	const meshes = {
		// Suelo de la escena
		ground: createPlane(gl, GROUND_WIDTH, GROUND_DEPTH),

		// Tanque
		body: createBox(gl, ...BODY_SIZE),
		turret: createCylinder(gl, TURRET_RADIUS, TURRET_LENGTH),
		barrel: createCylinder(gl, BARREL_RADIUS, BARREL_LENGTH),

		// Detalles del tanque
		track: createBox(gl, ...TRACK_SIZE),
		exhaust: createCylinder(gl, EXHAUST_RADIUS, EXHAUST_HEIGHT),

		// Emblema del tanque
		crescent: createCrescent(gl, CRESCENT_RADIUS, CRESCENT_WIDTH),
		emblemCircle: createCylinder(gl, EMBLEM_CIRCLE_RADIUS, EMBLEM_CIRCLE_HEIGHT),

		// Indicador de fuerza
		powerBar: createBox(gl, ...POWER_BAR_SIZE),

		// Poryectiles
		target: createSphere(gl, TARGET_RADIUS),
		ball: createSphere(gl, BALL_RADIUS),

		// Indicador de impacto de trayectoria
		hitMarker: createBox(gl, 0.15, 0.15, 0.15),
	};

	//Asignamos las mallas creadas a los nodos del tanque
	setupTankMeshes(meshes);

	const trajectory = new TrajectoryLine(gl, TRAJECTORY_MAX_POINTS);

	setupInput();

	let last: number | null = null; // set by the first frame, so dt starts at 0
	function frame(now: number): void {
		if (last === null) last = now;
		// rAF pauses in hidden tabs. On return, (now - last) would be huge, so cap dt.
		const dt = Math.min((now - last) / 1000, MAX_DT);
		last = now;
		processInput();
		update(dt, ff);
		const aspect = canvas.height > 0 ? canvas.width / canvas.height : 1;
		hud.update(
			{
				cameraMode: getCameraMode(state.cameraIndex),
				score: state.score,
				power: state.power,
			},
			aspect
		);
		render( gl, ff, meshes, trajectory, crosshair, textures, obstacleMesh, hud, skyMesh);
		requestAnimationFrame(frame);
	}
	requestAnimationFrame(frame);
}

// Page scaffolding: create the canvas and start the cube.
const canvas = document.createElement('canvas');
document.getElementById('stage')!.append(canvas);
run(canvas).catch((error) => {
    console.error('Error al inicializar el juego:', error);
});
