# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Pausa** y **Game Over** con opción de reinicio.
- **Hold** (`C` o `Shift`): guarda la pieza actual y recupérala después. Solo se puede usar una vez por pieza; el panel se atenúa mientras está bloqueado.
- **Combos y bonus**: limpiar líneas en piezas consecutivas multiplica la puntuación (×1, ×2, ×3…). **T-spin** (regla de las 3 esquinas) sustituye la tabla de líneas por 400 / 800 / 1200 / 1600 × nivel. **B2B** (Tetris o T-spin con línea seguidos) multiplica por ×1,5. **Perfect Clear** (tablero vacío) suma 2000 × nivel. Los avisos aparecen sobre el tablero, las filas limpiadas parpadean y hay efectos de sonido (`M` los silencia).
- **Habilidades** (`E`): cada línea llena la barra de energía (12 % por línea). Con la barra completa, `E` abre un menú (el juego se pausa) y eliges una habilidad con `1`–`5`; se gasta toda la energía:
  1. **Próximas 5**: muestra las siguientes 5 piezas (las 4 de después de `NEXT` aparecen en un panel a la izquierda).
  2. **Cambiar pieza**: sustituye la pieza actual por otra estándar al azar.
  3. **Tiempo lento**: la caída automática va 3 veces más lenta durante 10 s.
  4. **Deshacer**: devuelve la última pieza fijada (con tablero, puntos y líneas). No disponible si no hay nada que deshacer.
  5. **Hold extra**: permite usar la reserva aunque ya la hayas usado con esta pieza.
- **Modos de juego** (selector `MODO`, reinicia la partida): Clásico, **Contrarreloj** (40 líneas en 2:00), **Basura** (sobrevive 2:00 con una fila de basura cada 10 s), **Bloques fijos** (20 líneas con el tablero ya lleno), **Invisibles** (10 líneas; las piezas se ocultan al fijarse pero siguen estorbando) y **Rotación inversa** (30 líneas; desde el nivel 2 la rotación es antihoraria).
- **Piezas no estándar**: con un 10 % de probabilidad aparece una pieza especial en lugar de una estándar:
  - Pentominós de 5 bloques: **+**, **U** e **Y**.
  - **3×3 hueca** (8 bloques con el centro vacío): una pieza de reto.
  - **1×1**: premio garantizado en la siguiente pieza tras limpiar 4 líneas de golpe (Tetris).
- **Power-ups**: cada 5 líneas, la pieza que aparece en `NEXT` es un bloque especial de 1×1 que aplica su efecto al aterrizar:

  | Power-up   | Icono | Efecto                                                                                   |
  | ---------- | ----- | ---------------------------------------------------------------------------------------- |
  | Bomba      | 💣    | Destruye el área 3×3 centrada en el bloque                                               |
  | Rayo       | ↔ / ↕ | Limpia la fila (↔) o la columna (↕) donde aterriza                                       |
  | Tinte      | 🎨    | Convierte en comodines (`?`) todos los bloques del color sobre el que cae                |
  | Gravedad   | ⬇     | Compacta los huecos: todos los bloques caen hasta apoyarse                               |
  | Congelar   | ❄     | Detiene la caída automática durante 5 s (el movimiento manual sigue funcionando)        |

  Los comodines cuentan como bloques normales para completar filas; al limpiar una fila que contiene uno, desaparecen todos los comodines del tablero (+50 puntos cada uno). Bomba y Rayo suman 10 puntos por bloque destruido.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `C` / `Shift` | Hold (reservar / intercambiar pieza) |
| `E`       | Menú de habilidades (con la barra llena) |
| `1`–`5`   | Elegir habilidad en el menú       |
| `P`       | Pausar / reanudar                 |
| `M`       | Silenciar / activar el sonido     |

---

## Cómo funciona

El juego se compone de tres archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel derecho con `SCORE`, `LINES`, `LEVEL`, `COMBO`, la siguiente pieza, el selector de modo, el tema y los controles, y uno izquierdo con `HOLD`, la barra de `ENERGÍA` y las `PRÓXIMAS` piezas reveladas.
- Un overlay para los estados **PAUSA**, **GAME OVER** y victoria, y otro para el menú de habilidades.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–7) que identifica la pieza.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### Flujo del juego

```
init()
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── game.js         # Toda la lógica del Tetris (~300 líneas)
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de colores por tipo de pieza      | 13 colores + comodín  |
| `EXTRA_CHANCE` | Probabilidad de pieza no estándar        | `0.1`                 |
| `POWER_EVERY`  | Líneas entre power-ups                   | `5`                   |
| `ENERGY_PER_LINE` | Energía ganada por línea (de 100)     | `12`                  |
| `MODES`        | Objetivos y reglas de cada modo          | ver `game.js`         |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
