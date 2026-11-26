# Vector Lab Studio

Actúa como Arquitecto Principal de Software Frontend y Diseñador UX/UI para construir la aplicación web profesional "VECTOR LAB" (un estudio client-side de vectorización raster a SVG de alta precisión).

### PRINCIPIOS DE ARQUITECTURA TÉCNICA
1. 100% Client-Side / Local: Sin servicios en la nube, sin APIs comerciales, sin procesamiento en servidor.
2. Arquitectura de Abstracción Decoupled Engine: Toda la lógica de vectorización debe ser invocada a través de un contrato estricto de interfaz TypeScript (`VectorizationPipeline`). En la V1 de Lovable, este contrato responderá mediante un procesador local síncrono/asíncrono en Canvas/Worker (`localPipelineStub.ts`) que genera trazados reales SVG basados en umbrales de contorno y cuantización de píxeles, dejando los puntos de entrada (Hooks y Workers) con la firma exacta para sustituir la implementación por módulos WebAssembly (Potrace C-WASM, VTracer Rust-WASM, Trazor Boundary Graph) y WebGPU (ONNX Runtime Web) en Antigravity IDE sin alterar la UI.

---

### 1. DISEÑO VISUAL Y ESTILOS UI
- Tema: Dark Mode nativo profesional pro-grade (`bg-neutral-950`, paneles `bg-neutral-900`, bordes `border-neutral-800`).
- Colores de Acento: Indigo/Violeta (`indigo-500`) para acciones ejecutivas y controles; Verde Esmeralda (`emerald-400`) para métricas ΔE, tiempo de procesamiento y estado local; Carmesí/Ámbar (`rose-500`/`amber-500`) para mapa de calor de errores ΔE.
- Tipografía: Sans-serif limpia (Inter/System) para la UI, y Monospace (`font-mono` / JetBrains Mono) para la barra de estado, coordenadas, nodos y código SVG.

---

### 2. DISTRIBUCIÓN DE LA INTERFAZ Y COMPONENTES

1. HEADER SUPERIOR (`Header.tsx`):
   - Logotipo VECTOR LAB con distintivo "Client-Side Engine".
   - Selector desplegable de Presets Algorítmicos:
     - Ilustración / Logo (Modo Híbrido: Trapped-Ball + Centerline + Cutout)
     - Fotografía / Retrato (Modo Capas Apiladas / VTracer)
     - Arte de Línea / Monocromo (Modo Binario / Potrace)
     - Personalizado
   - Botón "Vectorizar" en Indigo con indicador de carga / progreso.
   - Botón "Exportar SVG" con menú desplegable (SVG Optimizado, SVG Crudo, DXF, PNG).

2. PANEL LATERAL IZQUIERDO DE CONFIGURACIÓN (`Sidebar.tsx` - 360px):
   - Pestañas organizadas por etapas algorítmicas desacopladas:
     - Pestaña 1: Color & Oklch+ (Slider de colores 2-64, Toggle Oklch+ vs sRGB, Slider de Tolerancia ΔE Oklab 0.5-20.0).
     - Pestaña 2: Segmentación & Estructura (Selector de algoritmo: Trapped-Ball, Stacked Layers, MobileSAM WebGPU; Slider de radio de balón R 1-25px; Toggle de Centerline/Eje Central; Slider umbral de grosor de trazo).
     - Pestaña 3: Curvas & Geometría (Selector de simplificación: Visvalingam-Whyatt vs RDP; Slider error máx Schneider 0.1-5.0px; Slider de ángulo de esquina α_max 0-180°; Toggle reconocimiento de primitivas canónicas Fitzgibbon circle/ellipse).
     - Pestaña 4: Post-Procesado & SVGO (Toggles SVGO: cleanupNumericValues, mergePaths, convertPathData; Slider de precisión decimal 0-4).

3. ESTUDIO CANVAS CENTRAL (`CanvasStudio.tsx`):
   - Lienzo interactivo con Pan & Zoom fluido (10% a 3200%) mediante rueda de ratón y arrastre.
   - Barra de herramientas flotante superior para conmutar visores:
     - Split View: Cortina vertical interactiva antes/después (Original vs SVG).
     - Side-by-Side: Vista paralela doble sincronizada.
     - Ghost Overlay: Superposición del SVG sobre la imagen raster con slider de opacidad.
     - ΔE Heatmap: Mapa de calor visual que pinta las desviaciones de color en espacio Oklab.
     - Node Inspector: Toggle para visualizar anclas y tiradores Bézier sobre los caminos SVG.
   - Dropzone / Estado Vacío: Carga drag-and-drop o pegado de imágenes (PNG, JPG, WebP), más una Galería de Muestras con 4 imágenes predeterminadas (Logo Multicolor, Ilustración, Retrato y Boceto a tinta).

