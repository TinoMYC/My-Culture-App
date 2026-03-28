'use client';

import { useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import Image from 'next/image';

// ── Constants ─────────────────────────────────────────────────────────────────
const SW       = 20;
const CR       = 8;
const DR       = 6;
const ACTIVE_R = 10;

const COLORS = {
  blue:   '#0661FF',
  red:    '#FF0606',
  yellow: '#FFF706',
  green:  '#81E886',
  pink:   '#FEAEEA',
  black:  '#000000',
  active: '#F4E79F',
} as const;

// ── Helpers ───────────────────────────────────────────────────────────────────
function roundedPath(pts: number[][], r: number): string {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    if (i === pts.length - 1) {
      d += ` L${pts[i][0]},${pts[i][1]}`;
    } else {
      const [px, py] = pts[i - 1];
      const [cx, cy] = pts[i];
      const [nx, ny] = pts[i + 1];
      const dx1 = cx - px, dy1 = cy - py;
      const dx2 = nx - cx, dy2 = ny - cy;
      const l1  = Math.hypot(dx1, dy1);
      const l2  = Math.hypot(dx2, dy2);
      const mr  = Math.min(r, l1 / 2, l2 / 2);
      const ax  = (cx - (dx1 / l1) * mr).toFixed(1);
      const ay  = (cy - (dy1 / l1) * mr).toFixed(1);
      const bx  = (cx + (dx2 / l2) * mr).toFixed(1);
      const by  = (cy + (dy2 / l2) * mr).toFixed(1);
      d += ` L${ax},${ay} Q${cx},${cy} ${bx},${by}`;
    }
  }
  return d;
}

// ── Precomputed SVG paths ─────────────────────────────────────────────────────
const P = {
  red:        roundedPath([[-251,1304],[444,832],[544,765],[544,653],[725,109],[1880,109]], CR),
  blue:       roundedPath([[-242,-508],[157,396],[273,397],[745,653],[745,773],[1880,778]], CR),
  yellow:     roundedPath([[223,-600],[223,221],[406,296],[1048,589],[1880,589]], CR),
  pink:       roundedPath([[492,-600],[492,296],[956,653],[956,861],[1847,1153]], CR),
  green:      roundedPath([[-250,1280],[194,821],[356,653],[864,235],[1100,235],[1880,235]], CR),
  green2:     roundedPath([[1117,-600],[1100,235]], CR),
  blackLeft:  roundedPath([[-600,529],[270,534]], CR),
  blackRight: roundedPath([[1009,422],[1880,422]], CR),
};

// ── Station dots ──────────────────────────────────────────────────────────────
const STATIONS = [
  { id: 'dot-tyler',    cx: 120,  cy: 307 },
  { id: 'dot-gf',       cx: 444,  cy: 832 },
  { id: 'dot-wrexham',  cx: 745,  cy: 713 },
  { id: 'dot-shoedog',  cx: 942,  cy: 109 },
  { id: 'dot-virgil',   cx: 1111, cy: 232 },
  { id: 'dot-badbunny', cx: 242,  cy: 773 },
];

// ── Station labels ────────────────────────────────────────────────────────────
const LABELS = [
  { id: 'lbl-tyler',    text: 'TYLER',     left: 133,  top: 299 },
  { id: 'lbl-gf',       text: 'GF',        left: 456,  top: 824 },
  { id: 'lbl-wrexham',  text: 'WREXHAM',   left: 757,  top: 705 },
  { id: 'lbl-shoedog',  text: 'SHOE DOG',  left: 900,  top: 121 },
  { id: 'lbl-virgil',   text: 'VIRGIL',    left: 1055, top: 224 },
  { id: 'lbl-badbunny', text: 'BAD BUNNY', left: 254,  top: 766 },
];

