/* ============================================================
   RACK · OLD TOWN SCOTTSDALE — shared app logic + data
   (minimal chrome: wordmark + Menu pill, fullscreen overlay,
    booking modal, week strip / reviews / video renderers)
   Every value below traces to a real source: theracklounge.com,
   the AZ Insider profile, or Rack's own Posh listing.
   ============================================================ */
const CONFIG = {
  // --- CONTACT (REAL) ---
  phone: "(480) 476-1035",
  phoneRaw: "+14804761035",
  address: "3636 N Scottsdale Rd, Scottsdale, AZ 85251",
  lat: 33.4903, lng: -111.9265,
  emails: {
    table:     "rackscottsdale@gmail.com",
    party:     "rackscottsdale@gmail.com",
    corporate: "rackscottsdale@gmail.com",
    watch:     "rackscottsdale@gmail.com",
    default:   "rackscottsdale@gmail.com"
  },
  // --- SOCIALS (REAL) ---
  ig: "https://www.instagram.com/rackscottsdale/",
  tiktok: "https://www.tiktok.com/@rackscottsdale",
  fb: "https://www.facebook.com/1302371069837364",
  giftcards: "https://services.shift4.com/gc/RACK",
  site: "https://theracklounge.com",
  // --- THURSDAYS (REAL — live Posh listing) ---
  posh: "https://posh.vip/e/rack-oldtown",
  // --- HOURS (source: theracklounge.com) ---
  hours: [
    {d:"Monday",    t:"4 PM to 1 AM"},
    {d:"Tuesday",   t:"4 PM to 1 AM"},
    {d:"Wednesday", t:"11:30 AM to 1 AM"},
    {d:"Thursday",  t:"11:30 AM to 2 AM"},
    {d:"Friday",    t:"11:30 AM to 2 AM"},
    {d:"Saturday",  t:"2 PM to 2 AM"},
    {d:"Sunday",    t:"2 PM to 1 AM"}
  ]
};
CONFIG.mapGoogle = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Rack " + CONFIG.address);
CONFIG.mapApple  = "https://maps.apple.com/?q=" + encodeURIComponent("Rack " + CONFIG.address);

/* ---- The week at Rack (source: theracklounge.com specials page,
   archived 2026-08-09, plus Rack's live Posh listing for Thursdays) ---- */
const WEEK = [
  {d:"Monday",    t:"Industry Night",        sub:"$4 and $5 beers, $6 calls, all day and all night. Half off wings, open to close."},
  {d:"Tuesday",   t:"Taco Tuesday & Trivia", sub:"Trailer Park Tacos, $9, open to close. Trivia 7 to 9 PM with Sunset Trivia."},
  {d:"Wednesday", t:"$5 Lunch & Happy Hour", sub:"$5 burgers, $5 personal pizzas and $5 per hour pool, 11:30 AM to 4 PM. Happy hour 4 to 7 PM."},
  {d:"Thursday",  t:"Ladies Night",          sub:"Half off White Claws, La Marca Prosecco and Lady's Choice Martinis, 7 PM to 2 AM. Starting Aug 20: Rack OldTown with DartyForLife, 9 PM to 2 AM.", url:"POSH", urlLabel:"Thursday Passes"},
  {d:"Friday",    t:"$5 Lunch, Late Night",  sub:"Open 11:30 AM to 2 AM. $5 lunch until 4 PM, happy hour 4 to 7 PM, tables all night."},
  {d:"Saturday",  t:"DJ B Novelli",          sub:"Sounds from DJ B Novelli, 8 PM to 2 AM. Every table in play until close."},
  {d:"Sunday",    t:"Game Day",              sub:"Sports on the TVs inside and on the patio from 2 PM. Premier League with us."}
];

/* ---- Reviews: REAL Google reviews only, injected from reviews.json.
   If the file is missing or empty the section stays hidden — never
   render a placeholder review. ---- */
let REVIEWS = [];

/* ---- Highlight videos: Rack's own footage, carried over from
   theracklounge.com. Filled from videos.json at load; section hides
   if empty. ---- */
let VIDEOS = [];

const EVENT_TYPES = [
  {key:"table", title:"Reserve Pool Tables",
   desc:"Hold tables for your group so nobody waits on a rack. Tell us your night and headcount and we set you up."},
  {key:"party", title:"Private Parties",
   desc:"Birthdays, bachelor and bachelorette nights, graduations, celebrations. Pool, patio, food and bar in one room."},
  {key:"corporate", title:"Corporate Events",
   desc:"Team nights, company happy hours, client entertainment and full buyouts. Pool is the icebreaker; we handle the rest."},
  {key:"watch", title:"Watch Parties & Groups",
   desc:"UFC, fight nights and big games on the TVs inside and on the patio. Reserve space for your crew."}
];

/* ---- pool ball SVG: the site's icon language. Matches the canvas
   sprites in fx-break.js (same colors, light-source-fixed gloss). ---- */
const BALL_COLORS = {0:'#F6F2E9',1:'#F8C300',2:'#2266C9',3:'#D6323C',4:'#7B2D8B',5:'#E8722A',6:'#1F7A4D',7:'#8B2E23',8:'#151515',
                     9:'#F8C300',10:'#2266C9',11:'#D6323C',12:'#7B2D8B',13:'#E8722A',14:'#1F7A4D',15:'#8B2E23'};
