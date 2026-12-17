# Fase 3: Partículas (CI4321)

**Equipo:** Las Kyoshi Shaders

**Integrantes:**

- Cristina Gómez
- Sandibel Soares

Juego de práctica de tiro en 3D hecho con WebGL2, TypeScript y FixedFunction. Un tanque (inspirado en la Nación del Fuego) se mueve sobre un campo con obstáculos y columnas, y dispara una bala con trayectoria parabólica contra tres objetivos de piedra. 

## Requisitos

- Node.js 18 o superior
- npm
- Un navegador con soporte para WebGL2 (Chrome, Edge o Firefox)

## Cómo correrlo

1. Instalar las dependencias (solo la primera vez):

   ```bash
   npm install
   ```

2. Iniciar el servidor de desarrollo:

   ```bash
   npm run dev
   ```

3. Abrir `http://localhost:5173` en el navegador.

## Controles

### Controles del juego

| Tecla | Acción |
| --- | --- |
| `W` `S` | Avanzar o retroceder el tanque |
| `A` `D` | Girar el cuerpo del tanque |
| `←` `→` | Girar la torreta |
| `↑` `↓` | Subir o bajar el cañón |
| `1` `2` `3` | Elegir el nivel de fuerza |
| `F` | Cambiar al siguiente nivel de fuerza (1 > 2 > 3 > 1) |
| `C` | Cambiar de cámara |
| `Espacio` | Disparar (si la bala está en la punta del cañón) |
| `R` | Reiniciar escena, objetivos y partículas |

### Controles de prueba de partículas

| Tecla | Acción |
| --- | --- |
| `Z` | Probar ráfaga de disparo (`muzzleFlash`) |
| `X` | Probar ráfaga de estela (`projectileTrail`) |
| `B` | Probar llamarada de fuego ceremonial en columnas (`ceremonialFire`) |
| `V` | Probar fragmentos de piedra y polvo de impacto (`stoneDebris` + `dust`) |

## Sistemas de partículas implementados

Todos usan el mismo motor parametrizable (`src/particles/ParticleSystem.ts`) con *billboards* esféricos renderizados mediante `FixedFunction`:

1. **Ráfaga de disparo (`muzzleFlash`)** — *Ráfagas balísticas y de impulso*: fogonazo/chispas al disparar el cañón.
2. **Estela de proyectil (`projectileTrail`)** — *Estelas, cintas y movimiento anclado*: estela que sigue a la bala durante el vuelo.
3. **Fuego ceremonial (`ceremonialFire`)** — *Fluidos y gases flotantes*: llama continua sobre pebeteros ubicados en las columnas altas y un murito cercano.
4. **Fragmentos y polvo de piedra (`stoneDebris` / `impactDust`)** — *Dinámicas de rociado/impacto y escombros*: se activa al destruir objetivos de piedra o caer al vacío.

## Otros comandos

| Comando | Acción |
| --- | --- |
| `npm run build` | Revisa los tipos con `tsc` y genera `dist/` |
| `npm run preview` | Sirve localmente la carpeta `dist/` ya construida |

## Estructura principal del proyecto

```text
src/main.ts                    bucle principal e inicialización de escena y partículas
src/gameState.ts               estado del juego, eventos y disparadores de partículas
src/renderer.ts                renderizado de escena, pebeteros, HUD y partículas
src/input.ts                   controles del juego y teclas de prueba de partículas
src/obstacles.ts               definición de muros, columnas y colisiones AABB
src/targets.ts                 posición y estado de los objetivos
src/projectile.ts              física parabólica, colisiones y trayectoria
src/particles/ParticleSystem.ts  motor reutilizable de partículas y billboards esféricos
src/particles/effects.ts       configuración de los 4 grupos de partículas y pebeteros
src/vendor/ff/                 FixedFunction del curso (no se modificó)
```
