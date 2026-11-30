import Game from './core/Game';
import './style.css'

const canvas = document.getElementById('game') as HTMLCanvasElement;
const game = new Game(canvas);

game.start();