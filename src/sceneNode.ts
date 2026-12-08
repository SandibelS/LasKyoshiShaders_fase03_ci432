import { mat4 } from 'gl-matrix';
import { Mesh, drawPart } from './mesh';
import type { Color, FixedFunction } from './vendor/ff/ff';

// Representa un nodo dentro del árbol de escena.
//con esta clase nos permitira crear loos nodos que necesitemos para crear un arbol de escena
export class SceneNode {

    // Transformación del nodo respecto a su padre
    localMatrix = mat4.create();

    // Transformación del nodo respecto al mundo
    worldMatrix = mat4.create();

    // Lista de nodos hijos que dependen de este nodo
    children: SceneNode[] = [];

    // Malla que representa la geometria del nodo
    // Puede ser null si el nodo no tiene geometria
    mesh: Mesh | null = null;

    // Color con el que se dibujara el nodo
    // Inicialmente no tiene un color asignado
    color: Color | null = null;

    // Nombre que permite identificar el nodo
    name: string;

    constructor(name: string) {
        this.name = name;
    }

    // Agrega un nodo como hijo del nodo actual
    addChild(child: SceneNode): void {
        this.children.push(child);
    }

    // Actualiza la transformación global del nodo y posteriormente la de todos sus hijos
    updateWorldMatrix(parentWorldMatrix: mat4 | null = null): void {

        // Si el nodo no tiene padre, su transformación global es igual a su transformación local
        if (parentWorldMatrix === null) {

            mat4.copy(this.worldMatrix, this.localMatrix);

        } else {

            //si tiene padre, combinamos la transformaciónglobal del padre con la transformación local del nodo actual
            mat4.multiply(
                this.worldMatrix,
                parentWorldMatrix,
                this.localMatrix
            );
        }

        //Recorremos todos los hijos del nodo actual
        for (const child of this.children) {

            //Cada hijo recibe nuestra matriz global para calcular su propia transformación
            child.updateWorldMatrix(this.worldMatrix);
        }
    }

    // Dibuja el nodo actual y posteriormente todos sus hijos
    draw(gl: WebGL2RenderingContext, ff: FixedFunction): void {

        // Solo dibujamos el nodo si tiene una malla y un color asignado
        if (this.mesh !== null && this.color !== null) {

            drawPart(
                gl,
                ff,
                this.mesh,
                this.worldMatrix,
                this.color
            );
        }

        // Recorremos los hijos para dibujarlos tambien
        for (const child of this.children) {

            child.draw(gl, ff);
        }
    }
}