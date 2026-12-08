// En este archivo definimos los obstaculos del juego
// Lo usamos tanto para la geometría 3D/texturas como para las colisiones AABB

// Interface que define un obstaculo
export interface ObstacleDef {

    id: string;
    // Centro de la caja en coordenadas del mundo: [x, y, z] 
    center: readonly [number, number, number];
    // Semidimensiones [hx, hy, hz] es decir mitad del ancho, alto y profund
    halfExtents: readonly [number, number, number];

    // Estos son datos por si hacemos que el obstaculo se pueda destruir
    destructible?: boolean;
    alive?: boolean;

}

// Lista unica de obstaculos compartida entre geometria 3D/texturas y colisiones AABB. 
export const OBSTACLES: ObstacleDef[] = [

   // =========================================================================
    // MURO PERIMETRAL ALTO Y FINO 
    // =========================================================================

    // Borde norte / fondo 
    {
        id: 'perimetro_norte_izq',
        center: [-12.25, 1.55, -29.75],
        halfExtents: [7.75, 1.55, 0.25],
        destructible: false,
        alive: true,
    },
    {
        id: 'perimetro_norte_der',
        center: [12.25, 1.55, -29.75],
        halfExtents: [7.75, 1.55, 0.25],
        destructible: false,
        alive: true,
    },

    // Borde sur / frente 
    {
        id: 'perimetro_sur_completo',
        center: [0.0, 1.5, 29.75],
        halfExtents: [20.0, 1.5, 0.25],
        destructible: false,
        alive: true,
    },

    // Borde oeste / izquierda 
    {
        id: 'perimetro_oeste_1',
        center: [-19.75, 1.55, -23.6],
        halfExtents: [0.25, 1.55, 5.9],
        destructible: false,
        alive: true,
    },
    {
        id: 'perimetro_oeste_2',
        center: [-19.75, 1.55, -11.8],
        halfExtents: [0.25, 1.55, 5.9],
        destructible: false,
        alive: true,
    },
    {
        id: 'perimetro_oeste_3',
        center: [-19.75, 1.55, 0.0],
        halfExtents: [0.25, 1.55, 5.9],
        destructible: false,
        alive: true,
    },
    {
        id: 'perimetro_oeste_4',
        center: [-19.75, 1.55, 11.8],
        halfExtents: [0.25, 1.55, 5.9],
        destructible: false,
        alive: true,
    },
    {
        id: 'perimetro_oeste_5',
        center: [-19.75, 1.55, 23.6],
        halfExtents: [0.25, 1.55, 5.9],
        destructible: false,
        alive: true,
    },

    // Borde este / derecha 
    {
        id: 'perimetro_este_norte',
        center: [19.75, 1.55, -12.75],
        halfExtents: [0.25, 1.55, 16.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'perimetro_este_sur',
        center: [19.75, 1.55, 21.25],
        halfExtents: [0.25, 1.55, 8.25],
        destructible: false,
        alive: true,
    },

    // =========================================================================
    // COLUMNAS MUY ALTAS + PARES 
    // =========================================================================
    {
        id: 'col_esq_del_izq_alta',
        center: [-16.5, 3.6, 23.5],
        halfExtents: [0.75, 3.6, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_esq_del_izq_baja',
        center: [-16.5, 2.3, 19.8],
        halfExtents: [0.75, 2.3, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_esq_del_der_alta',
        center: [16.5, 3.7, 23.5],
        halfExtents: [0.75, 3.7, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_esq_del_der_baja',
        center: [16.5, 2.35, 19.8],
        halfExtents: [0.75, 2.35, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_esq_tra_izq_alta',
        center: [-16.5, 4.0, -24.5],
        halfExtents: [0.8, 4.0, 0.8],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_esq_tra_izq_baja',
        center: [-16.5, 2.55, -20.5],
        halfExtents: [0.8, 2.55, 0.8],
        destructible: true,
        alive: true,
    },
    {
        id: 'col_esq_tra_der_alta',
        center: [16.5, 3.9, -24.5],
        halfExtents: [0.8, 3.9, 0.8],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_esq_tra_der_baja',
        center: [16.5, 2.5, -20.5],
        halfExtents: [0.8, 2.5, 0.8],
        destructible: true,
        alive: true,
    },
    {
        id: 'col_media_izq_alta',
        center: [-12.5, 3.5, -13.5],
        halfExtents: [0.7, 3.5, 0.7],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_media_izq_baja',
        center: [-12.5, 2.2, -10.2],
        halfExtents: [0.7, 2.2, 0.7],
        destructible: true,
        alive: true,
    },
    {
        id: 'col_media_der_alta',
        center: [12.5, 3.6, -8.0],
        halfExtents: [0.7, 3.6, 0.7],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_media_der_baja',
        center: [12.5, 2.25, -4.7],
        halfExtents: [0.7, 2.25, 0.7],
        destructible: true,
        alive: true,
    },
    {
        id: 'col_fondo_izq_alta',
        center: [-4.2, 3.8, -23.0],
        halfExtents: [0.75, 3.8, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_fondo_izq_baja',
        center: [-4.2, 2.4, -19.5],
        halfExtents: [0.75, 2.4, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_fondo_der_alta',
        center: [4.2, 3.75, -23.0],
        halfExtents: [0.75, 3.75, 0.75],
        destructible: false,
        alive: true,
    },
    {
        id: 'col_fondo_der_baja',
        center: [4.2, 2.35, -19.5],
        halfExtents: [0.75, 2.35, 0.75],
        destructible: false,
        alive: true,
    },

    // =========================================================================
    // EMI-LABERINTOS CONECTADOS 
    // =========================================================================
    {
        id: 'lab1_muro_norte',
        center: [-8.0, 0.85, -7.5],
        halfExtents: [2.5, 0.85, 0.5],
        destructible: false,
        alive: true,
    },
    {
        id: 'lab1_brazo_sur',
        center: [-10.0, 0.85, -10.0],
        halfExtents: [0.5, 0.85, 2.0],
        destructible: false,
        alive: true,
    },
    {
        id: 'lab1_muro_interno',
        center: [-7.0, 0.85, -11.5],
        halfExtents: [1.5, 0.85, 0.5],
        destructible: true,
        alive: true,
    },
    {
        id: 'lab2_muro_frontal',
        center: [8.0, 0.9, -15.5],
        halfExtents: [2.5, 0.9, 0.5],
        destructible: false,
        alive: true,
    },
    {
        id: 'lab2_pared_lateral',
        center: [10.0, 0.9, -18.5],
        halfExtents: [0.5, 0.9, 2.5],
        destructible: false,
        alive: true,
    },
    {
        id: 'lab2_muro_trasero',
        center: [7.0, 0.9, -20.5],
        halfExtents: [1.5, 0.9, 0.5],
        destructible: true,
        alive: true,
    },

    // =========================================================================
    // MURITOS REPARTIDOS POR TODO EL PLANO
    // =========================================================================
    {
        id: 'murito_frente_izq',
        center: [-9.0, 0.75, 11.0],
        halfExtents: [3.2, 0.75, 0.55],
        destructible: false,
        alive: true,
    },
    {
        id: 'murito_frente_der',
        center: [9.0, 0.75, 11.0],
        halfExtents: [3.2, 0.75, 0.55],
        destructible: false,
        alive: true,
    },
    {
        id: 'murito_frente_bajo_izq',
        center: [-5.5, 0.65, 4.5],
        halfExtents: [2.2, 0.65, 0.5],
        destructible: true,
        alive: true,
    },
    {
        id: 'murito_frente_bajo_der',
        center: [5.5, 0.65, 4.5],
        halfExtents: [2.2, 0.65, 0.5],
        destructible: true,
        alive: true,
    },
    {
        id: 'murito_centro_cerca',
        center: [0.0, 0.75, -5.5],
        halfExtents: [2.6, 0.75, 0.55],
        destructible: true,
        alive: true,
    },
    {
        id: 'murito_centro_lejos',
        center: [0.0, 0.95, -19.5],
        halfExtents: [3.6, 0.95, 0.6],
        destructible: false,
        alive: true,
    },
    {
        id: 'murito_lateral_izq_bajo',
        center: [-13.5, 0.8, -2.0],
        halfExtents: [0.55, 0.8, 3.0],
        destructible: false,
        alive: true,
    },
    {
        id: 'murito_lateral_der_bajo',
        center: [13.5, 0.8, -2.0],
        halfExtents: [0.55, 0.8, 3.0],
        destructible: false,
        alive: true,
    },
    {
        id: 'murito_fondo_izq',
        center: [-8.5, 1.0, -25.0],
        halfExtents: [3.0, 1.0, 0.6],
        destructible: false,
        alive: true,
    },
    {
        id: 'murito_fondo_der',
        center: [8.5, 1.0, -25.0],
        halfExtents: [3.0, 1.0, 0.6],
        destructible: true,
        alive: true,
    },
    {
        id: 'murito_fondo_centro',
        center: [0.0, 0.8, -27.5],
        halfExtents: [4.2, 0.8, 0.55],
        destructible: true,
        alive: true,
    },
];