function ballSVG(n, size){
  const stripe = n >= 9;
  const base = stripe ? '#F6F2E9' : BALL_COLORS[n];
  const id = 'bl' + n;
  return `<svg width="${size}" height="${size}" viewBox="0 0 44 44" aria-hidden="true">
  <defs>
    <radialGradient id="${id}g" cx="34%" cy="30%" r="78%">
      <stop offset="0%" stop-color="rgba(255,255,255,.8)"/><stop offset="26%" stop-color="rgba(255,255,255,.14)"/>
      <stop offset="58%" stop-color="rgba(255,255,255,0)"/><stop offset="100%" stop-color="rgba(0,0,0,.42)"/>
    </radialGradient>
    ${stripe?`<clipPath id="${id}c"><circle cx="22" cy="22" r="21.5"/></clipPath>`:''}
  </defs>
  <circle cx="22" cy="22" r="21.5" fill="${base}"/>
  ${stripe?`<rect x="0" y="13" width="44" height="18" fill="${BALL_COLORS[n]}" clip-path="url(#${id}c)"/>`:''}
  ${n>0?`<circle cx="22" cy="22" r="9.6" fill="#F6F2E9"/><text x="22" y="23" text-anchor="middle" dominant-baseline="central" font-family="Inter,sans-serif" font-weight="700" font-size="${n>9?'10':'11.5'}" fill="#151515">${n}</text>`:''}
  <circle cx="22" cy="22" r="21.5" fill="url(#${id}g)"/>
</svg>`;
}

/* ---- icons (inline SVG only, no emojis) ---- */
const IC = {
  ig:'<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.07 3.3.15 4.8 1.7 5 5 .06 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.2 3.3-1.7 4.8-5 5-1.3.06-1.7.07-4.9.07s-3.6 0-4.9-.07c-3.3-.2-4.8-1.7-5-5C2.04 15.6 2 15.2 2 12s0-3.6.07-4.9c.2-3.3 1.7-4.8 5-5C8.4 2.2 8.8 2.2 12 2.2zm0 4.8a5 5 0 100 10 5 5 0 000-10zm0 8.2a3.2 3.2 0 110-6.4 3.2 3.2 0 010 6.4zm5.2-9.4a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z"/></svg>',
  fb:'<svg viewBox="0 0 24 24"><path d="M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.5 2.9h-2.3v7A10 10 0 0022 12z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24"><path d="M16.6 3c.4 2.1 1.8 3.6 3.9 3.9v3c-1.5 0-2.8-.5-3.9-1.3v5.7c0 3.6-2.5 6.2-6 6.2-3.3 0-6-2.4-6-5.9 0-3.4 2.6-6 6.1-6 .3 0 .7 0 1 .1v3.1a3 3 0 00-1-.2 2.9 2.9 0 000 5.8c1.7 0 2.9-1.2 2.9-3.2V3h3z"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>'
};

/* ============================================================
   BUILD shared chrome (nav + overlay menu + footer + modal)
   ============================================================ */
document.documentElement.classList.add('js');
const path = location.pathname.split('/').pop() || 'index.html';
const isHome = path === '' || path === 'index.html';
const home = isHome ? '' : 'index.html';

const NAV = [
  {h:'index.html', t:'Home'},
  {h:`${home}#week`, t:'This Week'},
  {h:`${home}#pool`, t:'Pool'},
  {h:`${home}#food`, t:'Food & Drink'},
  {h:'private-events.html', t:'Private Events'},
  {h:`${home}#reviews`, t:'Reviews'},
  {h:'book.html', t:'Book a Table'}
];

function buildNav(){
  const mount = document.getElementById('nav-mount'); if(!mount) return;
  const active = (h)=> (h===path || (isHome && h==='index.html')) ? ' class="active"' : '';
  mount.outerHTML = `
  <header class="site" id="header">
    <nav class="nav">
      <a href="index.html" class="brand" aria-label="Rack home"><img src="assets/wordmark.png" alt="Rack"></a>
      <div class="nav-right">
        <a href="book.html" class="nav-book">Book a Table</a>
        <button class="pill pill-glass pill-sm" id="menuBtn" aria-expanded="false" aria-controls="menuOverlay"><span class="ball-glyph">${ballSVG(8,15)}</span>&nbsp;Menu</button>
      </div>
    </nav>
  </header>
  <div class="menu-overlay" id="menuOverlay" aria-hidden="true">
    <div class="menu-links">
      ${NAV.map((l,i)=>`<a href="${l.h}"${active(l.h)} style="transition-delay:${.05+i*.05}s">${l.t}</a>`).join('')}
    </div>
    <div class="menu-foot">
      <a href="${CONFIG.ig}" target="_blank" rel="noopener">Instagram</a>
      <a href="tel:${CONFIG.phoneRaw}">${CONFIG.phone}</a>
      <a href="mailto:${CONFIG.emails.default}">Email</a>
    </div>
  </div>`;
}

function buildFooter(){
  const mount = document.getElementById('footer-mount'); if(!mount) return;
  mount.outerHTML = `
  <footer class="site">
    <div class="foot-inner">
      <img src="assets/wordmark.png" alt="Rack">
      <div class="foot-links">
        <a href="${home}#week">This Week</a>
        <a href="${home}#pool">Pool</a>
        <a href="${home}#food">Food &amp; Drink</a>
        <a href="private-events.html">Private Events</a>
        <a href="book.html">Book a Table</a>
        <a href="${CONFIG.giftcards}" target="_blank" rel="noopener">Gift Cards</a>
        <a href="mailto:${CONFIG.emails.default}">Contact</a>
      </div>
      <div class="foot-social">
        <a href="${CONFIG.ig}" target="_blank" rel="noopener" aria-label="Instagram">${IC.ig}</a>
        <a href="${CONFIG.tiktok}" target="_blank" rel="noopener" aria-label="TikTok">${IC.tiktok}</a>
        <a href="${CONFIG.fb}" target="_blank" rel="noopener" aria-label="Facebook">${IC.fb}</a>
      </div>
      <div class="foot-legal">
        Old Town's premium pool lounge since 2017: pool, sports, cocktails, food and a patio built for the desert.<br>
        <a href="${CONFIG.mapGoogle}" target="_blank" rel="noopener">${CONFIG.address}</a>
        · <a href="tel:${CONFIG.phoneRaw}">${CONFIG.phone}</a><br>
        Ages 21 &amp; over after 7 PM. Under 21 welcome before 7 PM with an adult.<br>
        © 2026 Rack. All rights reserved.
      </div>
    </div>
  </footer>`;
}

