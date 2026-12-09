
export class SpriteRenderer {
  static drawPowerUp(ctx: CanvasRenderingContext2D, x: number, y: number, type: 'P' | 'B' | '1UP', time: number): void {
    ctx.save();
    ctx.translate(x, y);

    const floatY = Math.sin(time * 3) * 4;
    const rotation = Math.sin(time * 1.5) * 0.1;
    ctx.translate(0, floatY);
    ctx.rotate(rotation);

    const configs = {
      P: { main: '#00ffff', glow: 'rgba(0, 255, 255, 0.6)', inner: '#ffffff', symbol: 'P' },
      B: { main: '#ff4444', glow: 'rgba(255, 50, 50, 0.6)', inner: '#ffffff', symbol: 'B' },
      '1UP': { main: '#44ff44', glow: 'rgba(50, 255, 50, 0.6)', inner: '#ffffff', symbol: '1' },
    };
    const c = configs[type];

    // Outer glow
    const glowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
    glowGrad.addColorStop(0, c.glow);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    // Rotating ring
    ctx.strokeStyle = c.main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 16 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();

    // Main body - rounded square with gradient
    const bodyGrad = ctx.createLinearGradient(-14, -14, 14, 14);
    bodyGrad.addColorStop(0, c.main);
    bodyGrad.addColorStop(0.5, c.inner);
    bodyGrad.addColorStop(1, c.main);
    ctx.fillStyle = bodyGrad;
    const r = 14;
    const rad = 4;
    ctx.beginPath();
    ctx.moveTo(-r + rad, -r);
    ctx.lineTo(r - rad, -r);
    ctx.arcTo(r, -r, r, -r + rad, rad);
    ctx.lineTo(r, r - rad);
    ctx.arcTo(r, r, r - rad, r, rad);
    ctx.lineTo(-r + rad, r);
    ctx.arcTo(-r, r, -r, r - rad, rad);
    ctx.lineTo(-r, -r + rad);
    ctx.arcTo(-r, -r, -r + rad, -r, rad);
    ctx.closePath();
    ctx.fill();

    // Inner highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.moveTo(-r + rad + 2, -r + 2);
    ctx.lineTo(r - rad - 2, -r + 2);
    ctx.arcTo(r - 2, -r + 2, r - 2, -r + rad + 2, rad);
    ctx.lineTo(r - 2, -r + rad + 6);
    ctx.lineTo(-r + rad + 2, -r + rad + 6);
    ctx.closePath();
    ctx.fill();

    // Symbol
    ctx.fillStyle = '#000';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.symbol, 0, type === '1UP' ? 1 : 0);
    if (type === '1UP') {
      ctx.font = 'bold 10px monospace';
      ctx.fillText('UP', 0, 10);
    }

    // Hitbox (debug)
    // ctx.strokeStyle = '#fff';
    // ctx.lineWidth = 1;
    // ctx.beginPath();
    // ctx.arc(0, 0, 10, 0, Math.PI * 2);
    // ctx.stroke();

    ctx.restore();
  }
}

export default SpriteRenderer;