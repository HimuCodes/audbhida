import type { Point3, Projection, SolidPaths } from './iso-kit.ts';
export interface Frame { o: Point3; a: Point3; u: Point3; v: Point3; }
export function frameAlong(origin: Point3, axis: Point3): Frame;
export function lathe(profile: number[][], frame: Frame, projection: Projection, options?: { steps?: number; bevel?: number; hole?: number[] | null; smooth?: boolean }): SolidPaths;
