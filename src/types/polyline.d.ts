declare module 'polyline' {
  export function decode(polyline: string): [number, number][];
  export function encode(points: [number, number][]): string;
}
