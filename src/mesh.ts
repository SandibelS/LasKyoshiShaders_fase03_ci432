// Constantes y clases para crear mallas y dibujarlas
import { mat3, mat4 } from 'gl-matrix';
import type { Color, createFixedFunction } from './vendor/ff/ff';

import { ATTRIB, type FixedFunction } from './vendor/ff/ff'; // 

//============================== CONSTANTES ==============================

// Cada vertice tiene 8 valores:
// 3 de posicion, 3 de normal y 2 de textura
export const FLOATS_PER_VERTEX = 8;

// Cada Float32 ocupa 4 bytes.
// Distancia en bytes entre un vertice y el siguiente
export const STRIDE_BYTES = FLOATS_PER_VERTEX * 4;

// La normal comienza despues de los 3 valores de posicion
export const NORMAL_OFFSET_BYTES = 3 * 4;

// Las coordenadas UV comienzan despues de los 3 valores de posicion y los 3 de normal
export const UV_OFFSET_BYTES = 6 * 4;

// Matriz utilizada para transformar las normales
const normalMatrix = mat3.create();

// ============================= CLASES ==============================

// Creador de mallas, permite agregar vertices y triangulos (en base a sus indices)
export class Mesh {

    vertices: number[] = [];
    triangle_indices: number[] = [];
    vertexCount = 0;
	vao: WebGLVertexArrayObject | null = null;

    // Agrega un vertice con posicion, normal y coordenadas UV
	// Retorna el indice del vertice agregado
	vertex(
		px: number,
		py: number,
		pz: number,
		nx: number,
		ny: number,
		nz: number,
		u: number = 0,
		v: number = 0
	): number {

		// Guardamos la posicion del vertice
		this.vertices.push(px, py, pz);

		// Guardamos su normal.
		this.vertices.push(nx, ny, nz);

		// Guardamos sus coordenadas de textura
		this.vertices.push(u, v);

		// Obtenemos el indice del vertice actual
		const index = this.vertexCount;

		// Aumentamos la cantidad de vertices
		this.vertexCount++;

		return index;
	}

    // Agrega un triangulo con los indices de sus vertices.
    triangle(a: number, b: number, c: number): void {
        this.triangle_indices.push(a, b, c);
    }

	build(gl: WebGL2RenderingContext): void { 

		// VAO, Buffer de vertices y carga de datos en la GPU
		const vao = gl.createVertexArray()!;
  		gl.bindVertexArray(vao);

		const vertex_buffer = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, vertex_buffer);

		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.STATIC_DRAW);

		// atributos: posicion y normal
		gl.enableVertexAttribArray(ATTRIB.POSITION);
		gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);

		gl.enableVertexAttribArray(ATTRIB.NORMAL);
		gl.vertexAttribPointer(ATTRIB.NORMAL, 3, gl.FLOAT, false, STRIDE_BYTES, NORMAL_OFFSET_BYTES);

		// Habilitamos el atributo de coordenadas de textura.
		gl.enableVertexAttribArray(ATTRIB.UV);

		// Indicamos a WebGL como leer las coordenadas UV.
		gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);

		// Buffer de indices y carga de datos en la GPU
		const index_buffer = gl.createBuffer()!;
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index_buffer);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.triangle_indices), gl.STATIC_DRAW);
		gl.bindVertexArray(null);

		this.vao = vao;

	}

	draw(gl: WebGL2RenderingContext, ff: FixedFunction): void {
		gl.bindVertexArray(this.vao);
    	ff.drawElements(gl.TRIANGLES, this.triangle_indices.length, gl.UNSIGNED_SHORT, 0);	}
}

// ============================= FUNCIONES ==============================

/** Dibuja una malla con un color y una model matrix. */
export function drawPart(gl: WebGL2RenderingContext, 
						 ff: ReturnType<typeof createFixedFunction>, 
						 mesh: Mesh, 
						 model: mat4, 
						 color: Color): void {

  // el color de la pieza (ambiente y difuso iguales, como en el cubo).
  ff.setMaterial({ ambient: color, diffuse: color });

  // Con el modelo sabemos donde va la pieza en el mundo.
  ff.setModelMatrix(model);

  // matriz normal
  ff.setNormalMatrix(mat3.normalFromMat4(normalMatrix, model));

  // Dibujar
  mesh.draw(gl, ff);
}