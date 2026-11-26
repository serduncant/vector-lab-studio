/**
 * Geometry-preserving SVG optimizer (SVGO-equivalent passes implemented natively so it
 * runs in the browser with no Node dependencies). Works on the structured result, so
 * it never re-parses or distorts geometry beyond the chosen decimal precision.
 */
import type { SvgoOptions, VectorizationResult } from "../engine/types";
import { buildSvg } from "./serialize";

export function buildRawSvg(result: VectorizationResult) {
  return buildSvg(result, {
    precision: 3, stripZeros: false, relative: false, merge: false,
    comment: `VECTOR LAB · ${result.engine.name} · ${result.paths.length} regions`,
  });
}

export function optimizeSvg(result: VectorizationResult, opts: SvgoOptions & { precision: number }) {
  return buildSvg(result, {
    precision: opts.cleanupNumericValues ? opts.precision : null,
    stripZeros: opts.cleanupNumericValues,
    relative: opts.convertPathData,
    merge: opts.mergePaths,
  });
}