// ── Info card data ────────────────────────────────────────────────────────────
const CARDS = [
  {
    id: 'card-tyler', dotId: 'dot-tyler',
    logo: '/logos/spotify.svg', logoAlt: 'Spotify',
    type: 'Album · Spotify',
    title: 'Call Me If You Get Lost',
    artist: 'Tyler, the Creator',
  },
  {
    id: 'card-gf', dotId: 'dot-gf',
    logo: '/logos/netflix.svg', logoAlt: 'Netflix',
    type: 'Série · Netflix',
    title: "Queen's Gambit",
    artist: 'Anya Taylor-Joy',
  },
  {
    id: 'card-wrexham', dotId: 'dot-wrexham',
    logo: '/logos/disney.svg', logoAlt: 'Disney+',
    type: 'Documentaire · Disney+',
    title: 'Welcome to Wrexham',
    artist: 'Reynolds & McElhenney',
  },
  {
    id: 'card-shoedog', dotId: 'dot-shoedog',
    logo: '/logos/amazon.svg', logoAlt: 'Amazon',
    type: 'Livre · Amazon',
    title: 'Shoe Dog',
    artist: 'Phil Knight',
  },
  {
    id: 'card-virgil', dotId: 'dot-virgil',
    logo: null, logoAlt: '',
    type: 'Interview · YouTube',
    title: 'Virgil Abloh',
    artist: 'ComplexCon 2017',
  },
  {
    id: 'card-badbunny', dotId: 'dot-badbunny',
    logo: null, logoAlt: '',
    type: 'Concert · YouTube',
    title: 'Bad Bunny',
    artist: 'NPR Tiny Desk',
  },
];

// ── Clip path d-string ────────────────────────────────────────────────────────
// Card: left=270 top=240 right=1009 bottom=561 rx=27
const CLIP_D =
  'M -600,-600 H 1880 V 1400 H -600 Z ' +
  'M 297,240 H 982 A 27,27 0 0 1 1009,267 V 534 ' +
  'A 27,27 0 0 1 982,561 H 297 A 27,27 0 0 1 270,534 ' +
  'V 267 A 27,27 0 0 1 297,240 Z';

