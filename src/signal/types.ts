export interface Color {
  r: number;
  g: number;
  b: number;
}

export interface ColorSample {
  time: number;
  regions: Color[];
}