4. BARRA DE ESTADO INFERIOR (`StatusBar.tsx`):
   - Métricas en tiempo real: Mean ΔE Oklab, Cantidad de Rutas (<path>), Conteo de Nodos, Primitivas detectadas, Tamaño SVG en KB (con % de compresión) y Tiempo de Ejecución en ms.

---

### 3. ARQUITECTURA DE ARCHIVOS Y ESTADO (Zustand)

Estructura modular en `/src`:
src/
├── components/
│   ├── layout/        # Header, Sidebar, StatusBar
│   ├── canvas/        # CanvasStudio, SplitViewer, HeatmapViewer, NodeInspector
│   ├── controls/      # ColorControls, SegmentControls, CurveControls, SvgoControls, PresetSelector
│   └── ui/            # Primitivas Radix / Shadcn UI
├── hooks/             # useVectorization, useCanvasTransform, useDeltaE
├── lib/
│   ├── engine/
│   │   ├── types.ts              # Interfaces estrictas (VectorizationParams, VectorizationResult, SVGPath)
│   │   ├── pipeline.ts           # Interfaz abstracta VectorizationPipeline
│   │   ├── localPipelineStub.ts  # Implementación funcional client-side basada en Canvas API
│   │   └── workerBridge.ts       # Bridge preparado para recibir Web Workers / WASM
│   ├── color/
│   │   └── oklabMath.ts          # Conversión RGB <-> Oklab / Oklch y distancia ΔE
│   └── svg/
│       └── svgoRunner.ts         # Wrapper de optimización de código SVG
├── store/
│   └── vectorStore.ts            # Zustand store para estado global, parámetros y resultados
├── App.tsx
└── main.tsx

---

### INSTRUCCIONES COMPLEMENTARIAS DE INGENIERÍA — VECTOR LAB

Antes de construir la aplicación, respeta las siguientes decisiones:

### 1. RECONSTRUCCIÓN ESTRUCTURAL
La aplicación no debe limitar su arquitectura a la cuantización de colores y al trazado convencional de contornos.
Debemos preparar módulos independientes para desarrollar posteriormente:
- Extracción de trazos continuos (Stroke Extraction).
- Segmentación y agrupación de regiones (Region Merging).
- Reconstrucción de formas (Shape Reconstruction).
- Extracción de líneas centrales (Centerline Extraction).
- Ajuste de curvas Bézier (Curve Fitting).
- Preservación topológica.
El objetivo es reconstruir elementos gráficos coherentes, no simplemente perseguir variaciones de píxeles.

### 2. MOTOR INICIAL
El procesador inicial debe producir resultados SVG auténticos y descargables.
Si utiliza cuantización y detección de contornos, identifica claramente esas limitaciones.
No presentes esta primera implementación como un sistema de reconstrucción semántica ya terminado.
Mantén el contrato VectorizationPipeline preparado para sustituir el motor por implementaciones WASM y otros módulos locales.

### 3. GEOMETRÍA
Implementa una arquitectura preparada para simplificación RDP o Visvalingam-Whyatt, ajuste de curvas mediante Schneider y reconocimiento de primitivas geométricas.
Evita que la reducción de nodos destruya esquinas, contornos o detalles.
El conteo de nodos debe calcularse sobre los trazados SVG reales.

### 4. PROCESAMIENTO
Las tareas pesadas deben poder ejecutarse mediante Web Workers.
No bloquees la interfaz durante la vectorización.
El procesamiento debe permanecer local y no realizar solicitudes a servicios externos.

### 5. MÉTRICAS
Las métricas deben corresponder a resultados reales.
No inventes valores de precisión, ΔE, cantidad de nodos o tiempo de procesamiento.
El error ΔE debe calcularse mediante una comparación válida entre la imagen original y una representación rasterizada del SVG, con dimensiones y alineación equivalentes.

### 6. EXPORTACIÓN
Prioriza SVG editable y optimizado.
No incluyas opciones de exportación que todavía no estén implementadas.
La optimización SVG debe conservar la geometría y apariencia del resultado.

### 7. DESARROLLO MODULAR
No concentres toda la lógica en App.tsx.
Separa interfaz, procesamiento, geometría, color, optimización y exportación.
Documenta las interfaces de los motores para facilitar la continuación del proyecto en Antigravity IDE.
Construye una primera versión funcional, no una demostración visual con controles ficticios.

### REQUISITOS DE ENTREGABLE
Construye la SPA completa en React 19, TypeScript, Tailwind CSS, Lucide Icons y Zustand. Garantiza que todos los botones, sliders, pestañas, dropzone, visores de comparación y métricas funcionen de forma reactiva y fluida.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2969ec7d-2e48-4a56-8c5f-3a95cca53da8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
