class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /**
   *
   */
  constructor(canvas: HTMLCanvasElement) {
    if (!canvas) {
      throw new Error('canvas is null');
    }
    this.canvas = canvas;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error('2D rendering context is not supported');
    }

    this.ctx = ctx;
  }

  public get Context() {
    return this.ctx;
  }

  public clear(color: string) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  public get size() {
    return {
      w: this.canvas.width,
      h: this.canvas.height,
    };
  }

  public resize(w: number, h: number) {
    // update the actual bitmap resolution
    this.canvas.width = w;
    this.canvas.height = h;

    // update CSS display size to match
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }
}

export default Renderer;