// ── Component ─────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const stageRef    = useRef<HTMLDivElement>(null);
  const currentCard = useRef<string | null>(null);
  const pulseTLs    = useRef<Record<string, gsap.core.Timeline>>({});

  // ── Card close (stable ref — used in JSX onClick) ─────────────────────────
  const closeCard = useCallback((cardId: string) => {
    const el    = document.getElementById(cardId) as HTMLElement | null;
    const dotId = el?.dataset.dotId;
    gsap.to('#' + cardId, {
      opacity: 0, scaleX: 0, scaleY: 0.85, duration: 0.28, ease: 'power2.in',
      onComplete: () => {
        if (el) el.style.pointerEvents = 'none';
      },
    });
    currentCard.current = null;
    if (dotId) pulseTLs.current[dotId]?.play();
  }, []);

  // ── Card open ─────────────────────────────────────────────────────────────
  const openCard = useCallback((cardId: string, dotId: string) => {
    // Close whatever is open
    if (currentCard.current && currentCard.current !== cardId) {
      const prev      = currentCard.current;
      const prevDotId = (document.getElementById(prev) as HTMLElement | null)?.dataset.dotId;
      gsap.to('#' + prev, {
        opacity: 0, scaleX: 0, scaleY: 0.85, duration: 0.2, ease: 'power2.in',
        onComplete: () => {
          const prevEl = document.getElementById(prev);
          if (prevEl) prevEl.style.pointerEvents = 'none';
          if (prevDotId) pulseTLs.current[prevDotId]?.play();
        },
      });
    }
    currentCard.current = cardId;
    pulseTLs.current[dotId]?.pause();
    const el = document.getElementById(cardId);
    if (el) el.style.pointerEvents = 'auto';
    gsap.set('#' + cardId, { xPercent: -50, yPercent: -50, scaleX: 0, scaleY: 0.85 });
    gsap.to( '#' + cardId, { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.42, ease: 'back.out(1.2)' });
  }, []);

  // ── Effect: scale + GSAP intro ────────────────────────────────────────────
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    // Viewport scale
    const resize = () => {
      const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800) * 0.82;
      stage.style.transform       = `scale(${s})`;
      stage.style.transformOrigin = 'center center';
    };
    resize();
    window.addEventListener('resize', resize);

    // Init stroke-dash on all lines
    const lineIds = ['l-red','l-blue','l-yellow','l-pink','l-green','l-green2','l-black-left','l-black-right'];
    lineIds.forEach(id => {
      const el = document.getElementById(id) as SVGPathElement | null;
      if (!el) return;
      const len = el.getTotalLength() + 20;
      el.style.strokeDasharray  = `${len}`;
      el.style.strokeDashoffset = `${len}`;
    });

    // Init card positions
    gsap.set('#g-map',    { opacity: 0.18 });
    gsap.set('.info-card', { xPercent: -50, yPercent: -50 });

    // ── Pulse helpers ────────────────────────────────────────────────────────
    const createPulse = (dotId: string) => {
      const tl = gsap.timeline({ repeat: -1 });
      tl.to('#' + dotId, { attr: { r: ACTIVE_R * 1.55 }, duration: 0.5, ease: 'power1.inOut' })
        .to('#' + dotId, { attr: { r: ACTIVE_R          }, duration: 0.5, ease: 'power1.inOut' });
      pulseTLs.current[dotId] = tl;
    };

    const startAllPulses = () => {
      STATIONS.forEach(({ id }) => {
        gsap.set('#' + id, {
          attr: { r: ACTIVE_R, fill: COLORS.active, stroke: '#111111', 'stroke-width': '3.5' },
        });
        createPulse(id);
      });
    };

    // ── Click registration ───────────────────────────────────────────────────
    const registerClicks = () => {
      CARDS.forEach(({ id: cardId, dotId }) => {
        const dotEl = document.getElementById(dotId);
        if (!dotEl) return;
        dotEl.addEventListener('click', () => {
          if (currentCard.current === cardId) closeCard(cardId);
          else openCard(cardId, dotId);
        });
      });
    };

    // ── Intro timeline (~7s) ─────────────────────────────────────────────────
    const intro = gsap.timeline({ delay: 0.5 });

    intro.to(['#dot-tyler',    '#lbl-tyler'],    { opacity: 1, duration: 0.001 });
    intro.to('#l-red',    { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' });
    intro.to(['#dot-gf',       '#lbl-gf'],       { opacity: 1, duration: 0.001 });
    intro.to('#l-blue',   { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' });
    intro.to(['#dot-wrexham',  '#lbl-wrexham'],  { opacity: 1, duration: 0.001 });
    intro.to('#l-yellow', { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' });
    intro.to(['#dot-shoedog',  '#lbl-shoedog'],  { opacity: 1, duration: 0.001 });
    intro.to('#l-pink',   { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' });
    intro.to(['#dot-virgil',   '#lbl-virgil'],   { opacity: 1, duration: 0.001 });
    intro.to(['#l-green', '#l-green2'], { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' });
    intro.to(['#dot-badbunny', '#lbl-badbunny'], { opacity: 1, duration: 0.001 });
    intro.to('#g-map', { opacity: 0.35, duration: 1.0, ease: 'power1.inOut' });
    intro.to(['#l-black-left', '#l-black-right'],
             { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, '<');
    intro.call(() => {
      startAllPulses();
      registerClicks();
    });

    return () => {
      window.removeEventListener('resize', resize);
      intro.kill();
      Object.values(pulseTLs.current).forEach(tl => tl.kill());
    };
  }, [closeCard, openCard]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Stage (scaled) ── */}
      <div
        ref={stageRef}
        style={{ position: 'relative', width: 1280, height: 800, flexShrink: 0, overflow: 'visible' }}
      >
        {/* SVG subway map */}
        <svg
          id="map"
          viewBox="0 0 1280 800"
          xmlns="http://www.w3.org/2000/svg"
          style={{ position: 'absolute', top: 0, left: 0, width: 1280, height: 800, overflow: 'visible' }}
        >
          <defs>
            <clipPath id="clip-outside-card">
              <path clipRule="evenodd" d={CLIP_D} />
            </clipPath>
          </defs>

          {/* Map group (opacity controlled by GSAP) */}
          <g id="g-map">
            <g id="g-lines" clipPath="url(#clip-outside-card)">
              {[
                { id: 'l-red',         d: P.red,        stroke: COLORS.red    },
                { id: 'l-blue',        d: P.blue,       stroke: COLORS.blue   },
                { id: 'l-yellow',      d: P.yellow,     stroke: COLORS.yellow },
                { id: 'l-pink',        d: P.pink,       stroke: COLORS.pink   },
                { id: 'l-green',       d: P.green,      stroke: COLORS.green  },
                { id: 'l-green2',      d: P.green2,     stroke: COLORS.green  },
                { id: 'l-black-left',  d: P.blackLeft,  stroke: COLORS.black  },
                { id: 'l-black-right', d: P.blackRight, stroke: COLORS.black  },
              ].map(({ id, d, stroke }) => (
                <path
                  key={id} id={id} d={d}
                  stroke={stroke} strokeWidth={SW}
                  fill="none" strokeLinecap="round" strokeLinejoin="round"
                  /* Large initial dash = path is hidden until GSAP sets real length */
                  strokeDasharray="99999" strokeDashoffset="99999"
                />
              ))}
            </g>
          </g>

          {/* Station dots (outside g-map → own opacity) */}
          <g id="g-stations">
            {STATIONS.map(({ id, cx, cy }) => (
              <circle
                key={id} id={id}
                cx={cx} cy={cy} r={DR}
                fill={COLORS.active} stroke="#000000" strokeWidth={2}
                style={{ opacity: 0, cursor: 'pointer' }}
              />
            ))}
          </g>
        </svg>

        {/* Station labels */}
        <div
          style={{
            position: 'absolute', top: 0, left: 0,
            width: 1280, height: 800, pointerEvents: 'none',
          }}
        >
          {LABELS.map(({ id, text, left, top }) => (
            <div
              key={id} id={id}
              style={{
                position: 'absolute', left, top,
                fontSize: 10, fontWeight: 700, letterSpacing: '0.1em',
                color: '#111', opacity: 0, whiteSpace: 'nowrap',
                textTransform: 'uppercase',
              }}
            >
              {text}
            </div>
          ))}
        </div>

        {/* Waitlist form card */}
        <div
          id="form-card"
          style={{
            position: 'absolute', left: 270, top: 240, width: 739, height: 321,
            border: '1.5px solid #000', borderRadius: 27, background: '#FFFDEF', zIndex: 30,
          }}
        >
          <div style={{
            fontWeight: 700, fontSize: 39, letterSpacing: '0.04em',
            position: 'absolute', top: 42, left: 253, whiteSpace: 'nowrap',
          }}>
            MY CULTURE
          </div>
          <div style={{
            fontWeight: 400, fontSize: 36,
            position: 'absolute', top: 120, left: 39, whiteSpace: 'nowrap',
          }}>
            Find content you will love. Instantly.
          </div>
          <button style={{
            position: 'absolute', left: 39, top: 221, width: 321, height: 68,
            background: '#000', color: '#fff', border: 'none', borderRadius: 11,
            fontSize: 18, fontWeight: 700, letterSpacing: '0.04em',
            cursor: 'pointer', fontFamily: 'inherit',
          }}>
            Join the waitlist
          </button>
          <input
            type="email" placeholder="xxxx@gmail.com"
            style={{
              position: 'absolute', left: 374, top: 221, width: 326, height: 68,
              background: 'transparent', border: '1.5px solid #000', borderRadius: 11,
              padding: '0 20px', fontSize: 18, fontFamily: 'inherit', outline: 'none',
            }}
          />
        </div>
      </div>

      {/* ── Info cards — fixed, not inside the scaled stage ── */}
      {CARDS.map(({ id, dotId, logo, logoAlt, type, title, artist }) => (
        <div key={id} id={id} className="info-card" data-dot-id={dotId}>
          <button className="card-close-btn" onClick={() => closeCard(id)}>&#10005;</button>

          <div className="ic-logo-wrap">
            {logo ? (
              <Image
                className="ic-logo"
                src={logo} alt={logoAlt}
                width={80} height={22}
                style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
              />
            ) : (
              <span className="yt-text">
                You<span className="yt-red">Tube</span>
              </span>
            )}
          </div>

          <div className="ic-type">{type}</div>
          <div className="ic-title">{title}</div>
          <div className="ic-artist">{artist}</div>
          <div className="ic-desc">[Description à compléter]</div>
        </div>
      ))}
    </>
  );
}
