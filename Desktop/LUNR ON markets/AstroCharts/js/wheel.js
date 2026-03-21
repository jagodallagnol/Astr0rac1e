/* ══════════════════════════════════════════════════════════
   js/wheel.js  —  Astrological Chart Wheel (Canvas 2D)
   ══════════════════════════════════════════════════════════ */

const Wheel = (() => {

  const RAD = Math.PI / 180;

  // Aspect line colours per signal type
  const ASPECT_COLORS = {
    bull: 'rgba(0,255,136,',
    bear: 'rgba(255,51,102,',
    neut: 'rgba(201,168,76,',
  };

  /**
   * Draws the full zodiac wheel on #wheel canvas.
   *
   * @param {Array} planets  — from Ephemeris.getPlanets()
   * @param {Array} aspects  — from Aspects.getAspects()
   */
  function draw(planets, aspects) {
    const canvas = document.getElementById('wheel');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const W   = canvas.width;
    const H   = canvas.height;
    const cx  = W / 2;
    const cy  = H / 2;

    ctx.clearRect(0, 0, W, H);

    // ── Radii ──────────────────────────────────────────────
    const R_OUTER  = 195;   // outer border ring
    const R_MID    = 150;   // planet dot ring
    const R_INNER  = 108;   // aspect line ring / inner division
    const R_SIGN   = 173;   // zodiac glyph ring
    const R_CENTER = 42;    // inner circle

    // ── Background nebula glow ─────────────────────────────
    const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 210);
    bgGrad.addColorStop(0, 'rgba(74,26,138,0.1)');
    bgGrad.addColorStop(1, 'rgba(3,2,10,0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // ── Rings ──────────────────────────────────────────────
    [
      [R_OUTER,  'rgba(201,168,76,0.25)', 1.5],
      [R_MID,    'rgba(201,168,76,0.10)', 1.0],
      [R_INNER,  'rgba(0,212,255,0.10)',  1.0],
      [R_CENTER, 'rgba(201,168,76,0.18)', 1.0],
    ].forEach(([r, color, width]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth   = width;
      ctx.stroke();
    });

    // ── 12 Sign Divisions + Glyphs ─────────────────────────
    for (let i = 0; i < 12; i++) {
      // Dividing line at each 30° boundary
      const ang = (i * 30 - 90) * RAD;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * R_INNER, cy + Math.sin(ang) * R_INNER);
      ctx.lineTo(cx + Math.cos(ang) * R_OUTER, cy + Math.sin(ang) * R_OUTER);
      ctx.strokeStyle = 'rgba(201,168,76,0.13)';
      ctx.lineWidth   = 1;
      ctx.stroke();

      // Zodiac glyph at midpoint of each sign
      const midAng = ((i * 30 + 15) - 90) * RAD;
      ctx.save();
      ctx.translate(
        cx + Math.cos(midAng) * R_SIGN,
        cy + Math.sin(midAng) * R_SIGN,
      );
      ctx.font          = 'bold 10px "Inter", sans-serif';
      ctx.fillStyle     = 'rgba(160,144,96,0.85)';
      ctx.textAlign     = 'center';
      ctx.textBaseline  = 'middle';
      ctx.fillText(Ephemeris.GLYPHS[i], 0, 0);
      ctx.restore();
    }

    // ── Aspect Lines ───────────────────────────────────────
    for (const a of aspects.slice(0, 12)) {
      const ang1  = (a.p1.raw - 90) * RAD;
      const ang2  = (a.p2.raw - 90) * RAD;
      const alpha = (a.tight * 0.35).toFixed(2);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang1) * R_INNER, cy + Math.sin(ang1) * R_INNER);
      ctx.lineTo(cx + Math.cos(ang2) * R_INNER, cy + Math.sin(ang2) * R_INNER);
      ctx.strokeStyle = `${ASPECT_COLORS[a.asp.sig]}${alpha})`;
      ctx.lineWidth   = a.tight * 1.8;
      ctx.stroke();
    }

    // ── Planet Dots, Halos, Icons ──────────────────────────
    for (const p of planets) {
      const ang = (p.raw - 90) * RAD;
      const px  = cx + Math.cos(ang) * R_MID;
      const py  = cy + Math.sin(ang) * R_MID;

      // Soft glow halo
      const grd = ctx.createRadialGradient(px, py, 0, px, py, 13);
      grd.addColorStop(0, p.color + '66');
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fill();

      // Planet dot
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();

      // Tick on outer ring
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * R_OUTER, cy + Math.sin(ang) * R_OUTER);
      ctx.lineTo(cx + Math.cos(ang) * (R_OUTER - 13), cy + Math.sin(ang) * (R_OUTER - 13));
      ctx.strokeStyle = p.color + '70';
      ctx.lineWidth   = 1;
      ctx.stroke();

      // Planet icon
      ctx.save();
      ctx.translate(
        cx + Math.cos(ang) * (R_MID + 22),
        cy + Math.sin(ang) * (R_MID + 22),
      );
      ctx.font         = 'bold 11px "Inter", sans-serif';
      ctx.fillStyle    = p.color;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.icon, 0, 0);

      // Retrograde marker
      if (p.retro) {
        ctx.font      = 'bold 9px "Inter", sans-serif';
        ctx.fillStyle = '#ff5544';
        ctx.fillText('R', 0, -12);
      }
      ctx.restore();
    }

    // ── Centre Earth Symbol ────────────────────────────────
    ctx.font         = 'bold 14px "Inter", sans-serif';
    ctx.fillStyle    = 'rgba(201,168,76,0.55)';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EAR', cx, cy);
  }

  return { draw };

})();
