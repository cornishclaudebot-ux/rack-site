/* ============================================================
   fx-table.js — PLAY POOL ON THE TABLES SECTION.
   The racked game on the felt is live: grab any ball, pull it
   back (slingshot, like the mobile pool games), and let go to
   fire it across the felt. Real collisions, rail banks at 0.75
   restitution, linear cloth friction, and the six pockets
   swallow balls. Sink the cue and it respawns; clear the felt
   and the game re-racks. Runs only while something moves or a
   finger is down; pauses off-screen. Reduced motion: the
   static racked triangle stays and nothing becomes a game.
   ============================================================ */
(function(){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var host = document.querySelector('.pool-table');
  if(!host) return;

  var DPR = Math.min(1.5, window.devicePixelRatio || 1);
  var COLORS = {1:'#F8C300',2:'#2266C9',3:'#D6323C',4:'#7B2D8B',5:'#E8722A',6:'#1F7A4D',7:'#8B2E23',8:'#151515',
                9:'#F8C300',10:'#2266C9',11:'#D6323C',12:'#7B2D8B',13:'#E8722A',14:'#1F7A4D',15:'#8B2E23',0:'#F6F2E9'};
  function isStripe(n){ return n >= 9; }

  var canvas = document.createElement('canvas');
  canvas.className = 'play-felt';
  canvas.setAttribute('aria-hidden','true');
  host.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var W = 0, H = 0, R = 15, BY = 0;
  var baseSprites = {}, glossSprite = null;

  function makeSprites(){
    R = W < 620 ? 12 : 15;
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
    var s = R * (scale || 1);
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.45);
    ctx.drawImage(baseSprites[n], -s, -s, s * 2, s * 2);
    ctx.restore();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glossSprite, x - s, y - s, s * 2, s * 2);
    ctx.globalAlpha = 1;
  }

  /* ---- table state ---- */
  var balls = [];      // {n,x,y,vx,vy,rot,dead,deadT}
  var pockets = [];    // {x,y,r}
  var rackC = null;    // rack anchor
  var shotsFired = 0;

  function measure(){
    var rect = host.getBoundingClientRect();
    var cs = getComputedStyle(host);
    W = host.clientWidth; H = host.clientHeight; // padding box (the felt)
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    makeSprites();
    pockets = [];
    host.querySelectorAll('.pocket').forEach(function(p){
      var pr = p.getBoundingClientRect();
      pockets.push({x:pr.left - rect.left - parseFloat(cs.borderLeftWidth) + pr.width/2,
                    y:pr.top - rect.top - parseFloat(cs.borderTopWidth) + pr.height/2,
                    r:pr.width * 0.46});
    });
    // on tall mobile layouts the felt spans multiple screens: give the
    // game an arena bottom about one screen below the rack so balls
    // always stay in view, and pocket the arena's bottom corners
    BY = H - R;
    var fr = host.querySelector('.felt-rack');
    if(fr && fr.style.display !== 'none'){
      var fb = fr.getBoundingClientRect();
      rackC = {x:fb.left - rect.left - parseFloat(cs.borderLeftWidth) + fb.width/2,
               y:fb.top - rect.top - parseFloat(cs.borderTopWidth) + fb.height/2};
      fr.style.display = 'none';
    }
    if(!rackC) rackC = {x:W/2, y:Math.min(H*0.26, 210)};
    if(H > window.innerHeight * 1.1){
      BY = Math.min(H - R, rackC.y + Math.min(window.innerHeight * 0.72, R * 26));
      var pr2 = pockets.length ? pockets[0].r : R * 1.4;
      pockets = pockets.filter(function(p){ return p.y < BY - R; });
      pockets.push({x:R * 1.3, y:BY, r:pr2, drawn:true});
      pockets.push({x:W - R * 1.3, y:BY, r:pr2, drawn:true});
    }
  }

  function rackUp(){
    balls = [];
    // regulation 8-ball rack: 1 at the apex facing the shooter, 8 dead
    // center, a solid and a stripe in the back corners
    var ORDER = [1, 9,2, 10,8,3, 11,7,14,4, 5,13,15,6,12], k = 0;
    for(var row = 0; row < 5; row++){
      for(var i = 0; i <= row; i++){
        balls.push({n:ORDER[k++], x:rackC.x + (i - row/2) * 2.05 * R, y:rackC.y + (2 - row) * 1.78 * R,
                    vx:0, vy:0, rot:0, dead:false, deadT:0});
      }
    }
    // cue within one screen of the rack on any device: table-bottom on
    // desktop, just below the rack on tall mobile layouts
    var cueY = Math.min(BY - R * 3, rackC.y + R * 13);
    balls.push({n:0, x:rackC.x, y:cueY, vx:0, vy:0, rot:0, dead:false, deadT:0});
  }

  /* ---- physics ---- */
  var RW = 0.75, RB = 0.95, MU = 240; // px/s^2 linear friction
  function step(dt){
    var moving = false, i, j;
    for(i = 0; i < balls.length; i++){
      var b = balls[i];
      if(b.dead){ if(b.deadT < 1){ b.deadT += dt * 2.6; moving = true; } continue; }
      var sp = Math.hypot(b.vx, b.vy);
      if(sp > 0){
        var s2 = Math.max(0, sp - MU * dt);
        b.vx *= s2 / sp; b.vy *= s2 / sp;
        if(s2 > 2) moving = true; else { b.vx = 0; b.vy = 0; }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.rot += (b.vx >= 0 ? 1 : -1) * Math.hypot(b.vx, b.vy) * dt / R;
      // pockets FIRST, with a generous mouth: the pocket centers sit at
      // the rail line, so capture must beat the cushion bounce or nothing
      // could ever drop
      var potted = false;
      for(j = 0; j < pockets.length; j++){
        var pk = pockets[j];
        if(Math.hypot(b.x - pk.x, b.y - pk.y) < pk.r + R * 0.85){
          b.dead = true; b.deadT = 0; b.px = pk.x; b.py = pk.y; moving = true; potted = true;
          if(b.n === 0) setTimeout(respawnCue, 900);
          else checkCleared();
          break;
        }
      }
      if(potted) continue;
      if(b.x < R){ b.x = 2 * R - b.x; b.vx = -b.vx * RW; }
      if(b.x > W - R){ b.x = 2 * (W - R) - b.x; b.vx = -b.vx * RW; }
      if(b.y < R){ b.y = 2 * R - b.y; b.vy = -b.vy * RW; }
      if(b.y > BY){ b.y = 2 * BY - b.y; b.vy = -b.vy * RW; }
    }
    for(i = 0; i < balls.length; i++){
      if(balls[i].dead) continue;
      for(j = i + 1; j < balls.length; j++){
        if(balls[j].dead) continue;
        var a = balls[i], c = balls[j];
        var dx = c.x - a.x, dy = c.y - a.y;
        var d2 = dx * dx + dy * dy, min = 2 * R;
        if(d2 > 0 && d2 < min * min){
          var d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          var ov = (min - d) / 2;
          a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
          var rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if(rel < 0){
            var imp = -(1 + RB) * rel / 2;
            a.vx -= imp * nx; a.vy -= imp * ny;
            c.vx += imp * nx; c.vy += imp * ny;
            moving = true;
          }
        }
      }
    }
    return moving;
  }
  function respawnCue(){
    var cue = balls.find(function(b){ return b.n === 0; });
    if(!cue) return;
    cue.dead = false; cue.deadT = 0; cue.vx = 0; cue.vy = 0;
    cue.x = rackC.x; cue.y = Math.min(BY - R * 3, rackC.y + R * 13);
    wake();
  }
  function checkCleared(){
    if(balls.some(function(b){ return b.n > 0 && !b.dead; })) return;
    setTimeout(function(){ rackUp(); wake(); }, 1200);
  }

  /* ---- slingshot interaction ---- */
  var drag = null; // {b, px, py}
  var hint = document.createElement('div');
  hint.className = 'play-hint';
  hint.textContent = 'Grab a ball, pull back, let it rip';
  host.appendChild(hint);

  function toLocal(e){
    var r = canvas.getBoundingClientRect();
    return {x:(e.clientX - r.left), y:(e.clientY - r.top)};
  }
  host.addEventListener('pointerdown', function(e){
    var p = toLocal(e);
    for(var i = balls.length - 1; i >= 0; i--){
      var b = balls[i];
      if(!b.dead && Math.hypot(p.x - b.x, p.y - b.y) < R * 1.6){
        drag = {b:b, px:p.x, py:p.y};
        b.vx = 0; b.vy = 0;
        try{ host.setPointerCapture(e.pointerId); }catch(_){}
        e.preventDefault();
        wake();
        return;
      }
    }
  });
  host.addEventListener('pointermove', function(e){
    if(!drag) return;
    var p = toLocal(e);
    drag.px = p.x; drag.py = p.y;
  });
  function release(){
    if(!drag) return;
    var b = drag.b;
    var dx = b.x - drag.px, dy = b.y - drag.py;   // shot = opposite the pull
    var len = Math.hypot(dx, dy);
    var power = Math.min(1, len / 230);
    if(power > 0.05){
      var VMAX = Math.max(W, H) * 2.1;
      b.vx = dx / len * power * VMAX;
      b.vy = dy / len * power * VMAX;
      shotsFired++;
      if(shotsFired === 1) hint.classList.add('hide');
    }
    drag = null;
    wake();
  }
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', function(){ drag = null; });
  host.addEventListener('touchmove', function(e){ if(drag) e.preventDefault(); }, {passive:false});

  /* ---- render ---- */
  function draw(){
    ctx.clearRect(0, 0, W, H);
    if(BY < H - R){
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, BY + R); ctx.lineTo(W, BY + R); ctx.stroke();
      for(var pi = 0; pi < pockets.length; pi++){
        var pk2 = pockets[pi];
        if(!pk2.drawn) continue;
        var pg = ctx.createRadialGradient(pk2.x, pk2.y, 1, pk2.x, pk2.y, pk2.r * 1.15);
        pg.addColorStop(0, 'rgba(0,0,0,.92)');
        pg.addColorStop(0.75, 'rgba(0,0,0,.75)');
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(pk2.x, pk2.y, pk2.r * 1.15, 0, 7); ctx.fill();
      }
    }
    var i, b;
    for(i = 0; i < balls.length; i++){
      b = balls[i];
      if(b.dead){
        if(b.deadT < 1) drawBall(b.n, b.px, b.py, b.rot, 1 - b.deadT, 1 - b.deadT * 0.7);
        continue;
      }
      drawBall(b.n, b.x, b.y, b.rot, 1, 1);
    }
    if(drag){
      b = drag.b;
      var dx = b.x - drag.px, dy = b.y - drag.py;
      var len = Math.hypot(dx, dy);
      var power = Math.min(1, len / 230);
      if(len > 4){
        var ux = dx / len, uy = dy / len;
        // pull line back to the finger
        ctx.setLineDash([4, 7]);
        ctx.strokeStyle = 'rgba(209,181,117,.5)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(drag.px, drag.py); ctx.stroke();
        ctx.setLineDash([]);
        // first predicted contact along the shot line
        var best = null;
        for(var bi = 0; bi < balls.length; bi++){
          var o = balls[bi];
          if(o === b || o.dead) continue;
          var rx = o.x - b.x, ry = o.y - b.y;
          var t = rx * ux + ry * uy;
          if(t <= 0) continue;
          var per = Math.hypot(rx - ux * t, ry - uy * t);
          if(per < 2 * R){
            var tc = t - Math.sqrt(4 * R * R - per * per);
            if(tc > 0 && (!best || tc < best.tc)) best = {tc:tc, o:o};
          }
        }
        var maxLine = best ? best.tc : (70 + power * 340);
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(b.x + ux * (R + 2), b.y + uy * (R + 2));
        ctx.lineTo(b.x + ux * maxLine, b.y + uy * maxLine); ctx.stroke();
        if(best){
          var gx = b.x + ux * best.tc, gy = b.y + uy * best.tc;
          // ghost-ball ring at contact
          ctx.beginPath(); ctx.arc(gx, gy, R * 0.8, 0, 7);
          ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
          // departure forks: object ball line + cue deflection stub
          var nx2 = (best.o.x - gx), ny2 = (best.o.y - gy);
          var nl = Math.hypot(nx2, ny2) || 1; nx2 /= nl; ny2 /= nl;
          var txv = -ny2, tyv = nx2;
          if(txv * ux + tyv * uy < 0){ txv = -txv; tyv = -tyv; }
          var f = R * 3;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(best.o.x, best.o.y);
          ctx.lineTo(best.o.x + nx2 * f, best.o.y + ny2 * f); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(gx, gy);
          ctx.lineTo(gx + txv * f * 0.6, gy + tyv * f * 0.6); ctx.stroke();
        }
        // power ring: yellow charging to orange, per the game
        ctx.strokeStyle = power < 0.65 ? 'rgba(248,195,0,.95)' : 'rgba(232,114,42,.95)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, R + 6, -Math.PI / 2, -Math.PI / 2 + power * Math.PI * 2); ctx.stroke();
      }
    }
  }

  /* ---- loop: alive only while needed and on screen ---- */
  var running = false, idle = 0, last = 0, visible = true;
  function frame(t){
    var dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    var moving = step(dt);
    draw();
    if(moving || drag){ idle = 0; } else { idle++; }
    if(idle > 10 || !visible){ running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake(){
    if(document.hidden || !visible) return;
    if(!running){ running = true; idle = 0; last = performance.now(); requestAnimationFrame(frame); }
    else idle = 0;
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(en){
      visible = en[0].isIntersecting;
      if(visible) wake();
    }, {threshold:0.05}).observe(host);
  }
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) wake(); });
    var lastW2 = window.innerWidth;
  addEventListener('resize', function(){
    if(window.innerWidth === lastW2) return;
    lastW2 = window.innerWidth;
    measure(); wake();
  }, {passive:true});

  measure();
  rackUp();
  wake();
})();
