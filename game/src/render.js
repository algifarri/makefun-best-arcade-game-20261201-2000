// VOIDBLOOM — every pixel: the reef backdrop, the thorns, the ship, the
// particles, and the HUD the bounty asks for: score on top, ships in a
// corner, the wave number, and a game over with the final score.
import { CFG } from './config.js';
import { KIND_COLOR } from './world.js';

function polygon(ctx, x, y, r, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBackground(ctx, state, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, '#0b0620');
  g.addColorStop(0.55, '#12082e');
  g.addColorStop(1, '#060312');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Two slow nebula blooms, drawn additively so the reef feels deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const nebulae = [
    { x: 260, y: 200, r: 320, color: 'rgba(88, 40, 180, 0.20)' },
    { x: 1020, y: 520, r: 360, color: 'rgba(20, 120, 160, 0.16)' },
    { x: 760, y: 120, r: 240, color: 'rgba(190, 40, 120, 0.12)' },
  ];
  for (const n of nebulae) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  ctx.restore();

  for (const s of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * s.speed + s.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // A faint reef floor: dotted bloom-coral along the bottom edge.
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let x = 30; x < CFG.W; x += 74) {
    const h = 14 + 10 * Math.sin(x * 0.05 + 2);
    ctx.strokeStyle = '#2c1a5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, CFG.H);
    ctx.quadraticCurveTo(x + 8, CFG.H - h, x + 16, CFG.H - h - 6);
    ctx.stroke();
    ctx.fillStyle = '#ff4fd8';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(x + 16, CFG.H - h - 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
  }
  ctx.restore();
}

function drawShip(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Engine flame.
  const flame = 10 + 6 * Math.sin(time * 30);
  ctx.rotate(p.aim);
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-12, 5);
  ctx.lineTo(-12 - flame, 0);
  ctx.lineTo(-12, -5);
  ctx.closePath();
  ctx.fill();
  // Hull: a swept dart in bloom-white with a cyan edge.
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff4fd8';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-p.aim);
  // Dash ring while the burst lasts.
  if (p.dashTime > 0) {
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A faint shield while invulnerable.
  if (p.invuln > 0) {
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx, e) {
  const color = KIND_COLOR[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  if (e.kind === 'drifter') {
    polygon(ctx, 0, 0, e.r, 3, e.angle);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b0620';
    polygon(ctx, 0, 0, e.r * 0.45, 3, e.angle);
    ctx.fill();
  } else if (e.kind === 'dart') {
    const flashing = e.state === 'aim' && Math.floor(e.t * 14) % 2 === 0;
    ctx.rotate(e.angle);
    ctx.fillStyle = flashing ? '#ffffff' : color;
    ctx.beginPath();
    ctx.moveTo(e.r + 6, 0);
    ctx.lineTo(0, e.r * 0.7);
    ctx.lineTo(-e.r - 6, 0);
    ctx.lineTo(0, -e.r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === 'splitter') {
    polygon(ctx, 0, 0, e.r, 6, e.angle);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    polygon(ctx, 0, 0, e.r * 0.34, 6, -e.angle);
    ctx.fill();
  } else if (e.kind === 'shard') {
    polygon(ctx, 0, 0, e.r, 3, e.angle);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    polygon(ctx, 0, 0, e.r, 5, e.angle);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b0620';
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // A hit-point tick for the tough kinds.
  if ((e.kind === 'splitter' || e.kind === 'weaver') && e.hp < 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < e.hp; i += 1) ctx.fillRect(e.x - 10 + i * 10, e.y - e.r - 12, 8, 3);
  }
}

function drawPickups(ctx, state, time) {
  for (const pk of state.pickups) {
    const bob = Math.sin(time * 4 + pk.t * 2) * 3;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    if (pk.kind === 'pollen') {
      ctx.shadowColor = '#ffe14d';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff7c0';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (pk.kind === 'heart') {
      ctx.shadowColor = '#ff7aa8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ff7aa8';
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-11, -3, -7, -11, 0, -5);
      ctx.bezierCurveTo(7, -11, 11, -3, 0, 7);
      ctx.fill();
    } else {
      ctx.shadowColor = '#7df9ff';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#7df9ff';
      polygon(ctx, 0, 0, 11, 5, time * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      polygon(ctx, 0, 0, 5, 5, time * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#eafcff';
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-8, 7);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, -7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(6, 3, 18, 0.72)';
  ctx.fillRect(0, 0, CFG.W, CFG.HUD_H);
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, CFG.HUD_H + 0.5);
  ctx.lineTo(CFG.W, CFG.HUD_H + 0.5);
  ctx.stroke();

  // Lives / ships, top-left corner.
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SHIPS', 20, 26);
  for (let i = 0; i < state.lives; i += 1) drawShipIcon(ctx, 96 + i * 30, 20, 0.9);
  for (let i = state.lives; i < CFG.MAX_LIVES; i += 1) {
    ctx.globalAlpha = 0.22;
    drawShipIcon(ctx, 96 + i * 30, 20, 0.9);
    ctx.globalAlpha = 1;
  }

  // Score, top centre — the biggest number on the screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCORE', CFG.W / 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), CFG.W / 2, 56);

  // Combo, under the score while it lives.
  if (state.combo >= 2) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${Math.max(2, state.combo)}`, CFG.W / 2, 82);
    const w = 90 * (state.comboTimer / CFG.COMBO_WINDOW);
    ctx.fillStyle = 'rgba(255, 225, 77, 0.35)';
    ctx.fillRect(CFG.W / 2 - 45, 88, 90, 4);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(CFG.W / 2 - 45, 88, w, 4);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('WAVE', CFG.W - 20, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(Math.max(1, state.wave)), CFG.W - 20, 56);

  // Dash cooldown, bottom-left.
  const p = state.player;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('DASH', 20, CFG.H - 34);
  const dashFrac = 1 - p.dashCd / CFG.DASH_COOLDOWN;
  ctx.fillStyle = 'rgba(125, 249, 255, 0.25)';
  ctx.fillRect(20, CFG.H - 28, 110, 6);
  ctx.fillStyle = dashFrac >= 1 ? '#7df9ff' : '#3d7f96';
  ctx.fillRect(20, CFG.H - 28, 110 * Math.max(0, dashFrac), 6);
  if (p.rapid > 0) {
    ctx.fillStyle = '#7df9ff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(`RAPID ${p.rapid.toFixed(0)}s`, 20, CFG.H - 46);
  }
  // Best, bottom-right, small.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, CFG.W - 20, CFG.H - 20);
}

function drawWaveBanner(ctx, state) {
  if (state.waveState !== 'intro') return;
  const alpha = Math.min(1, state.waveTimer * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.shadowColor = '#b678ff';
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${state.wave}`, CFG.W / 2, CFG.H / 2 - 40);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c9b8ff';
  ctx.font = '600 19px system-ui, sans-serif';
  const names = { 1: 'the thorns drift in', 2: 'darts on the wind', 3: 'the splitters bloom', 4: 'weavers spin their orbs' };
  ctx.fillText(names[state.wave] || 'the reef turns hostile', CFG.W / 2, CFG.H / 2 + 2);
  ctx.restore();
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(6, 3, 18, 0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  const bob = Math.sin(time * 1.6) * 6;
  ctx.save();
  ctx.translate(0, bob);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 34;
  ctx.fillText('VOIDBLOOM', CFG.W / 2, 250);
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c9b8ff';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('a neon reef arena — blast the thorns, drink the pollen, do not die', CFG.W / 2, 296);
  ctx.fillStyle = '#ffe14d';
  ctx.font = '800 26px system-ui, sans-serif';
  if (Math.floor(time * 1.4) % 2 === 0) ctx.fillText('CLICK OR PRESS ENTER TO BLOOM', CFG.W / 2, 380);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      mouse — aim      hold click / Space — fire', CFG.W / 2, 440);
  ctx.fillText('Shift / right-click — dash      close kills pay BRAVE bonus      P — pause      M — mute', CFG.W / 2, 470);
  if (state.best > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, CFG.W / 2, 520);
  }
  ctx.fillStyle = '#5d6f96';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('an original game — its own art, sounds and names', CFG.W / 2, 640);
}

function drawGameOver(ctx, state) {
  const s = state.overStats || { score: state.score, wave: state.wave, kills: state.kills };
  ctx.fillStyle = 'rgba(6, 3, 18, 0.68)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = '800 72px system-ui, sans-serif';
  ctx.shadowColor = '#ff5d7a';
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', CFG.W / 2, 230);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', CFG.W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(String(s.score).padStart(6, '0'), CFG.W / 2, 368);
  ctx.fillStyle = '#c9b8ff';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`reached WAVE ${s.wave}  ·  ${s.kills} thorns shattered`, CFG.W / 2, 414);
  if (s.score >= state.best && s.score > 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('NEW BEST', CFG.W / 2, 452);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('PRESS R FOR AN INSTANT RESTART', CFG.W / 2, 520);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 3, 18, 0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', CFG.W / 2, CFG.H / 2 - 10);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('press P to keep blooming', CFG.W / 2, CFG.H / 2 + 30);
}

/** Draw the whole frame for the state's current screen. */
export function drawWorld(ctx, state, time, paused) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state, time);
  drawPickups(ctx, state, time);
  for (const b of state.ebullets) {
    ctx.save();
    ctx.shadowColor = '#b678ff';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#d9a7ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const e of state.enemies) drawEnemy(ctx, e);
  for (const b of state.bullets) {
    ctx.save();
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#bff6ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.014, b.y - b.vy * 0.014);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.player.alive && state.screen !== 'title') drawShip(ctx, state.player, time);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawHud(ctx, state);
  drawWaveBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'over') drawGameOver(ctx, state);
  if (paused) drawPaused(ctx);
}
