export type GameState = 
  | 'boot'
  | 'title'
  | 'modeselect'
  | 'playing'
  | 'paused'
  | 'playerdead'
  | 'stageclear'
  | 'gameover';

export interface Vector2 {
  x: number,
  y: number,
};
export interface Rect {
  x: number,
  y: number,
  w: number,
  h: number,
};

export const CANVAS_W = 480;
export const CANVAS_H = 640;
export const FIXED_DT = 1 / 60;