function buildModal(){
  if(document.getElementById('modal')) return;
  const d = document.createElement('div');
  d.innerHTML = `
  <div class="modal-overlay" id="modal">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <button class="modal-close" id="modalClose" aria-label="Close">✕</button>
      <div class="modal-top">
        <div class="k">Reservation &amp; Event Request</div>
        <h3 id="modalTitle">Book Your Night</h3>
        <div class="to">Goes straight to <b id="modalEmail">${CONFIG.emails.default}</b></div>
      </div>
      <div class="modal-body">
        <form id="bookForm">
          <input type="hidden" id="evtType">
          <div class="field-row">
            <div class="field"><label>Your Name</label><input type="text" id="fName" required placeholder="First &amp; last"></div>
            <div class="field"><label>Phone</label><input type="tel" id="fPhone" required placeholder="(480) 000-0000"></div>
          </div>
          <div class="field"><label>Email</label><input type="email" id="fEmail" required placeholder="you@email.com"></div>
          <div class="field-row">
            <div class="field"><label>Preferred Date</label><input type="date" id="fDate"></div>
            <div class="field"><label>Estimated Guests</label><input type="number" id="fGuests" min="1" placeholder="Approx. guests"></div>
          </div>
          <div class="field"><label>Tell us about your night</label><textarea id="fMsg" placeholder="Occasion, table count, food &amp; bar needs, anything else..."></textarea></div>
          <button type="submit" class="pill pill-solid" style="width:100%">Request Availability</button>
        </form>
        <div class="modal-success" id="modalSuccess">
          <h4>Almost there, hit send</h4>
          <p>We tried to open a pre-filled email to <span class="em" id="successEmail">${CONFIG.emails.default}</span>. Just press send in your mail app.</p>
          <p class="success-fallback">Booking for the next couple of hours? Call or text <a href="tel:${CONFIG.phoneRaw}">${CONFIG.phone}</a> for the fastest confirmation. Nothing opened? Email <a id="successMail" href="mailto:${CONFIG.emails.default}">${CONFIG.emails.default}</a> or call or text <a href="tel:${CONFIG.phoneRaw}">${CONFIG.phone}</a> and we'll take it from there.</p>
        </div>
      </div>
    </div>
  </div>`;
  document.body.appendChild(d.firstElementChild);
}

/* ============================================================
   INIT
   ============================================================ */
buildNav(); buildFooter(); buildModal();

// resolve data-cfg links anywhere on the page
document.querySelectorAll('[data-cfg]').forEach(el=>{
  const k = el.getAttribute('data-cfg');
  const map = {ig:CONFIG.ig, posh:CONFIG.posh, site:CONFIG.site,
               map:CONFIG.mapGoogle, mapgoogle:CONFIG.mapGoogle, mapapple:CONFIG.mapApple};
  if(k in map) el.href = map[k];
  else if(k==='tel'){ el.href="tel:"+CONFIG.phoneRaw; if(!el.textContent.trim())el.textContent=CONFIG.phone; }
  else if(k==='mailDefault'){ el.href="mailto:"+CONFIG.emails.default; if(!el.textContent.trim())el.textContent=CONFIG.emails.default; }
});

// directions: auto-pick the most convenient maps app for the visitor's platform
(function(){
  const isApple=/Mac|iPhone|iPad|iPod/.test(navigator.platform)||/iPhone|iPad|Mac OS X/.test(navigator.userAgent);
  const primary=isApple?CONFIG.mapApple:CONFIG.mapGoogle;
  const alt=isApple?CONFIG.mapGoogle:CONFIG.mapApple;
  document.querySelectorAll('[data-directions]').forEach(el=>el.href=primary);
  document.querySelectorAll('[data-directions-alt]').forEach(el=>{
    el.href=alt;
    el.textContent=isApple?'Prefer Google Maps?':'Prefer Apple Maps?';
  });
})();

// header scroll state
const header=document.getElementById('header');
if(header) addEventListener('scroll',()=>header.classList.toggle('scrolled',scrollY>40),{passive:true});

// fullscreen menu
(function(){
  const btn=document.getElementById('menuBtn'), ov=document.getElementById('menuOverlay');
  if(!btn||!ov) return;
  function set(open){
    ov.classList.toggle('open',open);
    ov.setAttribute('aria-hidden',String(!open));
    btn.setAttribute('aria-expanded',String(open));
    btn.innerHTML=open?'Close':`<span class="ball-glyph">${ballSVG(8,15)}</span>&nbsp;Menu`;
    document.body.style.overflow=open?'hidden':'';
    if(open){ setTimeout(()=>{const a1=ov.querySelector('.menu-links a'); if(a1) a1.focus();},80); }
    else btn.focus();
  }
  btn.addEventListener('click',()=>set(!ov.classList.contains('open')));
  ov.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>set(false)));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&ov.classList.contains('open'))set(false);});
})();

/* ---------- typewriter: [data-type] text types out on first view ---------- */
(function(){
  const els=[...document.querySelectorAll('[data-type]')];
  if(!els.length) return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce){ els.forEach(el=>el.textContent=el.dataset.type); return; }
  const groups=new Map();
  els.forEach(el=>{
    const g=el.closest('[data-type-group]')||el;
    if(!groups.has(g)) groups.set(g,[]);
    groups.get(g).push(el);
  });
  const SPEED=55;
  function typeGroup(list){
    let li=0;
    (function typeLine(){
      const el=list[li]; const text=el.dataset.type; let i=0;
      el.classList.add('typing');
      const t=setInterval(()=>{
        i++; el.textContent=text.slice(0,i);
        if(i>=text.length){
          clearInterval(t); el.classList.remove('typing');
          li++;
          if(li<list.length) setTimeout(typeLine,140);
          else el.classList.add('typed');
        }
      },SPEED);
    })();
  }
  const pending=new Set(groups.keys());
  window.__fxTypeCheck=function(vh){
    vh=vh||innerHeight||document.documentElement.clientHeight||800;
    pending.forEach(g=>{
      const r=g.getBoundingClientRect();
      if((r.width||r.height) && r.top<vh*.85 && r.bottom>0){
        pending.delete(g);
        setTimeout(()=>typeGroup(groups.get(g)),120);
      }
    });
  };
})();

