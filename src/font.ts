// Este archivo define la estructura de datos para las letras
import { Mesh } from './mesh';

// Interface que define las coordenadas UV de un glifo
export interface GlyphUV {
    u0: number;
    v0: number;
    u1: number;
    v1: number;
}

// Interface que define un atlas de fuentes, que contiene la textura y las coordenadas UV de cada glifo
export interface FontAtlas {
    // Textura que contiene todos los glifos
    texture: WebGLTexture;
    // Mapa de glifos a sus coordenadas UV
    glyphs: Map<string, GlyphUV>;
    // Glifo de respaldo para caracteres no encontrados
    fallback: GlyphUV;
}

// Crea un atlas de fuentes a partir de una textura y un arreglo de filas de caracteres
export function buildGridFontAtlas(gl: WebGL2RenderingContext, texture: WebGLTexture, rows: readonly string[]): FontAtlas {
    
    // Creamos un mapa de glifos a sus coordenadas UV
    const glyphs = new Map<string, GlyphUV>();
    const numRows = rows.length;
    const maxCols = Math.max(...rows.map((r) => r.length), 1);

    // Calculamos las coordenadas UV de cada glifo en la cuadrícula
    for (let row = 0; row < numRows; row++) {
        const line = rows[row];
        const vTop = 1 - row / numRows;
        const vBottom = 1 - (row + 1) / numRows;

        for (let col = 0; col < line.length; col++) {
            const ch = line[col];
            if (ch === ' ') continue;

            const u0 = col / maxCols;
            const u1 = (col + 1) / maxCols;

            glyphs.set(ch, {
                u0,
                v0: vBottom,
                u1,
                v1: vTop,
            });
        }
    }

    // Definimos un glifo de respaldo para caracteres no encontrados, usando el carácter ? 
    const fallback: GlyphUV = glyphs.get('?') ?? { u0: 0, v0: 0, u1: 1 / maxCols, v1: 1 / numRows };

    void gl;
    return { texture, glyphs, fallback };
}

//
export function createCharQuad(gl: WebGL2RenderingContext, width: number, height: number, uv: GlyphUV): Mesh {
    
    // Creamos un mesh para un solo carácter, con las dimensiones y coordenadas UV especificadas
    const mesh = new Mesh();

    // Esquinas de un carácter alineadas desde (0, 0) a (width, height)
    const v0 = mesh.vertex(0, 0, 0, 0, 0, 1, uv.u0, uv.v0);
    mesh.vertex(width, 0, 0, 0, 0, 1, uv.u1, uv.v0);
    mesh.vertex(width, height, 0, 0, 0, 1, uv.u1, uv.v1);
    mesh.vertex(0, height, 0, 0, 0, 1, uv.u0, uv.v1);

    mesh.triangle(v0, v0 + 1, v0 + 2);
    mesh.triangle(v0, v0 + 2, v0 + 3);

    mesh.build(gl);
    return mesh;
}