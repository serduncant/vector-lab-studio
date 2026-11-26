import type { VectorizationParams } from "./types";

export type PresetId = "illustration" | "photo" | "lineart" | "custom";

const svgo = { cleanupNumericValues: true, mergePaths: true, convertPathData: true };

export const PRESETS: Record<Exclude<PresetId, "custom">, { label: string; description: string; params: VectorizationParams }> = {
  illustration: {
    label: "Ilustración / Logo",
    description: "Regiones planas + fusión de regiones + primitivas. (Centerline/Cutout: pendiente en V1)",
    params: { colors: 12, colorSpace: "oklab", deltaETolerance: 4, segmentation: "trapped-ball", ballRadius: 3, centerline: false, strokeThreshold: 3, simplify: "visvalingam", maxFitError: 1, cornerAngle: 120, detectPrimitives: true, svgo, precision: 2 },
  },
  photo: {
    label: "Fotografía / Retrato",
    description: "Capas apiladas sin huecos, más colores, curvas suaves.",
    params: { colors: 32, colorSpace: "oklab", deltaETolerance: 2, segmentation: "stacked-layers", ballRadius: 2, centerline: false, strokeThreshold: 3, simplify: "rdp", maxFitError: 1.5, cornerAngle: 60, detectPrimitives: false, svgo, precision: 1 },
  },
  lineart: {
    label: "Arte de Línea / Monocromo",
    description: "Binarización a 2 tonos y contornos precisos.",
    params: { colors: 2, colorSpace: "srgb", deltaETolerance: 10, segmentation: "trapped-ball", ballRadius: 2, centerline: false, strokeThreshold: 3, simplify: "rdp", maxFitError: 0.8, cornerAngle: 110, detectPrimitives: true, svgo, precision: 2 },
  },
};
