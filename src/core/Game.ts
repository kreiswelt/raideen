import Player from "../entities/Player";
import Input from "./Input";
import Renderer from "./Renderer";
import { FIXED_DT, type GameState } from "./Types";

class Game {
  private readonly renderer: Renderer;
  private readonly input: Input;
  private readonly player: Player;

  private state: GameState = 'playing'; //testing
  private accumulator: number = 0;
  private maxFrameTime = 0.25; // cap delta

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.player = new Player();
  }

  public start() {
    let lastTime = performance.now();

    const loop = (now: number) => {
      // 1. compute seconds since previous time, capped up to Max Frame time
      const frameTime = Math.min((now - lastTime) / 1000, this.maxFrameTime);
      lastTime = now; // update for next frame

      this.accumulator += frameTime;

      // 2. Fixed timestep updates
      while (this.accumulator >= FIXED_DT) {
        this.update(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      // 3. Draw once per rendered frame
      // updating N times then draw once
      this.draw();

      // schedule next frame
      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

  protected update(dt: number) {
    switch (this.state) {
      case 'playing':
        this.player.update(dt, this.input);
        break;
    }
    this.input.endFrame();
  }

  protected draw() {
    this.renderer.clear('#000');
    this.player.draw(this.renderer);
  }
}

export default Game;