// hero video: two tiers (phone default, 720 on big screens), autoplay kick
(function(){
  const v=document.querySelector('.hero-video'); if(!v) return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){
    const s0=v.querySelector('source'); if(s0) s0.remove();
    v.removeAttribute('autoplay'); v.load();
    return;
  }
  if(innerWidth>=860){
    const s=v.querySelector('source');
    if(s&&s.src.indexOf('phone')>-1){ s.src='assets/hero-reel-720.mp4'; v.load(); }
  }
  const kick=()=>{ if(v.paused) v.play().catch(()=>{}); };
  kick();
  v.addEventListener('canplay',kick);
  addEventListener('touchstart',kick,{once:true,passive:true});
  addEventListener('click',kick,{once:true,passive:true});
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) kick(); });
})();

// hero: giant type fades and drifts as you scroll past
(function(){
  const stage=document.querySelector('.hero-stage'); if(!stage) return;
  const logo=stage.querySelector('.hero-logo');
  const line=stage.querySelector('.hero-line');
  const cta=stage.querySelector('.hero-cta');
  const meta=stage.querySelector('.hero-meta');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce) return;
  function onScroll(){
    const total=stage.offsetHeight-innerHeight;
    let p=Math.min(1,Math.max(0,(-stage.getBoundingClientRect().top)/total));
    // fade fast: the balls take the stage, everything else steps back
    const fade=Math.max(0,1-p*2.4);
    const drift=p*60;
    if(line){line.style.opacity=fade;line.style.transform=`translateY(${-drift}px) scale(${1-p*.08})`;}
    if(logo){logo.style.opacity=fade;logo.style.transform=`translateY(${-drift*.6}px)`;}
    if(cta){cta.style.opacity=Math.max(0,1-p*2);}
    if(meta){meta.style.opacity=Math.max(0,1-p*2.5);}
  }
  addEventListener('scroll',onScroll,{passive:true});
  onScroll();
})();

