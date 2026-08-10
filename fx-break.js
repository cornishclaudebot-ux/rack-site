/* ============================================================
   fx-break.js — RACK's one earned effect, round 4.
   THE LOGO IS THE BREAK. The fifteen balls that make up the
   wordmark's A are live from the first frame (the hero swaps
   to a letters-only wordmark and this canvas renders the A's
   rack, numbered 1-15 exactly like the logo). On scroll they
   grow out of the logo and center themselves while the rest of
   the page fades back; the cue ball drops from the top, and
   the pack breaks per the measured physics of a real centered
   break (Belk's Hertzian simulation via Dr. Dave, see
   research/BREAK-PHYSICS-AND-COLORS.md): back corners rocket
   forward carrying the energy, back-middle drives straight
   down the impact axis, the middle ball stays nearly dead,
   the apex rebounds toward the cue but can never pass through
   it, and the cue squats after contact. Balls bank off the
   side and top cushions and the spread runs DOWN the page.
   Numbered marker balls keep rolling ahead of the scroll and
   park in each section's slot; the This Week lead ball rolls
   down the list and bumps tonight. All of it is a pure
   function of scroll position: scrub back, it un-breaks.
   ============================================================ */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var canvas = document.getElementById('fx-break');
  if(reduce || !canvas || !canvas.getContext){
    document.documentElement.classList.add('balls-static');
    return;
  }
  var ctx = canvas.getContext('2d');
  var DPR = Math.min(1.5, window.devicePixelRatio || 1);

  /* ---- ball look (matches IC.ball in app.js) ---- */
  var COLORS = {1:'#F8C300',2:'#2266C9',3:'#D6323C',4:'#7B2D8B',5:'#E8722A',6:'#1F7A4D',7:'#8B2E23',8:'#151515',
                9:'#F8C300',10:'#2266C9',11:'#D6323C',12:'#7B2D8B',13:'#E8722A',14:'#1F7A4D',15:'#8B2E23',0:'#F6F2E9'};
  function isStripe(n){ return n >= 9; }

  var R = 20, vw = 0, vh = 0;
  var baseSprites = {}, glossSprite = null;

  function makeSprites(){
    R = vw < 760 ? 14 : 20;
    var d = Math.ceil(R * 2 * DPR);
    baseSprites = {};
    for(var n = 0; n <= 15; n++){
      var c = document.createElement('canvas');
      c.width = c.height = d;
      var g = c.getContext('2d');
      var r = d / 2;
      g.beginPath(); g.arc(r, r, r, 0, 7); g.fillStyle = isStripe(n) ? '#F6F2E9' : COLORS[n]; g.fill();
      if(isStripe(n)){
        g.save(); g.beginPath(); g.arc(r, r, r, 0, 7); g.clip();
        g.fillStyle = COLORS[n]; g.fillRect(0, r * 0.42, d, r * 1.16);
        g.restore();
      }
      if(n > 0){
        g.beginPath(); g.arc(r, r * 0.72, r * 0.40, 0, 7); g.fillStyle = '#F6F2E9'; g.fill();
        g.fillStyle = '#151515';
        g.font = '700 ' + (r * 0.46) + 'px Inter, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(n), r, r * 0.75);
      }
      baseSprites[n] = c;
    }
    glossSprite = document.createElement('canvas');
    glossSprite.width = glossSprite.height = d;
    var gg = glossSprite.getContext('2d');
    var rr = d / 2;
    var hl = gg.createRadialGradient(rr * 0.62, rr * 0.55, rr * 0.05, rr * 0.62, rr * 0.55, rr * 1.15);
    hl.addColorStop(0, 'rgba(255,255,255,.75)');
    hl.addColorStop(0.28, 'rgba(255,255,255,.18)');
    hl.addColorStop(0.55, 'rgba(255,255,255,0)');
    hl.addColorStop(1, 'rgba(0,0,0,.38)');
    gg.beginPath(); gg.arc(rr, rr, rr, 0, 7); gg.fillStyle = hl; gg.fill();
  }

  function drawBall(n, x, y, rot, alpha, scale){
    if(alpha <= 0 || scale <= 0) return;
    var s = R * (scale || 1);
    if(x < -s * 2 || x > vw + s * 2 || y < -s * 2 || y > vh + s * 2) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.45);
    ctx.drawImage(baseSprites[n], -s, -s, s * 2, s * 2);
    ctx.restore();
    ctx.drawImage(glossSprite, x - s, y - s, s * 2, s * 2);
    ctx.globalAlpha = 1;
  }

  /* ---- geometry: the A's rack, measured from wordmark.png ----
     A center at (0.4078 w, 0.4707 h) of the logo box; logo ball
     radius = 0.0602 of logo height. Rows numbered 1-15 in the
     logo's own sequential order. */
  var A_CX = 0.4078, A_CY = 0.4707, A_R = 0.0602;
  var stage = document.querySelector('.hero-stage');
  var heroLogo = document.querySelector('.hero-logo');
  if(heroLogo){
    // the balls leave the wordmark, so the wordmark gives them up:
    // letters-only layer under the live canvas rack (original file
    // stays in place for reduced-motion and no-JS visitors)
    var pre = new Image();
    pre.onload = function(){ heroLogo.src = 'assets/wordmark-letters.png'; wake(); };
    pre.src = 'assets/wordmark-letters.png';
  }
  var logoBox = null;
  function measureLogo(){
    logoBox = null;
    if(!heroLogo) return;
    var r = heroLogo.getBoundingClientRect();
    if(r.width) logoBox = {x:r.left, y:r.top, w:r.width, h:r.height};
  }

  // rack positions in the LOGO's order: 1 at the apex, 15 bottom-right
  var RACK_POS = [];
  (function(){
    var n = 1;
    for(var row = 0; row < 5; row++){
      for(var i = 0; i <= row; i++){
        RACK_POS.push({n:n++, x:(i - row / 2) * 2.05, y:row * 1.78});
      }
    }
  })();
  var TRI_CY = 3.56;

  /* Real-break exit table by rack position (screen: 0=right, 90=down;
     the cue strikes from above, so "forward" = down the page).
     Source spec: back corners 1.00 at +/-30 deg forward; back middle
     0.47 straight forward; back 2nd/4th 0.46 near-forward; row2 0.28
     back-diagonals; row3 outer 0.25 back-diagonals; row4 outer 0.23
     flat sideways; row4 inner 0.045 slow forward; center ball 0.02
     dead; apex 0.21 straight back. */
  var EXIT = [
    {a:270, s:0.21},                                              // 1 apex: rebounds at the cue
    {a:230, s:0.28},{a:310, s:0.28},                              // 2,3
    {a:226, s:0.25},{a:90,  s:0.02},{a:314, s:0.25},              // 4, 5 (dead center), 6
    {a:188, s:0.23},{a:108, s:0.045},{a:72, s:0.045},{a:352, s:0.23}, // 7,8,9,10
    {a:120, s:1.00},{a:88,  s:0.46},{a:90, s:0.47},{a:92, s:0.46},{a:60, s:1.00} // 11..15: corners rocket
  ];
  /* Aiden's call: these solids never stall. They keep rolling, at
     whatever speed, until they are off the screen. Everything else
     (the 8, the 5, the stripes, the cue) fades out of the story. */
  var ROLLOFF = {1:1,2:1,3:1,4:1,6:1};

  var P_GROW0=0.015, P_GROW1=0.18, P_STICK0=0.19, P_PULL=0.24, P_STRIKE=0.285, P_HIT=0.34, P_END=0.94;

  /* the cue stick: slides in from the top, lines up, pulls back, strikes */
  function drawStick(cx, tipY, alpha){
    if(alpha <= 0) return;
    var L = vh * 0.52, ang = 0.10; // slight tilt for depth
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, tipY);
    ctx.rotate(ang);
    var grad = ctx.createLinearGradient(0, 0, 0, -L);
    grad.addColorStop(0, '#E8D9BC');   // ferrule end
    grad.addColorStop(0.04, '#C89F6B');
    grad.addColorStop(0.6, '#8B5E34');
    grad.addColorStop(1, '#241608');   // butt wrap
    ctx.beginPath();
    ctx.moveTo(-3.2, 0); ctx.lineTo(3.2, 0);
    ctx.lineTo(6.5, -L); ctx.lineTo(-6.5, -L);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.fillStyle = '#3E6E9E'; // chalked tip
    ctx.beginPath(); ctx.moveTo(-3.2, 0); ctx.lineTo(3.2, 0); ctx.lineTo(2.6, 3.4); ctx.lineTo(-2.6, 3.4); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ---- the break itself is a real simulation, computed once and
     cached as a timeline. Balls ROLL (no gravity look): linear
     cloth-friction decay, a slight downhill tilt so the spread
     runs down the page, cushion banks at 0.75 restitution, and
     true ball-ball collisions (elastic, equal mass) so nothing
     ever passes through anything. Scroll scrubs the timeline. ---- */
  var SIM = null;
  var SIM_T = 5.6;          // seconds of roll represented
  var SIM_DT = 1 / 120, SIM_SAMPLE = 2;
  function buildSim(){
    var V = vh * 0.92;      // corner-ball launch speed (they carry the break)
    var MU = V / 5.2;       // linear decel: slow balls die first, corners last
    var TILT = 30;          // the table leans down-page: rolling, not falling
    var RW = 0.75, RB = 0.95; // cushion / ball restitution (research values)
    var topWall = 64 + R;
    var cx = vw / 2, cy = vh * 0.42;
    var n = 16, i, j;
    var px = new Float64Array(n), py = new Float64Array(n),
        vx = new Float64Array(n), vy = new Float64Array(n),
        rt = new Float64Array(n);
    for(i = 0; i < 15; i++){
      px[i] = cx + RACK_POS[i].x * R;
      py[i] = cy + (RACK_POS[i].y - TRI_CY) * R;
      var rad = EXIT[i].a * Math.PI / 180;
      vx[i] = Math.cos(rad) * EXIT[i].s * V;
      vy[i] = Math.sin(rad) * EXIT[i].s * V;
    }
    px[15] = cx; py[15] = cy - TRI_CY * R - 2 * R;   // cue at contact
    vx[15] = 0;  vy[15] = -0.32 * V;                 // rebounds off the pack
    var steps = Math.round(SIM_T / SIM_DT);
    var frames = [];
    for(var s = 0; s <= steps; s++){
      if(s % SIM_SAMPLE === 0){
        var f = new Float64Array(n * 3);
        for(i = 0; i < n; i++){ f[i*3] = px[i]; f[i*3+1] = py[i]; f[i*3+2] = rt[i]; }
        frames.push(f);
      }
      for(i = 0; i < n; i++){
        vy[i] += TILT * SIM_DT;
        var sp = Math.hypot(vx[i], vy[i]);
        if(sp > 0){
          // roll-off balls hold a floor speed and, once the break energy
          // is spent, their line bends smoothly down-page: they always
          // roll off the bottom edge, never stall
          var isRoll = (i < 15 && ROLLOFF[RACK_POS[i].n]);
          var floorV = isRoll ? 0.28 * V : 0;
          var sp2 = Math.max(floorV, sp - MU * SIM_DT);
          vx[i] *= sp2 / sp; vy[i] *= sp2 / sp;
          if(isRoll && sp2 <= floorV + 1){
            var heading = Math.atan2(vy[i], vx[i]);
            var target = Math.PI / 2 + (vx[i] >= 0 ? -0.12 : 0.12); // near-vertical, keeps a little lean
            var delta = target - heading;
            while(delta > Math.PI) delta -= 2 * Math.PI;
            while(delta < -Math.PI) delta += 2 * Math.PI;
            heading += Math.max(-1.25 * SIM_DT, Math.min(1.25 * SIM_DT, delta));
            vx[i] = Math.cos(heading) * sp2; vy[i] = Math.sin(heading) * sp2;
          }
        }
        px[i] += vx[i] * SIM_DT; py[i] += vy[i] * SIM_DT;
        if(px[i] < R){ px[i] = R + (R - px[i]); vx[i] = -vx[i] * RW; }
        if(px[i] > vw - R){ px[i] = (vw - R) - (px[i] - (vw - R)); vx[i] = -vx[i] * RW; }
        if(py[i] < topWall){ py[i] = topWall + (topWall - py[i]); vy[i] = -vy[i] * RW; }
        rt[i] += (vx[i] >= 0 ? 1 : -1) * Math.hypot(vx[i], vy[i]) * SIM_DT / R;
      }
      // ball-ball: elastic, equal mass; they bounce off each other for real
      for(i = 0; i < n; i++){
        for(j = i + 1; j < n; j++){
          var dx = px[j] - px[i], dy = py[j] - py[i];
          var d2 = dx * dx + dy * dy, min = 2 * R;
          if(d2 > 0 && d2 < min * min){
            var d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
            var overlap = (min - d) / 2;
            px[i] -= nx * overlap; py[i] -= ny * overlap;
            px[j] += nx * overlap; py[j] += ny * overlap;
            var rvx = vx[j] - vx[i], rvy = vy[j] - vy[i];
            var rel = rvx * nx + rvy * ny;
            if(rel < 0){
              var imp = -(1 + RB) * rel / 2;
              vx[i] -= imp * nx; vy[i] -= imp * ny;
              vx[j] += imp * nx; vy[j] += imp * ny;
            }
          }
        }
      }
    }
    SIM = frames;
  }
  function simAt(tFrac, i){
    // tFrac 0..1 across SIM_T; linear interp between cached frames
    var ft = tFrac * (SIM.length - 1);
    var a = Math.floor(ft), b = Math.min(SIM.length - 1, a + 1), m = ft - a;
    var fa = SIM[a], fb = SIM[b];
    return {
      x: fa[i*3] + (fb[i*3] - fa[i*3]) * m,
      y: fa[i*3+1] + (fb[i*3+1] - fa[i*3+1]) * m,
      r: fa[i*3+2] + (fb[i*3+2] - fa[i*3+2]) * m
    };
  }

  function heroP(){
    if(!stage) return 1;
    var total = stage.offsetHeight - vh;
    return Math.max(0, Math.min(1, (-stage.getBoundingClientRect().top) / Math.max(1, total)));
  }
  function easeOut(t){ return 1 - Math.pow(1 - t, 3); }
  function easeIn(t){ return t * t * t; }
  function backOut(t){ var c = 1.70158; t -= 1; return 1 + t * t * ((c + 1) * t + c); }
  function clamp01(t){ return Math.max(0, Math.min(1, t)); }
  function fold(v, lo, hi){
    var range = hi - lo;
    if(range <= 0) return lo;
    var t = (v - lo) % (2 * range);
    if(t < 0) t += 2 * range;
    return t <= range ? lo + t : hi - (t - range);
  }

  function formation(p){
    if(!logoBox) measureLogo();
    var ax = logoBox ? logoBox.x + logoBox.w * A_CX : vw / 2;
    var ay = logoBox ? logoBox.y + logoBox.h * A_CY : vh * 0.30;
    var ar = logoBox ? Math.max(2.5, logoBox.h * A_R) : R * 0.35;
    var g = clamp01((p - P_GROW0) / (P_GROW1 - P_GROW0));
    var e = backOut(g);
    return {
      cx: ax + (vw / 2 - ax) * e,
      cy: ay + (vh * 0.42 - ay) * e,
      r:  ar + (R - ar) * e,
      g:  g
    };
  }

  /* the stage dims while the balls take it: a veil under the balls */
  function veilAlpha(p){
    if(p <= P_GROW0) return 0;
    if(p < 0.24) return 0.55 * clamp01((p - P_GROW0) / (0.24 - P_GROW0));
    if(p < 0.62) return 0.55;
    return 0.55 * clamp01(1 - (p - 0.62) / 0.22);
  }

  function drawBreak(p){
    var v = veilAlpha(p);
    if(v > 0.005){
      ctx.globalAlpha = v;
      ctx.fillStyle = '#081226';
      ctx.fillRect(0, 0, vw, vh);
      ctx.globalAlpha = 1;
    }
    if(p >= P_END) return false;
    var f = formation(p);
    var i, b;

    if(p < P_HIT){
      // the logo's rack: live from frame one, growing to center stage
      for(i = 0; i < RACK_POS.length; i++){
        b = RACK_POS[i];
        drawBall(b.n, f.cx + b.x * f.r, f.cy + (b.y - TRI_CY) * f.r, 0, 1, f.r / R);
      }
      var restY = 64 + R * 2.6; // cue waits near the top rail
      var apexY = f.cy - TRI_CY * f.r;
      if(p > P_STICK0 && p < P_STRIKE){
        // cue ball set, stick slides in, draws back, then thrusts
        drawBall(0, f.cx, restY, 0, clamp01((p - P_STICK0) / 0.02), 1);
        var gap;
        if(p < P_PULL){                 // slide in and address the ball
          var a1 = clamp01((p - P_STICK0) / (P_PULL - P_STICK0));
          gap = 90 - 82 * easeOut(a1);
          drawStick(f.cx, restY - R - gap, a1);
        }else{
          var a2 = clamp01((p - P_PULL) / (P_STRIKE - P_PULL));
          if(a2 < 0.7){ gap = 8 + 54 * (a2 / 0.7); }        // the pull-back
          else{ gap = 62 - 62 * easeIn((a2 - 0.7) / 0.3); } // the strike
          drawStick(f.cx, restY - R - gap, 1);
        }
        return true;
      }
      if(p >= P_STRIKE){
        // struck: the cue ball crosses the whole screen into the rack
        var tq = clamp01((p - P_STRIKE) / (P_HIT - P_STRIKE));
        var cy = restY + (apexY - 2 * R * (f.r / R) - restY) * tq;
        drawBall(0, f.cx, cy, (cy - restY) / R, 1, 1);
        drawStick(f.cx, restY - R + 2, 1 - tq * 2.2); // stick withdraws
        return true;
      }
      return p > P_GROW0;
    }

    // ---- the break: play the cached collision simulation ----
    if(!SIM) buildSim();
    var tFrac = clamp01((p - P_HIT) / (P_END - P_HIT));
    var fadeAll = p > 0.80 ? clamp01(1 - (p - 0.80) / 0.12) : 1;
    for(i = 0; i < 15; i++){
      b = RACK_POS[i];
      var s = simAt(tFrac, i);
      var rollsOff = ROLLOFF[b.n] === 1;
      var fade = rollsOff ? fadeAll : (fadeAll * (p > 0.62 ? clamp01(1 - (p - 0.62) / 0.16) : 1));
      drawBall(b.n, s.x, s.y, s.r, fade, 1);
    }
    var cs = simAt(tFrac, 15);
    drawBall(0, cs.x, cs.y, cs.r, fadeAll * (p > 0.70 ? clamp01(1 - (p - 0.70) / 0.15) : 1), 1);
    return true;
  }

  /* ---- guide balls into section slots (the same numbers that broke) ---- */
  var guides = [];
  function collectGuides(){
    guides = [];
    var secs = document.querySelectorAll('[data-ball]');
    for(var i = 0; i < secs.length; i++){
      var slot = secs[i].querySelector('.sec-ball');
      if(slot) guides.push({n:+secs[i].getAttribute('data-ball'), el:slot, side:(i % 2 ? 1 : -1)});
    }
  }

  /* ---- the This Week lead ball rolls the list and bumps tonight ----
     Seamless-with-scroll rule: anchors are measured ONCE with the
     section's reveal transitions forced to their final state, cached
     in page space, and every frame derives viewport positions from
     scrollY alone. No per-frame rect chasing, nothing mid-transition,
     so the ball is a pure function of the scroll position. */
  var weekSlot = null, tonightBall = null, weekLooked = false, weekWq = 0;
  var weekA = null; // cached page-space anchors {sx,sy,sw,tx,ty,tw}
  function weekEls(){
    if(weekLooked) return;
    weekLooked = true;
    var sec = document.getElementById('week');
    if(sec){
      weekSlot = sec.querySelector('.sec-ball');
      tonightBall = sec.querySelector('#week-list .lrow.tonight .day-ball');
    }
  }
  function weekAnchors(){
    if(weekA) return weekA;
    var sec = document.getElementById('week');
    if(!sec || !weekSlot || !tonightBall) return null;
    // settle the section NOW: reveals jump to their final geometry with
    // transitions suppressed for this one measurement pass
    var revs = sec.querySelectorAll('.reveal');
    for(var i = 0; i < revs.length; i++){
      revs[i].classList.add('in');
      revs[i].style.transition = 'none';
    }
    void sec.offsetHeight; // reflow with final geometry
    var sr = weekSlot.getBoundingClientRect();
    var savedT = tonightBall.style.transform;
    tonightBall.style.transform = 'none';
    var tr = tonightBall.getBoundingClientRect();
    tonightBall.style.transform = savedT;
    if(!sr.width || !tr.width){
      for(i = 0; i < revs.length; i++) revs[i].style.transition = '';
      return null;
    }
    weekA = {sx:sr.left + sr.width/2, sy:sr.top + sr.height/2 + scrollY, sw:sr.width,
             tx:tr.left + tr.width/2, ty:tr.top + tr.height/2 + scrollY, tw:tr.width};
    requestAnimationFrame(function(){
      for(var j = 0; j < revs.length; j++) revs[j].style.transition = '';
    });
    return weekA;
  }
  function qFor(rect){
    return Math.max(0, Math.min(1, (vh * 0.96 - rect.top) / (vh * 0.66)));
  }
  function drawWeekRoll(){
    weekEls();
    weekWq = 0;
    if(!weekSlot || !tonightBall) return false;
    // cheap page-space visibility gate before any measuring
    var A = weekA || null;
    var tTop = A ? (A.ty - A.tw/2 - scrollY) : (tonightBall.getBoundingClientRect().top);
    if(!A && (tTop < -vh * 0.5 || tTop > vh * 1.4)){ tonightBall.style.transform = ''; return false; }
    if(tTop < -vh * 0.5 || tTop > vh * 1.4){
      tonightBall.style.transform = ''; weekSlot.classList.remove('lend'); return false;
    }
    A = weekAnchors();
    if(!A) return false;
    tTop = A.ty - A.tw/2 - scrollY;
    var wq = clamp01((vh * 0.80 - tTop) / (vh * 0.44));
    weekWq = wq;
    if(wq <= 0.02){ tonightBall.style.transform = ''; weekSlot.classList.remove('lend'); return false; }
    // hide the slot without touching its 'in' transition (no fade fight)
    weekSlot.classList.add('lend');
    var sx = A.sx, sy = A.sy - scrollY;
    var tx = A.tx, ty = A.ty - scrollY;
    var tr = {width:A.tw}, sr = {width:A.sw};
    var K = 0.85; // contact moment
    var x, y, scale, ballPx;
    if(wq <= K){
      // roll down to the contact point, one ball-width left of tonight's
      // ball. Smoothstep: zero velocity at both ends, so the ball eases
      // in with the scroll instead of popping in at speed
      var tt = wq / K;
      var e = tt * tt * (3 - 2 * tt);
      var cxp = tx - tr.width * 1.02, cyp = ty;
      var mx = Math.min(sx, cxp) - 26;
      var u = 1 - e;
      x = u * u * sx + 2 * u * e * mx + e * e * cxp;
      y = sy + (cyp - sy) * e;
      ballPx = sr.width + (tr.width - sr.width) * e;
      scale = ballPx / (2 * R);
      tonightBall.style.transform = '';
      drawBall(1, x, y, (y - sy) / R * 0.9, 1, scale);
      return true;
    }
    // THE STOP SHOT: the 1-ball kills its momentum in the vacated spot,
    // tonight's ball takes all of it and flies right across the row
    var st = (wq - K) / (1 - K);
    var s2 = 1 - Math.pow(1 - st, 2);
    ballPx = tr.width; scale = ballPx / (2 * R);
    x = (tx - tr.width * 1.02) + (tx - (tx - tr.width * 1.02)) * Math.min(1, st * 3);
    y = ty;
    var fly = (vw - tx) + tr.width * 2; // across all the words and off the row
    tonightBall.style.transform = 'translateX(' + (s2 * fly).toFixed(1) + 'px) rotate(' + (s2 * fly / 1.6).toFixed(0) + 'deg)';
    drawBall(1, x, y, 0, 1, scale);
    return wq < 1;
  }

  function drawGuides(){
    var moving = false;
    for(var i = 0; i < guides.length; i++){
      var g = guides[i];
      if(g.el === weekSlot && weekWq > 0.02) continue;
      var rect = g.el.getBoundingClientRect();
      if(rect.bottom < -vh || rect.top > vh * 1.5){ g.el.classList.remove('in'); continue; }
      var q = qFor(rect);
      if(q >= 0.985){ g.el.classList.add('in'); continue; }
      g.el.classList.remove('in');
      if(q <= 0.02) continue;
      moving = true;
      var e = easeOut(q);
      var tx = rect.left + rect.width / 2, ty = rect.top + rect.height / 2;
      // every marker ball ROLLS down the screen: enters up top, banks off
      // the near screen edge (spin flips at the bump), rolls into its slot
      var edgeX = g.side < 0 ? R + 2 : vw - R - 2;
      var startX = Math.max(R, Math.min(vw - R, edgeX - g.side * Math.min(vw * 0.55, 620)));
      var p0y = ty - vh * 0.95, e1y = ty - vh * 0.40;
      var L1 = Math.hypot(edgeX - startX, e1y - p0y);
      var L2 = Math.hypot(tx - edgeX, ty - e1y);
      var d = e * (L1 + L2);
      var x, y, dirSign;
      if(d <= L1){
        var k1 = d / Math.max(1, L1);
        x = startX + (edgeX - startX) * k1; y = p0y + (e1y - p0y) * k1;
        dirSign = (edgeX - startX) >= 0 ? 1 : -1;
      }else{
        var k2 = (d - L1) / Math.max(1, L2);
        x = edgeX + (tx - edgeX) * k2; y = e1y + (ty - e1y) * k2;
        dirSign = (tx - edgeX) >= 0 ? 1 : -1;
      }
      drawBall(g.n, x, y, (d / R) * dirSign * 0.85, Math.min(1, q * 10) * (0.35 + 0.65 * e), rect.width / (2 * R));
    }
    return moving;
  }

  /* ---- frame loop ---- */
  var running = false, idleFrames = 0;
  function frame(){
    ctx.clearRect(0, 0, vw, vh);
    var m1 = drawBreak(heroP());
    var m3 = drawWeekRoll();
    var m2 = drawGuides();
    if(m1 || m2 || m3){ idleFrames = 0; } else { idleFrames++; }
    if(idleFrames > 12){ running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake(){
    if(document.hidden) return;
    if(!running){ running = true; idleFrames = 0; requestAnimationFrame(frame); }
    else idleFrames = 0;
  }

  function size(){
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * DPR); canvas.height = Math.round(vh * DPR);
    canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    makeSprites();
    logoBox = null;
    weekA = null;
    SIM = null; buildSim();
    wake();
  }

  collectGuides();
  size();
  addEventListener('scroll', wake, {passive:true});
    var lastW = window.innerWidth, lastH = window.innerHeight;
  addEventListener('resize', function(){
    // ignore mobile URL-bar collapse: rebuild only on real size changes
    if(window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < lastH * 0.15) return;
    lastW = window.innerWidth; lastH = window.innerHeight;
    size();
  }, {passive:true});
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) wake(); });
  setInterval(function(){
    // late-loading content (reviews, live data) can shift layout: if the
    // cached week anchors drifted, re-measure on the next roll frame
    if(weekA && weekSlot && weekWq <= 0.02){
      var srNow = weekSlot.getBoundingClientRect();
      if(Math.abs((srNow.top + srNow.height/2 + scrollY) - weekA.sy) > 4) weekA = null;
    }
    for(var i = 0; i < guides.length; i++){
      var g = guides[i], rect = g.el.getBoundingClientRect();
      if(g.el === weekSlot && weekWq > 0.02) continue;
      if(qFor(rect) >= 0.985) g.el.classList.add('in');
    }
  }, 900);
})();
