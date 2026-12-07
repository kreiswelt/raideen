export type GameState = 
  | 'boot'
  | 'title'
  | 'modeselect'
  | 'playing'
  | 'paused'
  | 'playerdead'
  | 'stageclear'
  | 'gameover'
  | 'highscoreentry';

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

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;
export const STRAIGHT_UP = -Math.PI / 2;
export const STRAIGHT_DOWN = Math.PI / 2;

export const toRad = (deg: number) => deg * DEG_TO_RAD;
export const toDeg = (rad: number) => rad * RAD_TO_DEG;