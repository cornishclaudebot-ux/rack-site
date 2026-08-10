/* ============================================================
   fx-break.js — RACK's one earned effect.
   The wordmark's A is a racked triangle; scrolling breaks it.
   Phase 1 (hero): the rack materializes from the logo, the cue
   ball strikes, fifteen balls scatter ballistically. Scrubbing
   back reverses it (pure function of scroll position).
   Phase 2 (page): numbered guide balls roll in ahead of the
   scroll and park in each section's .sec-ball slot, handing off
   to the DOM marker. The 8-ball ends the run at Visit.
   Classic script, self-guarded, DPR-clamped, rAF only while
   something is actually moving. Static fallback: the DOM ball
   markers themselves (shown via .balls-static).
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
        g.beginPath(); g.arc(r, r, r * 0.42, 0, 7); g.fillStyle = '#F6F2E9'; g.fill();
        g.fillStyle = '#151515';
        g.font = '700 ' + (r * 0.5) + 'px Inter, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(n), r, r * 1.04);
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
    if(x < -R * 2 || x > vw + R * 2 || y < -R * 2 || y > vh + R * 2) return;
    var s = R * (scale || 1);
    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.drawImage(baseSprites[n], -s, -s, s * 2, s * 2);
    ctx.restore();
    ctx.drawImage(glossSprite, x - s, y - s, s * 2, s * 2);
    ctx.globalAlpha = 1;
  }

  /* ---- phase 1: the break (viewport-space, hero is sticky) ---- */
  var stage = document.querySelector('.hero-stage');
  var heroLogo = document.querySelector('.hero-logo');
  var logoC = null; // measured wordmark center: the rack breaks out of the logo's A
  function measureLogo(){
    logoC = null;
    if(!heroLogo) return;
    var r = heroLogo.getBoundingClientRect();
    if(r.width) logoC = {x:r.left + r.width / 2, y:r.top + r.height * 0.52};
  }
  // per-ball scatter: fixed table, no runtime randomness, scrub-reversible
  var SCAT = [
    {a:262,s:1.15},{a:284,s:0.95},{a:305,s:1.20},{a:322,s:0.85},{a:340,s:1.05},
    {a:357,s:1.25},{a:15, s:0.90},{a:33, s:1.10},{a:52, s:0.80},{a:74, s:1.20},
    {a:96, s:1.00},{a:118,s:1.25},{a:141,s:0.85},{a:160,s:1.10},{a:200,s:1.00}
  ];
  // standard rack rows (unit offsets around the origin)
  var RACK_POS = [];
  (function(){
    var order = [1,9,2,10,8,3,11,7,14,4,5,13,15,6,12], k = 0;
    for(var row = 0; row < 5; row++){
      for(var i = 0; i <= row; i++){
        RACK_POS.push({n:order[k++], x:(i - row / 2) * 2.05, y:row * 1.78});
      }
    }
  })();
  function heroP(){
    if(!stage) return 1;
    var total = stage.offsetHeight - vh;
    return Math.max(0, Math.min(1, (-stage.getBoundingClientRect().top) / Math.max(1, total)));
  }
  function easeOut(t){ return 1 - Math.pow(1 - t, 3); }

  function drawBreak(p){
    if(p <= 0.005 || p >= 0.85) return p > 0.005; // done when scattered past view
    if(!logoC) measureLogo();
    var ox = logoC ? logoC.x : vw / 2, oy = (logoC ? logoC.y : vh * 0.36) - R * 3.55;
    var moving = true;
    // rack materializes out of the logo's A
    var form = Math.max(0, Math.min(1, (p - 0.02) / 0.05));
    // cue ball rises to the foot of the triangle
    if(p < 0.085){
      var cq = Math.max(0, Math.min(1, (p - 0.025) / 0.06));
      if(cq > 0){
        var cy = (vh + R * 3) + ((oy + R * 9) - (vh + R * 3)) * easeOut(cq);
        drawBall(0, ox, cy, cq * 4, Math.min(1, cq * 2), 1);
      }
    }
    if(form <= 0) return moving;
    if(p < 0.085){
      // formed (or forming) triangle, centered on the logo
      for(var i = 0; i < RACK_POS.length; i++){
        var b = RACK_POS[i];
        drawBall(b.n, ox + b.x * R * form, oy + b.y * R * form, 0, form, form);
      }
      return moving;
    }
    // scatter: ballistic, deterministic in p
    var t = (p - 0.085) * 2.4;
    for(var j = 0; j < RACK_POS.length; j++){
      var rp = RACK_POS[j], sc = SCAT[j];
      var rad = sc.a * Math.PI / 180;
      var sx = ox + rp.x * R, sy = oy + rp.y * R;
      var x = sx + Math.cos(rad) * sc.s * t * vw * 0.62;
      var y = sy + Math.sin(rad) * sc.s * t * vh * 0.5 + (vh * 1.1) * t * t;
      var fade = p > 0.6 ? Math.max(0, 1 - (p - 0.6) / 0.2) : 1;
      var dist = sc.s * t * vw * 0.62;
      drawBall(rp.n, x, y, dist / R * (j % 2 ? 1 : -1) * 0.9, fade, 1);
    }
    // cue joins the scatter
    var cx2 = ox + Math.cos(190 * Math.PI / 180) * 0.6 * t * vw * 0.62;
    var cy2 = oy + R * 6 + Math.sin(190 * Math.PI / 180) * 0.6 * t * vh * 0.5 + (vh * 1.1) * t * t;
    drawBall(0, cx2, cy2, t * 5, p > 0.6 ? Math.max(0, 1 - (p - 0.6) / 0.2) : 1, 1);
    return moving;
  }

  /* ---- phase 2: guide balls into section slots ---- */
  var guides = []; // {n, el (slot), side}
  function collectGuides(){
    guides = [];
    var secs = document.querySelectorAll('[data-ball]');
    for(var i = 0; i < secs.length; i++){
      var slot = secs[i].querySelector('.sec-ball');
      if(slot) guides.push({n:+secs[i].getAttribute('data-ball'), el:slot, side:(i % 2 ? 1 : -1)});
    }
  }
  function qFor(rect){
    // 0 when the slot is a viewport below, 1 when it settles in reading position
    return Math.max(0, Math.min(1, (vh * 0.96 - rect.top) / (vh * 0.66)));
  }
  function drawGuides(){
    var moving = false;
    for(var i = 0; i < guides.length; i++){
      var g = guides[i];
      var rect = g.el.getBoundingClientRect();
      if(rect.bottom < -vh || rect.top > vh * 1.5){ g.el.classList.remove('in'); continue; }
      var q = qFor(rect);
      if(q >= 0.985){ g.el.classList.add('in'); continue; }
      g.el.classList.remove('in');
      if(q <= 0.02) continue;
      moving = true;
      var e = easeOut(q);
      var tx = rect.left + rect.width / 2, ty = rect.top + rect.height / 2;
      // quadratic bezier from an upper diagonal entry down into the slot
      var p0x = tx + g.side * Math.min(vw * 0.38, 420), p0y = ty - vh * 0.85;
      var p1x = tx + g.side * 70, p1y = ty - vh * 0.28;
      var u = 1 - e;
      var x = u * u * p0x + 2 * u * e * p1x + e * e * tx;
      var y = u * u * p0y + 2 * u * e * p1y + e * e * ty;
      drawBall(g.n, x, y, (x - tx) / R * -0.8, Math.min(1, q * 6) * (0.35 + 0.65 * e), 1);
    }
    return moving;
  }

  /* ---- frame loop: run only while something moves ---- */
  var running = false, idleFrames = 0;
  function frame(){
    ctx.clearRect(0, 0, vw, vh);
    var m1 = drawBreak(heroP());
    var m2 = drawGuides();
    if(m1 || m2){ idleFrames = 0; } else { idleFrames++; }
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
    logoC = null; // re-measure at next draw (hero transform settles after resize)
    wake();
  }

  collectGuides();
  size();
  addEventListener('scroll', wake, {passive:true});
  addEventListener('resize', size, {passive:true});
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) wake(); });
  // safety net: if rAF is ever throttled, markers still park (class-only, no draw)
  setInterval(function(){
    for(var i = 0; i < guides.length; i++){
      var g = guides[i], rect = g.el.getBoundingClientRect();
      if(qFor(rect) >= 0.985) g.el.classList.add('in');
    }
  }, 900);
})();