/* ---------- booking modal + email routing ---------- */
(function(){
  const modal=document.getElementById('modal'); if(!modal) return;
  const mTitle=document.getElementById('modalTitle'), mEmail=document.getElementById('modalEmail');
  const evtTypeInput=document.getElementById('evtType');
  let activeEmail=CONFIG.emails.default;
  window.openBooking=function(key){
    const ev=EVENT_TYPES.find(e=>e.key===key);
    activeEmail=CONFIG.emails[key]||CONFIG.emails.default;
    mTitle.textContent=ev?ev.title:"Book Your Night";
    mEmail.textContent=activeEmail;
    evtTypeInput.value=ev?ev.title:"General";
    document.getElementById('bookForm').style.display='block';
    document.getElementById('modalSuccess').classList.remove('show');
    modal.classList.add('open'); document.body.style.overflow='hidden';
    window.__modalOpener=document.activeElement;
    setTimeout(()=>{const f=document.getElementById('fName'); if(f) f.focus();},60);
  };
  function close(){
    modal.classList.remove('open');document.body.style.overflow='';
    if(window.__modalOpener&&window.__modalOpener.focus){window.__modalOpener.focus();}
    window.__modalOpener=null;
  }
  document.getElementById('modalClose').addEventListener('click',close);
  modal.addEventListener('click',e=>{if(e.target===modal)close();});
  addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  document.getElementById('bookForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const g=id=>document.getElementById(id).value;
    const type=evtTypeInput.value;
    // live reservation path: instant, double-booking-proof
    const ctx=window.__SLOT_CTX;
    if(ctx&&window.RESERVE&&window.RESERVE.url){
      const sBtn=e.target.querySelector('button[type=submit]');
      if(sBtn){ if(sBtn.disabled) return; sBtn.disabled=true; sBtn.style.opacity='.6'; }
      const unlock=()=>{ if(sBtn){ sBtn.disabled=false; sBtn.style.opacity=''; } };
      try{
        const r=await fetch(window.RESERVE.url+'/rest/v1/rpc/reserve_book',{method:'POST',
          headers:{'Content-Type':'application/json','apikey':window.RESERVE.anonKey,'Authorization':'Bearer '+window.RESERVE.anonKey},
          body:JSON.stringify({p_day:ctx.day,p_start:ctx.start,p_hours:ctx.hours,p_tables:ctx.tables,
            p_name:g('fName'),p_phone:g('fPhone'),p_email:g('fEmail')})});
        const out=await r.json();
        if(out&&out.ok){
          document.getElementById('bookForm').style.display='none';
          const s=document.getElementById('modalSuccess');
          s.querySelector('h4').textContent='Booked. Confirmation '+out.code;
          s.querySelector('p').innerHTML='Your table is held, with a 10 minute grace period past your start time. Pay at the table. Save your code: <span class="em">'+out.code+'</span>';
          s.classList.add('show');
          window.__SLOT_CTX=null; ctx.refresh&&ctx.refresh();
          return;
        }
        if(out&&out.error){
          unlock();
          const MSG={full:'That slot just filled up. Pick another time.',
                     limit:'That phone number already holds 3 bookings for this day. Call us for more.',
                     day_range:'Pick a date within the next 30 days.',
                     start_range:'That start time is outside our hours.',
                     contact:'Add your name and a 10 digit phone number.',
                     table_count:'Up to 4 tables per booking. Call for more.',
                     hours:'Up to 3 hours per booking. Call for longer.'};
          alert(MSG[out.error]||'That did not go through. Call or text us and we will set you up.');
          if(out.error==='full'){ window.__SLOT_CTX=null; ctx.refresh&&ctx.refresh();
            document.getElementById('modal').classList.remove('open');document.body.style.overflow=''; }
          return;
        }
        unlock();
      }catch(_){ unlock(); /* fall through to the email path */ }
    }
    const subject=`Rack: ${type} Request from ${g('fName')}`;
    const body=`Request: ${type}\nName: ${g('fName')}\nEmail: ${g('fEmail')}\nPhone: ${g('fPhone')}\nPreferred date: ${g('fDate')||"Flexible"}\nEstimated guests: ${g('fGuests')||"TBD"}\n\nDetails:\n${g('fMsg')}\n\nSent from the Rack website`;
    const inApp=/Instagram|FBAN|FBAV|FB_IAB/i.test(navigator.userAgent);
    if(!inApp) window.location.href=`mailto:${activeEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.getElementById('bookForm').style.display='none';
    document.getElementById('successEmail').textContent=activeEmail;
    const sPanel=document.getElementById('modalSuccess');
    if(inApp){
      sPanel.querySelector('h4').textContent='One tap to finish';
      sPanel.querySelector('p').innerHTML=`In-app browsers block email, so call or text <a href="tel:${CONFIG.phoneRaw}" style="color:#fff">${CONFIG.phone}</a> and we confirm on the spot, or copy your request and send it from your mail app.`;
      let cp=document.getElementById('copyReq');
      if(!cp){
        cp=document.createElement('button'); cp.id='copyReq'; cp.type='button';
        cp.className='pill pill-glass'; cp.style.margin='10px auto 0';
        sPanel.insertBefore(cp, sPanel.querySelector('.success-fallback'));
      }
      cp.textContent='Copy my request';
      cp.onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText('To: '+activeEmail+'\n'+subject+'\n\n'+body).then(()=>{cp.textContent='Copied';}); };
    }
    sPanel.classList.add('show');
  });
})();

/* ---------- render event-type cards (book page) ---------- */
(function(){
  const host=document.getElementById('events-types'); if(!host) return;
  host.innerHTML=EVENT_TYPES.map((ev,i)=>`
    <div class="mcard evt reveal d${i%4}" data-key="${ev.key}" role="button" tabindex="0" aria-label="Request ${ev.title}">
      <div class="num">${ballSVG(i+1,30)}</div>
      <h3>${ev.title}</h3>
      <p>${ev.desc}</p>
      <div class="go">Request this →</div>
    </div>`).join('');
  host.querySelectorAll('.evt').forEach(c=>{
    const open=()=>window.openBooking(c.dataset.key);
    c.addEventListener('click',open);
    c.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(); } });
  });
})();

/* ---------- direct booking from any [data-book] card ---------- */
document.querySelectorAll('[data-book]').forEach(c=>{
  c.addEventListener('click',e=>{
    if(typeof window.openBooking!=='function') return;
    e.preventDefault();
    window.openBooking(c.getAttribute('data-book'));
  });
});

/* ---------- render: the week at Rack (day balls 1 to 7) ---------- */
function renderWeek(){
  const host=document.getElementById('week-list'); if(!host) return;
  const todayName=new Date().toLocaleDateString('en-US',{weekday:'long'});
  host.innerHTML=WEEK.map((w,i)=>{
    const isToday=w.d===todayName;
    const link=w.url==='POSH'?CONFIG.posh:w.url;
    const act=link?`<a href="${link}" target="_blank" rel="noopener" class="pill ${isToday?'pill-solid':'pill-glass'} pill-sm">${w.urlLabel||'Open'}</a>`:'';
    return `<div class="lrow reveal${isToday?' tonight':''}">
      <div class="when"><span class="day-ball">${ballSVG(i+1,26)}</span><span class="wtxt">${isToday?'<span class="tn">Tonight</span>':''}<b>${w.d.slice(0,3).toUpperCase()}</b></span></div>
      <div class="what"><h3>${w.t}</h3><div class="sub">${w.sub}</div></div>
      <div class="act">${act}</div>
    </div>`;
  }).join('');
}

/* ---------- section marker slots + step balls ---------- */
(function(){
  // every [data-ball] section gets a .sec-ball slot the guide balls park in
  document.querySelectorAll('[data-ball]').forEach(sec=>{
    const n=+sec.getAttribute('data-ball'); if(!n) return;
    const rh=sec.querySelector('.row-head h2');
    if(rh){
      const big=sec.id==='week'; // the This Week ball leads the list, so it runs bigger
      rh.insertAdjacentHTML('afterbegin',`<span class="sec-ball sec-ball-inline${big?' big':''}">${ballSVG(n,big?40:30)}</span>`);
      return;
    }
    const mw=sec.querySelector('.mega-wrap')||sec.querySelector('.wrap');
    if(mw) mw.insertAdjacentHTML('afterbegin',`<div class="sec-ball">${ballSVG(n,44)}</div>`);
  });
  // numbered "how it works" steps become balls
  document.querySelectorAll('.steps .step .n').forEach((el,i)=>{ el.innerHTML=ballSVG(i+1,26); });
  // pages without the break canvas show their markers immediately
  if(!document.getElementById('fx-break')) document.documentElement.classList.add('balls-static');
})();

/* ---------- render: reviews carousel (real Google reviews only) ----------
   One rounded box; click through with the arrows or dots, or it
   shifts on its own every 5 seconds. Auto-advance pauses on hover
   and respects reduced motion. ---------- */
function renderReviews(){
  const sec=document.getElementById('reviews'); if(!sec) return;
  const host=document.getElementById('rv-box');
  if(!REVIEWS.length){ sec.style.display='none'; return; }
  sec.style.display='';
  const arrow=d=>`<svg viewBox="0 0 24 24"><path d="${d==='l'?'M15 4l-8 8 8 8':'M9 4l8 8-8 8'}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  host.innerHTML=`
    <div class="rv-box reveal" aria-roledescription="carousel" aria-label="Google reviews">
      <div class="rv-arrows">
        <button class="rv-arrow" id="rvPrev" aria-label="Previous review">${arrow('l')}</button>
        <button class="rv-arrow" id="rvNext" aria-label="Next review">${arrow('r')}</button>
      </div>
      <div class="rv-stage" id="rvStage">
        ${REVIEWS.map((r,i)=>`
        <div class="rvw${i===0?' active':''}" data-i="${i}">
          ${r.stars?`<div class="stars" aria-label="${r.stars} star review">${IC.star.repeat(r.stars)}</div>`:''}
          <p>${r.text}</p>
          <div class="who"><b>${r.name}</b> · Google review</div>
        </div>`).join('')}
      </div>
      <div class="rv-dots" id="rvDots">
        ${REVIEWS.map((_,i)=>`<button class="rv-dot${i===0?' on':''}" data-i="${i}" aria-label="Review ${i+1}"></button>`).join('')}
      </div>
      <p style="text-align:center;margin-top:18px"><a class="tlink" style="font-size:.9rem" target="_blank" rel="noopener" href="https://search.google.com/local/reviews?placeid=ChIJNTLETsALK4cRMZry5kdDOJw">Read all of them on Google</a></p>
    </div>`;
  const cards=[...host.querySelectorAll('.rvw')];
  const dots=[...host.querySelectorAll('.rv-dot')];
  const stage=document.getElementById('rvStage');
  // reserve the tallest card's height (re-measure once webfonts land,
  // so long cards like Shaun's never clip at the bottom)
  function fitStage(){
    let h=0; cards.forEach(c=>{ h=Math.max(h,c.offsetHeight); });
    if(h) stage.style.minHeight=(h+12)+'px';
  }
  requestAnimationFrame(fitStage);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>setTimeout(fitStage,50));
  addEventListener('resize',fitStage,{passive:true});
  let cur=0, timer=null;
  function go(i,manual){
    const next=(i+REVIEWS.length)%REVIEWS.length;
    if(next===cur) return;
    cards[cur].classList.add('exit'); cards[cur].classList.remove('active');
    cards[cur].setAttribute('aria-hidden','true');
    const old=cur; setTimeout(()=>cards[old].classList.remove('exit'),520);
    cards[next].classList.add('active');
    cards[next].removeAttribute('aria-hidden');
    dots[cur].classList.remove('on'); dots[next].classList.add('on');
    cur=next;
    if(manual) restart();
  }
  cards.forEach((c2,i2)=>{ if(i2!==0) c2.setAttribute('aria-hidden','true'); });
  function restart(){
    if(timer) clearInterval(timer);
    if(matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    timer=setInterval(()=>{ if(!document.hidden) go(cur+1); },5000);
  }
  document.getElementById('rvPrev').addEventListener('click',()=>go(cur-1,true));
  document.getElementById('rvNext').addEventListener('click',()=>go(cur+1,true));
  dots.forEach(d=>d.addEventListener('click',()=>go(+d.dataset.i,true)));
  // swipe: the card follows the finger, advances past 60px, snaps back otherwise
  let sx=0,sy=0,dx=0,dragging=false;
  stage.addEventListener('pointerdown',e=>{
    sx=e.clientX; sy=e.clientY; dx=0; dragging=true;
    try{ stage.setPointerCapture(e.pointerId); }catch(_){}
    cards[cur].classList.add('drag');
  });
  stage.addEventListener('pointermove',e=>{
    if(!dragging) return;
    dx=e.clientX-sx;
    if(Math.abs(dx)>Math.abs(e.clientY-sy)) cards[cur].style.transform='translateX('+dx+'px)';
  });
  function endDrag(){
    if(!dragging) return;
    dragging=false;
    const c=cards[cur];
    c.classList.remove('drag'); c.style.transform='';
    if(dx<-40) go(cur+1,true);
    else if(dx>40) go(cur-1,true);
    dx=0;
  }
  stage.addEventListener('pointerup',endDrag);
  stage.addEventListener('pointercancel',endDrag);
  const box=host.querySelector('.rv-box');
  box.addEventListener('mouseenter',()=>{ if(timer) clearInterval(timer); timer=null; });
  box.addEventListener('mouseleave',restart);
  box.addEventListener('focusin',()=>{ if(timer) clearInterval(timer); timer=null; });
  box.addEventListener('focusout',restart);
  restart();
  const agg=document.getElementById('rv-agg');
  if(agg&&window.__RV_META){
    agg.innerHTML=`<span class="score">${window.__RV_META.rating}</span>
      <span>from ${window.__RV_META.count} Google reviews</span>`;
  }
}

/* ---------- render: highlight videos (Rack's own footage) ---------- */
function renderVideos(){
  const sec=document.getElementById('highlights'); if(!sec) return;
  const host=document.getElementById('vgrid');
  if(!VIDEOS.length){ sec.style.display='none'; return; }
  sec.style.display='';
  host.innerHTML=VIDEOS.map((v,i)=>`
    <div class="vcard reveal d${i%3}">
      <video src="${v.src}" ${v.poster?`poster="${v.poster}"`:''} preload="metadata" playsinline muted loop></video>
      <button class="vplay" aria-label="Play ${v.label||'highlight video'}">${IC.play}</button>
    </div>`).join('');
  host.querySelectorAll('.vcard').forEach(card=>{
    const vid=card.querySelector('video');
    card.querySelector('.vplay').addEventListener('click',()=>{
      host.querySelectorAll('video').forEach(o=>{ if(o!==vid){o.pause(); o.closest('.vcard').classList.remove('playing');} });
      card.classList.add('playing');
      vid.play();
    });
    vid.addEventListener('click',()=>{ vid.pause(); card.classList.remove('playing'); });
  });
}

/* ---------- viewport ticker: scroll reveals + typewriter triggers ---------- */
let fxLast=0;
function fxTick(){
  const vh=innerHeight||document.documentElement.clientHeight||800;
  for(const el of document.querySelectorAll('.reveal:not(.in)')){
    const r=el.getBoundingClientRect();
    if((r.width||r.height) && r.top<vh*.92 && r.bottom>0) el.classList.add('in');
  }
  if(window.__fxTypeCheck) window.__fxTypeCheck(vh);
}
function fxSchedule(){ const n=Date.now(); if(n-fxLast>90){ fxLast=n; fxTick(); } }
addEventListener('scroll',fxSchedule,{passive:true});
addEventListener('resize',fxSchedule,{passive:true});
fxTick();
setInterval(fxTick,500); // safety net for in-app browsers that swallow scroll events

/* ---------- tonight fast path (council consensus: answer
   open-now, tonight's program and how to act, above the fold) ---------- */
(function(){
  const meta=document.querySelector('.hero-meta'); if(!meta) return;
  const now=new Date(); const dow=now.getDay();
  const HOURS={1:[16,25],2:[16,25],3:[11.5,25],4:[11.5,26],5:[11.5,26],6:[14,26],0:[14,25]};
  const y=(dow+6)%7; const [o,c]=HOURS[dow]; const [oy,cy]=HOURS[y===0?0:(dow+6)%7]||[0,0];
  const h=now.getHours()+now.getMinutes()/60;
  const yClose=(HOURS[(dow+6)%7]||[0,24])[1];
  const afterMidnight=h<(yClose-24);
  const openNow=(h>=o&&h<Math.min(c,24)) || afterMidnight;
  const closeFor=cc=>cc>24?((cc-24)+' AM'):((cc===24?12:cc-12)+' PM');
  const closeT=afterMidnight?closeFor(yClose):closeFor(c);
  const tonight=WEEK[(dow+6)%7];
  const line=document.createElement('span');
  line.className='tonight-line';
  line.innerHTML=(openNow?'Open now until '+closeT:'Opens at '+(o%1? Math.floor(o)+':30':(o>12?o-12:o))+(o>=12?' PM':' AM'))+
    (tonight?' <span class="dot">·</span> Tonight: '+tonight.t:'');
  meta.insertBefore(line,meta.firstChild);
  const d=document.createElement('span');d.className='dot';d.textContent='·';
  meta.insertBefore(d,meta.children[1]);
})();

/* ---------- hours ---------- */
(function(){
  const host=document.getElementById('hours'); if(!host) return;
  const todayName=new Date().toLocaleDateString('en-US',{weekday:'long'});
  host.innerHTML=CONFIG.hours.map(h=>`
    <div class="hrow${h.d===todayName?' today':''}"><span class="d">${h.d}</span><span class="t">${h.t}</span></div>`).join('');
})();

/* ---------- load real data files, then render ---------- */
renderWeek();
fetch('reviews.json?t='+Date.now())
  .then(r=>r.ok?r.json():null).catch(()=>null)
  .then(j=>{
    if(j&&Array.isArray(j.reviews)&&j.reviews.length){ REVIEWS=j.reviews; window.__RV_META=j.meta||null; }
    renderReviews();
  });
renderVideos();

/* ---------- console signature ---------- */
console.log('%cRACK','font:400 26px "DM Serif Display",serif;color:#D1B575');
console.log("%cOld Town Scottsdale's billiards lounge",'color:#fff');

window.RACK = { CONFIG, WEEK, EVENT_TYPES, IC, ballSVG };

/* ---------- clickable occasion cards (private events) ---------- */
document.querySelectorAll('.occ-card').forEach(card=>{
  const toggle=card.querySelector('.occ-toggle');
  const setOpen=open=>{
    card.classList.toggle('open',open);
    if(toggle) toggle.setAttribute('aria-expanded',String(open));
  };
  card.addEventListener('click',e=>{
    const cta=e.target.closest('.occ-cta');
    if(cta){
      if(typeof window.openBooking==='function') window.openBooking(cta.getAttribute('data-book'));
      return;
    }
    if(e.target.closest('.occ-toggle')||!card.classList.contains('open')) setOpen(!card.classList.contains('open'));
  });
});

/* ---------- the racked game on the table (the logo's rack, on the felt) ---------- */
(function(){
  const pt=document.querySelector('.pool-table'); if(!pt) return;
  const W=158, d=W/5.35, r=d/2, rowH=d*0.87;
  const H=rowH*4+d;
  let html='<div class="felt-rack" aria-hidden="true" style="height:'+Math.round(H)+'px">';
  html+='<svg class="frame" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="50,99 99,3 1,3" fill="none" stroke="#141519" stroke-width="3.6" stroke-linejoin="round" opacity=".92"/></svg>';
  let n=1;
  for(let row=0;row<5;row++){
    for(let i=0;i<=row;i++){
      const x=W/2+(i-row/2)*d-r, y=(4-row)*rowH;
      html+='<span class="fb" style="left:'+x.toFixed(1)+'px;top:'+y.toFixed(1)+'px">'+ballSVG(n++,Math.round(d))+'</span>';
    }
  }
  html+='</div>';
  const firstGrid=pt.querySelector('.mgrid-3');
  if(firstGrid) firstGrid.insertAdjacentHTML('beforebegin',html);
})();

/* ---------- slot picker (book page): real hours, real rates ----------
   Day rate $8/hr to 7 PM; nights $15/hr Sun-Thu, $18/hr Fri-Sat
   (site pricing, pending Ed's confirm). Requests go through the
   booking modal; payment happens at the table until a payments
   platform is connected. ---------- */
(function(){
  const host=document.getElementById('slot-picker'); if(!host) return;
  // open/close in 24h decimal per weekday, Sun=0 (close past midnight = >24)
  const HOURS={1:[16,25],2:[16,25],3:[11.5,25],4:[11.5,26],5:[11.5,26],6:[14,26],0:[14,25]};
  const fmt=h=>{const hh=h%24;const ap=hh>=12?'PM':'AM';let d=Math.floor(hh%12);if(d===0)d=12;return d+(h%1?':30':'')+' '+ap;};
  const rate=(dow,h)=>{
    if(h>=11.5&&h<16&&(dow===3||dow===4||dow===5)) return 5;  // weekday lunch
    if(h<19&&h>=8) return 8;
    return (dow===5||dow===6)?18:15;
  };
  const days=[];const now=new Date();
  for(let i=0;i<7;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);days.push(d);}
  let selDay=0, selSlot=null, selTables='1', selHours='2';
  function slotsFor(d){
    const dow=d.getDay();const [open,close]=HOURS[dow];const out=[];
    const nowH=now.getHours()+now.getMinutes()/60;
    for(let h=Math.ceil(open);h<=close-1;h++){
      const past=(d.toDateString()===now.toDateString())&&(h<nowH+0.5);
      out.push({h,label:fmt(h),rate:rate(dow,h),past});
    }
    return out;
  }
  const LIVE=()=>window.RESERVE&&window.RESERVE.url&&window.RESERVE.anonKey;
  const CAP=()=>(window.RESERVE&&window.RESERVE.capacity)||10;
  let avail=null; // hour_slot -> booked, for the selected day (live mode)
  async function fetchAvail(d){
    if(!LIVE()){avail=null;return;}
    try{
      const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const r=await fetch(window.RESERVE.url+'/rest/v1/rpc/reserve_availability',{method:'POST',
        headers:{'Content-Type':'application/json','apikey':window.RESERVE.anonKey,'Authorization':'Bearer '+window.RESERVE.anonKey},
        body:JSON.stringify({p_day:iso})});
      if(!r.ok) throw 0;
      const rows=await r.json();
      avail={}; rows.forEach(x=>{avail[x.hour_slot]=x.booked;});
    }catch(_){ avail=null; }
  }
  function render(){
    const d=days[selDay];
    host.innerHTML=`
      <div class="slot-days">${days.map((dd,i)=>`
        <button class="slot-day${i===selDay?' on':''}" data-i="${i}">
          ${i===0?'Today':dd.toLocaleDateString('en-US',{weekday:'short'})}
          <small>${dd.toLocaleDateString('en-US',{month:'short',day:'numeric'})}</small>
        </button>`).join('')}
      </div>
      <div class="slot-grid">${slotsFor(d).map(s=>{
        const booked=avail?(avail[s.h]||0):null;
        const full=booked!==null&&booked>=CAP();
        const left=booked!==null?CAP()-booked:null;
        const tag=full?'Full':(left!==null&&left<=3?left+' left · $'+s.rate+'/hr':'$'+s.rate+'/hr per table');
        return `<button class="slot${selSlot===s.h?' on':''}${(s.past||full)?' gone':''}" data-h="${s.h}">${s.label}<small>${tag}</small></button>`;}).join('')}
      </div>
      <div class="slot-bar">
        <div class="slot-pick"><label>Tables</label>
          <select id="slotTables">${['1','2','3','4'].map(v=>`<option${v===selTables?' selected':''}>${v}</option>`).join('')}</select></div>
        <div class="slot-pick"><label>Hours</label>
          <select id="slotHours">${(()=>{const dow2=d.getDay();const close=HOURS[dow2][1];const maxH=selSlot===null?3:Math.max(1,Math.min(3,Math.floor(close-selSlot)));return ['1','2','3'].filter(v=>+v<=maxH).map(v=>`<option${v===selHours?' selected':''}>${v}</option>`).join('');})()}</select></div>
        <button class="pill pill-solid" id="slotGo" ${selSlot===null?'disabled style="opacity:.45;pointer-events:none"':''}>Request This Slot</button>
      </div>
      <p class="slot-note">Running late? Your table holds for a 10 minute grace period. Ages 21 &amp; over after 7 PM. Weekday lunch runs $5 per hour pool, 11:30 AM to 4 PM.</p>`;
    host.querySelectorAll('.slot-day').forEach(b=>b.addEventListener('click',()=>{selDay=+b.dataset.i;selSlot=null;fetchAvail(days[selDay]).then(()=>{render();const f=host.querySelector('.slot-day.on');if(f)f.focus();});}));
    host.querySelectorAll('.slot:not(.gone)').forEach(b=>b.addEventListener('click',()=>{selSlot=+b.dataset.h;render();const f=host.querySelector('.slot.on');if(f)f.focus();}));
    const tSel=document.getElementById('slotTables'), hSel=document.getElementById('slotHours');
    if(tSel) tSel.addEventListener('change',()=>{selTables=tSel.value;});
    if(hSel) hSel.addEventListener('change',()=>{selHours=hSel.value;});
    const go=document.getElementById('slotGo');
    if(go) go.addEventListener('click',()=>{
      if(selSlot===null||typeof window.openBooking!=='function') return;
      const dd=days[selDay];const dow=dd.getDay();
      window.openBooking('table');
      const iso=dd.getFullYear()+'-'+String(dd.getMonth()+1).padStart(2,'0')+'-'+String(dd.getDate()).padStart(2,'0');
      const f=document.getElementById('fDate'); if(f) f.value=iso;
      const t=document.getElementById('slotTables').value, hr=document.getElementById('slotHours').value;
      let cost=0; for(let k=0;k<+hr;k++) cost+=rate(dow,selSlot+k);
      const m=document.getElementById('fMsg');
      if(m) m.value='Table time request: '+fmt(selSlot)+' start on '+dd.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+', '+t+' table(s) for '+hr+' hour(s). Estimated $'+(cost*+t)+' total at the posted per-table rates.';
      window.__SLOT_CTX=LIVE()?{day:iso,start:selSlot,hours:+hr,tables:+t,refresh:()=>fetchAvail(days[selDay]).then(render)}:null;
      const kicker=document.querySelector('.modal-top .k');
      if(kicker) kicker.textContent=LIVE()?'Instant reservation':'Reservation & Event Request';
    });
  }
  render();
})();
