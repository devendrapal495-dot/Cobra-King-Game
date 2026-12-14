import {
  BonusFruit,
  Direction,
  FloatingText,
  GRID_SIZE,
  Particle,
  Point,
  WallMode,
} from './types';

interface RenderBoardOptions {
  ctx: CanvasRenderingContext2D;
  boardPx: number;
  snake: Point[];
  prevSnake: Point[];
  tickProgress: number;
  direction: Direction;
  food: Point;
  bonusFruit: BonusFruit | null;
  particles: Particle[];
  floatingTexts: FloatingText[];
  wallMode: WallMode;
  now: number;
  isGameOver: boolean;
  reducedMotion: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function interpolatePoint(prev: Point, curr: Point, t: number): Point {
  const dx = curr.x - prev.x;
  const dy = curr.y - prev.y;
  // Skip interpolation across wrap-around jumps
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
    return curr;
  }
  return {
    x: prev.x + dx * t,
    y: prev.y + dy * t,
  };
}

export function renderGameBoard({
  ctx,
  boardPx,
  snake,
  prevSnake,
  tickProgress,
  direction,
  food,
  bonusFruit,
  particles,
  floatingTexts,
  wallMode,
  now,
  isGameOver,
  reducedMotion,
}: RenderBoardOptions) {
  const cell = boardPx / GRID_SIZE;
  const interp = reducedMotion ? 1 : Math.max(0, Math.min(1, tickProgress));

  // 1. Arena Background (deep botanical slate felt)
  ctx.fillStyle = '#121E1A';
  ctx.fillRect(0, 0, boardPx, boardPx);

  // Subtle checkerboard texture for spatial clarity without visual clutter
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if ((x + y) % 2 === 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  // Hairline inner perimeter cue depending on wall mode
  if (wallMode === 'wrap') {
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(2, 2, boardPx - 4, boardPx - 4);
    ctx.restore();
  } else {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, boardPx - 2, boardPx - 2);
  }

  // 2. Orchard Apple (Primary Food)
  {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(now * 0.006) * 0.055;
    const cx = (food.x + 0.5) * cell;
    const cy = (food.y + 0.5) * cell;
    const r = cell * 0.34 * pulse;

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.85, r * 0.72, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apple body
    const grad = ctx.createRadialGradient(
      cx - r * 0.3,
      cy - r * 0.3,
      r * 0.1,
      cx,
      cy,
      r
    );
    grad.addColorStop(0, '#FB7185');
    grad.addColorStop(0.55, '#E11D48');
    grad.addColorStop(1, '#9F1239');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.32, cy - r * 0.32, r * 0.22, r * 0.13, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // Leaf
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.28, cy - r * 0.86, r * 0.3, r * 0.14, -Math.PI / 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Golden Bonus Fruit (with radial countdown arc)
  if (bonusFruit) {
    const remaining = Math.max(0, bonusFruit.expiresAt - now);
    const ratio = remaining / bonusFruit.durationMs;
    const cx = (bonusFruit.pos.x + 0.5) * cell;
    const cy = (bonusFruit.pos.y + 0.5) * cell;
    const bob = reducedMotion ? 0 : Math.sin(now * 0.009) * (cell * 0.05);
    const r = cell * 0.33;

    // Countdown arc ring
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      cell * 0.44,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * ratio
    );
    ctx.stroke();

    // Diamond/Starfruit body
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(Math.PI / 4);
    const goldGrad = ctx.createLinearGradient(-r, -r, r, r);
    goldGrad.addColorStop(0, '#FDE68A');
    goldGrad.addColorStop(0.5, '#F59E0B');
    goldGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = goldGrad;
    drawRoundedRect(ctx, -r * 0.72, -r * 0.72, r * 1.44, r * 1.44, r * 0.32);
    ctx.fill();
    ctx.restore();
  }

  // 4. Snake Segments (draw tail-to-head so head sits cleanly on top)
  const total = snake.length;
  for (let i = total - 1; i >= 0; i--) {
    const curr = snake[i];
    const prev = prevSnake[i] ?? curr;
    const pos = interp < 1 ? interpolatePoint(prev, curr, interp) : curr;

    const progress = total > 1 ? i / (total - 1) : 0; // 0 = head, 1 = tail
    const inset = cell * (0.07 + progress * 0.09);
    const x = pos.x * cell + inset;
    const y = pos.y * cell + inset;
    const size = cell - inset * 2;
    const radius = i === 0 ? size * 0.36 : size * 0.3;

    // Botanical emerald gradient along the body
    if (isGameOver && i === 0) {
      ctx.fillStyle = '#FB7185';
    } else if (i === 0) {
      ctx.fillStyle = '#34D399';
    } else {
      const rCol = Math.round(16 + (1 - progress) * 20);
      const gCol = Math.round(118 + (1 - progress) * 76);
      const bCol = Math.round(86 + (1 - progress) * 48);
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
    }

    drawRoundedRect(ctx, x, y, size, size, radius);
    ctx.fill();

    // Subtle dorsal scale highlight on body segments
    if (i > 0 && i % 2 === 1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      drawRoundedRect(
        ctx,
        x + size * 0.24,
        y + size * 0.24,
        size * 0.52,
        size * 0.52,
        radius * 0.5
      );
      ctx.fill();
    }

    // Head details: directional eyes
    if (i === 0) {
      const headCx = x + size / 2;
      const headCy = y + size / 2;
      const eyeOffsetForward = size * 0.18;
      const eyeOffsetSide = size * 0.22;
      const eyeRadius = Math.max(2.1, size * 0.13);

      let e1x = headCx;
      let e1y = headCy;
      let e2x = headCx;
      let e2y = headCy;
      let pupilDx = 0;
      let pupilDy = 0;

      if (direction === 'RIGHT') {
        e1x = headCx + eyeOffsetForward;
        e1y = headCy - eyeOffsetSide;
        e2x = headCx + eyeOffsetForward;
        e2y = headCy + eyeOffsetSide;
        pupilDx = eyeRadius * 0.28;
      } else if (direction === 'LEFT') {
        e1x = headCx - eyeOffsetForward;
        e1y = headCy - eyeOffsetSide;
        e2x = headCx - eyeOffsetForward;
        e2y = headCy + eyeOffsetSide;
        pupilDx = -eyeRadius * 0.28;
      } else if (direction === 'UP') {
        e1x = headCx - eyeOffsetSide;
        e1y = headCy - eyeOffsetForward;
        e2x = headCx + eyeOffsetSide;
        e2y = headCy - eyeOffsetForward;
        pupilDy = -eyeRadius * 0.28;
      } else {
        e1x = headCx - eyeOffsetSide;
        e1y = headCy + eyeOffsetForward;
        e2x = headCx + eyeOffsetSide;
        e2y = headCy + eyeOffsetForward;
        pupilDy = eyeRadius * 0.28;
      }

      // Sclera
      ctx.fillStyle = '#ECFDF5';
      ctx.beginPath();
      ctx.arc(e1x, e1y, eyeRadius, 0, Math.PI * 2);
      ctx.arc(e2x, e2y, eyeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Pupils (or X eyes on game over)
      if (isGameOver) {
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        const cr = eyeRadius * 0.65;
        [
          [e1x, e1y],
          [e2x, e2y],
        ].forEach(([ex, ey]) => {
          ctx.beginPath();
          ctx.moveTo(ex - cr, ey - cr);
          ctx.lineTo(ex + cr, ey + cr);
          ctx.moveTo(ex + cr, ey - cr);
          ctx.lineTo(ex - cr, ey + cr);
          ctx.stroke();
        });
      } else {
        ctx.fillStyle = '#062016';
        ctx.beginPath();
        ctx.arc(e1x + pupilDx, e1y + pupilDy, eyeRadius * 0.56, 0, Math.PI * 2);
        ctx.arc(e2x + pupilDx, e2y + pupilDy, eyeRadius * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Eat Particles
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * cell, p.y * cell, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 6. Floating Score Callouts
  for (const ft of floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    const rise = (1 - alpha) * cell * 0.7;
    ctx.globalAlpha = alpha;
    ctx.font = `600 ${Math.max(12, Math.round(cell * 0.48))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x * cell, ft.y * cell - rise);
  }
  ctx.globalAlpha = 1;
}
