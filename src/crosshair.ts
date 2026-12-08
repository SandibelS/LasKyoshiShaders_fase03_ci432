// En este archivo definimos la mira del juego (crosshair) y como dibujarla

import { mat4 } from 'gl-matrix';
import { Mesh, drawPart } from './mesh';
import { createBox } from './primitives';
import type { Color, FixedFunction } from './vendor/ff/ff';

// ============================== INTERFACES ============================== //

// Tu confia
export interface Crosshair {
  box: Mesh;
}

// Creamos la base de la mira usando una caja unitaria
export function createCrosshair(gl: WebGL2RenderingContext): Crosshair {
  const box = createBox(gl, 1, 1, 1);
  return { box };
}

//Función auxiliar para posicionar y escalar un solo brazo de la cruz.
function drawBar( gl: WebGL2RenderingContext,
                  ff: FixedFunction,
                  box: Mesh,
                  x: number,
                  y: number,
                  width: number,
                  height: number,
                  color: Color
                ): void {


  const model = mat4.create();
  mat4.translate(model, model, [x, y, 0]);
  mat4.scale(model, model, [width, height, 1]);

  drawPart(gl, ff, box, model, color);
}

// Dibuja los 4 brazos de la mira centrados en pantalla con proyección ortográfica.
export function drawCrosshair(  gl: WebGL2RenderingContext,
                                ff: FixedFunction,
                                crosshair: Crosshair,
                                aspect: number,
                                color: Color = [1, 1, 1, 1]
                            ): void {
                            
    // Matrices de proyección ortográfica y vista identidad                             
    const orthoProj = mat4.create();
    const viewIdentity = mat4.create();

    // Dimensiones de los brazos de la cruz 
    const armLength = 0.045;

    // Grosor de los brazos de la cruz
    const thickness = 0.008;

    // Separación entre los brazos de la cruz y el centro de la mira
    const gap = 0.014;

    // Calculamos el offset del centro de cada brazo respecto al centro de la cruz
    const armCenterOffset = gap + armLength / 2;

    // Configuramos la proyección ortográfica dependiendo del aspect ratio de la ventana
    if (aspect >= 1) {
        // Si la ventana es más ancha que alta, ajustamos el ancho de la proyección
        mat4.ortho(orthoProj, -aspect, aspect, -1, 1, -1, 1);
    } else {
        // Si la ventana es más alta que ancha, ajustamos la altura de la proyección
        const invAspect = 1 / aspect;
        mat4.ortho(orthoProj, -1, 1, -invAspect, invAspect, -1, 1);
    }

    // Desactivamos la prueba de profundidad para que la mira siempre se dibuje encima de todo
    gl.disable(gl.DEPTH_TEST);

    // Configuramos las matrices de proyección y vista en el fixed function pipeline
    ff.setProjectionMatrix(orthoProj);
    ff.setViewMatrix(viewIdentity);

    // Brazo izquierdo y brazo derecho (horizontales)
    drawBar(gl, ff, crosshair.box, -armCenterOffset, 0, armLength, thickness, color);
    drawBar(gl, ff, crosshair.box, armCenterOffset, 0, armLength, thickness, color);

    // Brazo inferior y brazo superior (verticales)
    drawBar(gl, ff, crosshair.box, 0, -armCenterOffset, thickness, armLength, color);
    drawBar(gl, ff, crosshair.box, 0, armCenterOffset, thickness, armLength, color);

    gl.enable(gl.DEPTH_TEST);
}

