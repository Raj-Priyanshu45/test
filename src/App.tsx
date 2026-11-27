import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import {
  chapters,
  choices,
  craft,
  money,
  notes,
  price,
  specs,
  standard,
  inscription,
  code,
  readEdition,
  sanitize,
  proof,
  type Selection,
} from './content';
import { endpoint } from './requests';
import { PieceFields, ShareTools, Crown, Wrist, Tilt, FolioRegister } from './collector';
import { PerfPanel } from './perf';

export const stageState = {
  progress: 0,
  rail: 0,
  ledgerY: 0,
  flip: false,
  studio: false,
  piece: '01',
  initials: '',
  winding: 0,
  windCrown: null as ((turns: number) => void) | null,
  tilt: [0, 0],
  section: 'hero',
  selection: standard,
  pointer: [0, 0],
  reduced: false,
  chapterJump: null as ((i: number) => void) | null,
  galleryJump: null as ((i: number) => void) | null,
};
const orient = (x: number, y: number) => {
  stageState.tilt = [x, y];
};
const importScene = () => import('./scene/WatchScene');
let sceneModule: ReturnType<typeof importScene> | undefined;
const loadScene = () => (sceneModule ??= importScene());
const Scene = lazy(loadScene);
function Icon({ kind = 'arrow', size = 18 }: { kind?: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    diagonal: <path d="M6 18 18 6M7 6h11v11" />,
    down: <path d="M12 3v17m-5-6 5 6 5-6" />,
    left: <path d="m14 5-7 7 7 7" />,
    right: <path d="m10 5 7 7-7 7" />,
    sound: (
      <>
        <path d="M3 10v4h3l4 4V6l-4 4H3Z" />
        <path d="M14 9q3 3 0 6m3-9q6 6 0 12" />
      </>
    ),
    mute: (
      <>
        <path d="M3 10v4h3l4 4V6l-4 4H3Z" />
        <path d="m15 9 6 6m0-6-6 6" />
      </>
    ),
    menu: <path d="M3 8h18M3 16h18" />,
    close: <path d="m5 5 14 14M19 5 5 19" />,
    check: <path d="m4 12 5 5L20 6" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[kind]}
    </svg>
  );
}
function Mark() {
  return (
    <svg
      className="maker-mark"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
    >
      <path d="M4 7h11m-8 0v24m6-24v24M4 31h12M8 19h15M16 7h9m-7 0 9 24 9-24m-6 0h9M13 7l11 28" />
    </svg>
  );
}
function Brand() {
  return (
    <a href="#top" className="brand">
      <Mark />
      <span>
        HALDEN <i>&</i> VOSS <small>VALLÉE DE JOUX</small>
      </span>
    </a>
  );
}
function Label({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span />
      {children}
    </div>
  );
}
function Exposure() {
  return (
    <div className="exposure" aria-hidden="true">
      <span />
    </div>
  );
}
function Header() {
  const [open, set] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu.current?.open) {
        menu.current.open = false;
        toggle.current?.focus();
      }
    };
    const outside = (event: Event) => {
      if (menu.current?.open && !menu.current.contains(event.target as Node))
        menu.current.open = false;
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', outside);
    window.addEventListener('focusin', outside);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('focusin', outside);
    };
  }, []);
  const links = (
    <>
      <a href="#movement">Movement</a>
      <a href="#craft">Craft</a>
      <a href="#configure">Configure</a>
    </>
  );
  return (
    <header className={open ? 'site-head menu-open' : 'site-head'}>
      <div className="nav-inner">
        <Brand />
        <nav aria-label="Main navigation" className="main-nav">
          {links}
        </nav>
        <a className="nav-reserve" href="#reserve">
          Reserve yours <Icon kind="diagonal" size={15} />
        </a>
        <details
          ref={menu}
          className="mobile-menu"
          onToggle={(event) => set(event.currentTarget.open)}
        >
          <summary
            ref={toggle}
            className="menu-toggle"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
          >
            <Icon kind={open ? 'close' : 'menu'} />
          </summary>
          <nav
            aria-label="Mobile navigation"
            onClick={(event) => {
              const link = (event.target as Element).closest('a');
              if (!link || !menu.current) return;
              menu.current.open = false;
              document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
            }}
          >
            {links}
          </nav>
        </details>
      </div>
    </header>
  );
}
function Sound() {
  const [on, set] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!on) return;
    const tick = (kind: 'balance' | 'ratchet' | 'click') => {
      const ctx = audio.current;
      if (!ctx || ctx.state !== 'running' || document.hidden) return;
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      const [start, end, volume] =
        kind === 'ratchet'
          ? [1820, 540, 0.026]
          : kind === 'click'
            ? [670, 220, 0.012]
            : [910, 430, 0.004];
      osc.type = kind === 'ratchet' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(start, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(end, ctx.currentTime + 0.035);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    };
    let alive = true,
      beat = -1,
      remove: (() => void) | undefined;
    const ratchet = () => tick('ratchet'),
      click = (event: Event) => {
        if ((event.target as Element).closest('button,label,a,select')) tick('click');
      };
    const visibility = () => {
      const context = audio.current;
      if (context) void (document.hidden ? context.suspend() : context.resume()).catch(() => {});
    };
    tick('click');
    window.addEventListener('hv-ratchet', ratchet);
    document.addEventListener('click', click);
    document.addEventListener('visibilitychange', visibility);
    void import('gsap').then(({ gsap }) => {
      if (!alive) return;
      const pulse = () => {
        const next = Math.floor(Date.now() / 125);
        if (next !== beat && !document.hidden && stageState.section) {
          beat = next;
          tick('balance');
        }
      };
      gsap.ticker.add(pulse);
      remove = () => gsap.ticker.remove(pulse);
    });
    return () => {
      alive = false;
      remove?.();
      window.removeEventListener('hv-ratchet', ratchet);
      document.removeEventListener('click', click);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [on]);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  return (
    <button
      className="sound"
      aria-pressed={on}
      onClick={async () => {
        if (on) {
          set(false);
          await audio.current?.suspend();
          return;
        }
        try {
          audio.current ??= new AudioContext();
          await audio.current.resume();
          set(true);
        } catch {
          set(false);
        }
      }}
    >
      <Icon kind={on ? 'sound' : 'mute'} size={15} />
      Sound {on ? 'on' : 'off'}
    </button>
  );
}
function Hero({
  still,
  systemStill,
  toggle,
}: {
  still: boolean;
  systemStill: boolean;
  toggle: () => void;
}) {
  return (
    <section id="top" className="hero">
      <div className="hero-field" />
      <div className="hero-inner wrap">
        <div className="hero-copy">
          <Label>Independent haute horlogerie</Label>
          <h1 aria-label="Calibre 01 Tourbillon">
            <span className="mask">
              <span>Calibre 01</span>
            </span>
            <span className="mask">
              <em>Tourbillon</em>
            </span>
          </h1>
          <p>
            A hand-wound tourbillon from the Vallée de Joux. Hand-finished in an edition of 88
            numbered pieces.
          </p>
          <div className="hero-links">
            <a className="gold-button magnetic" href="#reserve">
              <span>
                Reserve yours <Icon kind="diagonal" size={17} />
              </span>
            </a>
            <a className="text-link" href="#movement">
              Explore the movement <Icon kind="down" size={14} />
            </a>
          </div>
        </div>
        <div className="hero-visual" id="hero-art">
          <div className="draft-circle" />
          <img
            className="hero-plate"
            src="/art/hero.webp"
            alt="Calibre 01 with a petrol guilloché dial, titanium bezel and exposed tourbillon at six o’clock"
            width="940"
            height="960"
          />
          <div className="figure-note">
            <span />
            FIG. 01 <b>/</b> DIAL SIDE
          </div>
          <span className="register cross-one" />
          <span className="register cross-two" />
        </div>
      </div>
      <div className="hero-foot wrap">
        <a href="#movement" className="scroll-cue">
          <span className="scroll-mark" /> Scroll to discover
        </a>
        <span className="ref">
          REF. HV–01.TI.PT <i /> 46°36′ N, 6°13′ E
        </span>
        <div className="edition-controls">
          <button
            className="sound"
            aria-pressed={!still && !systemStill}
            disabled={systemStill}
            onClick={toggle}
          >
            Motion {still || systemStill ? 'off' : 'on'}
          </button>
          {!still && !systemStill && <Tilt set={orient} />}
          <Sound />
        </div>
      </div>
    </section>
  );
}
const figures = [
  ['72', 'h', 'Power reserve'],
  ['41', 'mm', 'Case diameter'],
  ['31', '', 'Movement jewels'],
  ['88', '', 'Numbered pieces'],
];
function Figures() {
  return (
    <section className="numbers" aria-label="Edition in figures">
      <div className="wrap figures">
        {figures.map(([n, u, title]) => (
          <div key={title}>
            <span className="value">
              <span className="sr">{n}</span>
              <span aria-hidden="true" data-count={n}>
                {n}
              </span>
              <i>{u}</i>
            </span>
            <span className="micro">{title}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
function Movement({ chapter, setChapter }: { chapter: number; setChapter: (i: number) => void }) {
  function select(i: number) {
    if (stageState.chapterJump) stageState.chapterJump(i);
    else {
      stageState.progress = [0.12, 0.38, 0.62, 0.87][i];
      setChapter(i);
    }
  }
  return (
    <section id="movement" tabIndex={-1} className="movement section">
      <div className="movement-stick">
        <Exposure />
        <div className="wrap move-grid">
          <div className="move-copy">
            <Label>01 / The movement</Label>
            <h2>
              Inside the <em>calibre.</em>
            </h2>
            <div className="chapter-nav" aria-label="Movement chapters">
              {chapters.map(([title], i) => (
                <button
                  key={title}
                  onClick={() => select(i)}
                  aria-pressed={chapter === i}
                  aria-label={`0${i + 1}, ${title}`}
                >
                  0{i + 1}
                </button>
              ))}
            </div>
            <div className="chapter-stack">
              {chapters.map(([name, title, copy], i) => (
                <article
                  className={chapter === i ? 'chapter current' : 'chapter'}
                  key={name}
                  data-chapter={i}
                >
                  <span className="micro">{name}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                  {i === 3 && <Crown drive={stageState} />}
                </article>
              ))}
            </div>
          </div>
          <div className="move-art gallery-frame" id="movement-art">
            <img
              src="/art/movement.webp"
              alt="The exposed HV–01 wheel train, bridges and ruby pivots"
              loading="lazy"
              width="700"
              height="650"
            />
            <span className="plate-caption">
              Fig. 02 <i /> Calibre HV–01
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
function Craft() {
  const [active, setActive] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const change = (e: Event) => setActive((e as CustomEvent<number>).detail);
    window.addEventListener('craft-index', change);
    return () => window.removeEventListener('craft-index', change);
  }, []);
  function jump(i: number) {
    i = Math.max(0, Math.min(4, i));
    if (stageState.galleryJump) stageState.galleryJump(i);
    else if (rail.current) {
      const first = rail.current.children[0];
      rail.current.scrollTo({
        left: i * (first.getBoundingClientRect().width + 18),
        behavior: 'instant',
      });
    }
    setActive(i);
  }
  return (
    <section id="craft" tabIndex={-1} className="craft section">
      <div className="craft-stick">
        <Exposure />
        <FolioRegister view="craft" />
        <div className="wrap">
          <div className="section-head">
            <div>
              <Label>02 / The atelier</Label>
              <h2>
                The hand <em>at work.</em>
              </h2>
            </div>
            <div className="gallery-controls">
              <span className="micro">0{active + 1} / 05</span>
              <button
                aria-label="Previous craft plate"
                disabled={active === 0}
                onClick={() => jump(active - 1)}
              >
                <Icon kind="left" />
              </button>
              <button
                aria-label="Next craft plate"
                disabled={active === 4}
                onClick={() => jump(active + 1)}
              >
                <Icon kind="right" />
              </button>
            </div>
          </div>
        </div>
        <div
          className="craft-view"
          ref={rail}
          tabIndex={0}
          role="region"
          aria-label="Five craft plates"
          onScroll={() => {
            if (!stageState.galleryJump && rail.current) {
              const first = rail.current.children[0];
              const distance = rail.current.scrollWidth - rail.current.clientWidth;
              const bar =
                rail.current.parentElement?.querySelector<HTMLElement>('.progress-track span');
              if (bar && distance > 0)
                bar.style.setProperty(
                  '--native-progress',
                  String(0.2 + (0.8 * rail.current.scrollLeft) / distance),
                );
              setActive(
                Math.min(
                  4,
                  Math.round(rail.current.scrollLeft / (first.getBoundingClientRect().width + 18)),
                ),
              );
            }
          }}
        >
          {craft.map(([title, tag, copy], i) => (
            <article className="craft-panel" key={title}>
              <div className="macro">
                <img
                  src={`/art/craft-${i}.webp`}
                  width="800"
                  height="540"
                  loading="lazy"
                  alt={tag}
                />
                <span>PL. 0{i + 1}</span>
              </div>
              <div className="craft-cap">
                <h3>{title}</h3>
                <span className="micro">{tag}</span>
              </div>
              <p>{copy}</p>
            </article>
          ))}
        </div>
        <div className="wrap">
          <div className="progress-track">
            <span style={{ '--plate-progress': (active + 1) / 5 } as CSSProperties} />
          </div>
        </div>
      </div>
    </section>
  );
}
function Config({
  s,
  choose,
  still,
  piece,
  initials,
  change,
}: {
  s: Selection;
  choose: (group: number, i: number) => void;
  still: boolean;
  piece: string;
  initials: string;
  change: (piece: string, initials: string) => void;
}) {
  const [back, setBack] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const old = useRef(price(s));
  const target = price(s);
  const finishKey = s.join('');
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.style.removeProperty('visibility');
    if (finishKey === '000' || back) return;
    let active = true;
    const drawing = canvas.getContext('2d');
    if (!drawing) return;
    const plate = new Image();
    plate.src = `/art/finishes/${finishKey}.webp`;
    void plate
      .decode()
      .then(() => {
        if (!active) return;
        drawing.clearRect(0, 0, 820, 820);
        drawing.drawImage(plate, 0, 0, 820, 820);
        canvas.style.visibility = 'visible';
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [finishKey, back]);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let alive = true;
    const settle = () => {
      if (!alive) return;
      old.current = target;
      if (value.current) value.current.textContent = money(target);
    };
    if (!still && !matchMedia('(prefers-reduced-motion: reduce)').matches && old.current !== target)
      void import('gsap')
        .then(({ gsap }) => {
          if (!alive) return;
          const obj = { n: old.current };
          const t = gsap.to(obj, {
            n: target,
            duration: 0.52,
            ease: 'sine.inOut',
            onUpdate() {
              old.current = obj.n;
              if (value.current) value.current.textContent = money(obj.n);
            },
            onComplete: settle,
          });
          stop = () => {
            t.kill();
          };
        })
        .catch(settle);
    else settle();
    return () => {
      alive = false;
      stop?.();
    };
  }, [target, still]);
  return (
    <section id="configure" tabIndex={-1} className="configure section">
      <Exposure />
      <div className="wrap config-grid">
        <div className="config-art gallery-frame" id="config-art">
          <img
            loading="lazy"
            src={back ? `/art/reverse/${s[0]}${s[2]}.webp` : proof(s)}
            width="820"
            height="820"
            alt={`Calibre 01 in ${s.map((option, group) => choices[group].items[option]).join(', ')}`}
          />
          <canvas ref={ref} width="820" height="820" aria-hidden="true" />
          <span className="plate-caption">
            Fig. 03 <i /> {back ? 'Exhibition back' : 'Dial side'}
          </span>
          {back && (
            <div className="engraving-proof" aria-label="Engraving proof">
              Nº {piece} / 88 {initials && ` · ${initials}`}
            </div>
          )}
        </div>
        <div className="config-options">
          <Label>03 / Configuration</Label>
          <h2>
            Your <em>Calibre 01.</em>
          </h2>
          <p>A single movement, finished to your order.</p>
          {choices.map((ch, g) => (
            <fieldset key={ch.name}>
              <legend>
                {ch.name} <span> / {ch.items[s[g]]}</span>
              </legend>
              <div className="swatches">
                {ch.items.map((name, i) => (
                  <label key={name} title={name}>
                    <input
                      type="radio"
                      name={`finish-${g}`}
                      checked={s[g] === i}
                      onChange={() => choose(g, i)}
                      aria-label={name}
                    />
                    <span style={{ '--swatch': ch.colors[i] } as CSSProperties} />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <fieldset>
            <legend>
              Caseback <span>/ Number & inscription</span>
            </legend>
            <PieceFields piece={piece} initials={initials} change={change} />
          </fieldset>
          <button
            className="flip-link"
            type="button"
            aria-pressed={back}
            onClick={() => {
              stageState.flip = !back;
              setBack(!back);
              if (innerWidth <= 760)
                document
                  .querySelector('#config-art')
                  ?.scrollIntoView({ block: 'center', behavior: 'instant' });
            }}
          >
            {back ? 'Return to dial' : 'Flip to caseback'} ↺
          </button>
          <div className="config-price">
            <span aria-hidden="true" ref={value}>
              {money(price(standard))}
            </span>
            <span className="sr" aria-live="polite">
              {money(price(s))}
            </span>
            <small>USD</small>
          </div>
          <a className="text-link" href="#reserve">
            Reserve this configuration <Icon kind="diagonal" />
          </a>
          <ShareTools selection={s} piece={piece} />
        </div>
      </div>
    </section>
  );
}
function Specs() {
  const [split, setSplit] = useState(50);
  return (
    <section id="specifications" className="specs section">
      <Exposure />
      <FolioRegister view="flank" />
      <div className="wrap">
        <Label>04 / Technical dossier</Label>
        <h2>
          The <em>particulars.</em>
        </h2>
        <div className="spec-grid">
          <div>
            <div
              className="comparison"
              style={{ '--split': `${split}%` } as CSSProperties}
              data-cursor="Drag"
            >
              <img
                loading="lazy"
                src="/art/back.webp"
                alt="Exposed movement"
                width="700"
                height="650"
              />
              <div className="compare-face">
                <img
                  loading="lazy"
                  src="/art/front.webp"
                  alt="Closed watch, dial side"
                  width="700"
                  height="650"
                />
              </div>
              <span className="compare-line">
                <b>‹ ›</b>
              </span>
              <input
                aria-label="Dial side versus exposed movement"
                type="range"
                min="0"
                max="100"
                value={split}
                aria-valuetext={`${split}% dial side`}
                onChange={(e) => setSplit(+e.target.value)}
              />
            </div>
            <div className="plate-key micro">
              <span>Dial side</span>
              <span>Movement side</span>
            </div>
          </div>
          <table>
            <caption className="sr">Calibre 01 specifications</caption>
            <tbody>
              {specs.map(([name, val]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>
                    {/^[\d,]+/.test(val) ? (
                      <>
                        <span className="sr">{val.match(/^[\d,]+/)![0]}</span>
                        <span
                          aria-hidden="true"
                          style={{ width: `${val.match(/^[\d,]+/)![0].length}ch` }}
                          data-count={Number(val.match(/^[\d,]+/)![0].replaceAll(',', ''))}
                        >
                          {val.match(/^[\d,]+/)![0]}
                        </span>
                        {val.replace(/^[\d,]+/, '')}
                      </>
                    ) : (
                      val
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
function Voices() {
  const [paused, set] = useState(false);
  return (
    <section className="voices" aria-label="Atelier bench notes">
      <div className="wrap voice-head">
        <Label>From the bench book</Label>
        <button onClick={() => set(!paused)} aria-pressed={paused}>
          {paused ? 'Resume' : 'Pause'} notes
        </button>
      </div>
      <div
        className="voice-window"
        data-paused={paused}
        tabIndex={paused ? 0 : undefined}
        role="region"
        aria-label="Viewing notes"
      >
        <div className="voice-track">
          {[0, 1].map((k) => (
            <div className="voice-set" key={k} aria-hidden={k === 1 ? true : undefined}>
              {notes.map(([quote, by]) => (
                <figure key={by}>
                  <blockquote>{quote}</blockquote>
                  <figcaption>{by}</figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
function Reserve({
  s,
  intent,
  setIntent,
  piece,
  initials,
}: {
  s: Selection;
  intent: string;
  setIntent: (v: string) => void;
  piece: string;
  initials: string;
}) {
  const privateRef = inscription(s, piece, initials);
  function sheet() {
    try {
      sessionStorage.setItem('hv-sheet', JSON.stringify({ ref: code(s), piece, initials, intent }));
    } catch {}
  }
  const [email, setEmail] = useState(''),
    [error, setError] = useState(''),
    [status, setStatus] = useState('idle'),
    [when, setWhen] = useState(''),
    [receipt, setReceipt] = useState('');
  const input = useRef<HTMLInputElement>(null),
    success = useRef<HTMLDivElement>(null),
    delivery = useRef<AbortController | null>(null),
    busy = useRef(false);
  const conf = s.map((v, i) => choices[i].items[v]).join(' / ');
  useEffect(() => {
    if (status === 'done') success.current?.focus({ preventScroll: true });
  }, [status]);
  useEffect(() => () => delivery.current?.abort(), []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    if (!email.trim() || !input.current?.validity.valid) {
      setError('Enter a valid email address so the atelier can reply.');
      input.current?.focus();
      return;
    }
    setError('');
    busy.current = true;
    setStatus('sending');
    const preference = intent === 'Private viewing' ? when : '';
    const data = new URLSearchParams({
      'form-name': 'atelier-request',
      email: email.trim(),
      intent,
      configuration: conf,
      reference: privateRef,
      piece,
      initials,
      price: money(price(s)),
      currency: 'USD',
      viewing: preference,
    });
    const controller = new AbortController();
    delivery.current = controller;
    const deadline = window.setTimeout(() => controller.abort(), 15000);
    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: data,
        });
        if (!res.ok) throw Error('delivery');
      }
      setReceipt(
        `HALDEN & VOSS\n${intent}\n${email.trim()}\n${privateRef}\n${conf}\n${money(price(s))} USD\n${preference ? `Viewing preference: ${preference}\n` : ''}${endpoint ? 'Delivered to the atelier.' : 'Preview copy. This request has not been sent.'}`,
      );
      setStatus('done');
    } catch {
      setStatus('idle');
      setError('Delivery failed. Your selections are here. Please try again.');
    } finally {
      clearTimeout(deadline);
      delivery.current = null;
      busy.current = false;
    }
  }
  return (
    <section id="reserve" className="reserve section">
      <Exposure />
      <div className="wrap reserve-grid">
        <div>
          <div className="ledger-copy">
            <Label>05 / The allocation</Label>
            <h2>
              Reserve <em>yours.</em>
            </h2>
            <p>
              Each caseback carries a number from 01 to 88. Leave your preferred configuration with
              the atelier, or arrange a private viewing in the Vallée de Joux.
            </p>
            <p className="origin-note">
              Luc Halden cut dials in Le Sentier for nineteen years before he and finisher Élise
              Voss signed their first movement together. Their bench faces north: a polished edge is
              easier to read in steady light.
            </p>
            <div className="allocation">
              <span>63 of 88 remaining</span>
              <i />
            </div>
            <a
              className="text-link"
              href="/enquiry.html#viewing"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setStatus('idle');
                setError('');
                setIntent('Private viewing');
                document.getElementById('request-form')?.focus();
              }}
            >
              Book a private viewing <Icon kind="diagonal" size={15} />
            </a>
          </div>
          <figure className="ledger-window">
            <img
              src={proof(s)}
              loading="lazy"
              alt="Your selected watch at the allocation desk"
              width="820"
              height="820"
            />
            <figcaption className="micro">Ledger 01 &nbsp; / &nbsp; Piece {piece} of 88</figcaption>
          </figure>
        </div>
        <div className="request-box" id="request-form" tabIndex={-1}>
          <div className="paper-invite">
            <h3>The enquiry sheet.</h3>
            <p>Choose from all 36 references, or note a time for a private viewing.</p>
            <a className="text-link" href="/enquiry.html">
              Open the enquiry sheet <Icon kind="diagonal" />
            </a>
          </div>
          {status === 'done' ? (
            <div className="success" ref={success} tabIndex={-1}>
              <svg
                className="wind-mark"
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <circle cx="24" cy="24" r="20" />
                <circle cx="24" cy="24" r="15" strokeDasharray="1 5" />
                <path d="M24 8v16l8 4" />
                <circle cx="24" cy="24" r="2" />
              </svg>
              <h3>{endpoint ? 'Request received.' : 'Your request is ready.'}</h3>
              <p>
                {endpoint
                  ? 'The atelier will reply to your email with the next steps.'
                  : 'This preview prepared a copy of your request. Download it for your records.'}
              </p>
              <a
                className="text-link"
                download="Halden-Voss-request.txt"
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(receipt)}`}
              >
                Download request <Icon kind="down" size={15} />
              </a>
              <button
                type="button"
                className="plain"
                onClick={() => {
                  setStatus('idle');
                  requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
                }}
              >
                Return to form
              </button>
            </div>
          ) : (
            <form
              name="atelier-request"
              method="POST"
              action={endpoint || undefined}
              onSubmit={submit}
              noValidate
            >
              <input type="hidden" name="form-name" value="atelier-request" />
              <input type="hidden" name="reference" value={privateRef} />
              <input type="hidden" name="piece" value={piece} />
              <input type="hidden" name="initials" value={initials} />
              <input type="hidden" name="configuration" value={conf} />
              <input type="hidden" name="price" value={money(price(s))} />
              <input type="hidden" name="currency" value="USD" />
              <div className="form-summary">
                <span className="micro">Your selection · {privateRef}</span>
                <strong>{conf}</strong>
                <span>{money(price(s))} USD</span>
              </div>
              <label htmlFor="intent">Enquiry type</label>
              <select
                id="intent"
                name="intent"
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
              >
                <option>Edition reservation</option>
                <option>Private viewing</option>
              </select>
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                ref={input}
                autoComplete="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                aria-invalid={!!error && !input.current?.validity.valid}
                aria-describedby={error ? 'request-error' : 'request-note'}
              />
              <div hidden={intent !== 'Private viewing'}>
                <label htmlFor="viewing">Preferred viewing time</label>
                <select
                  id="viewing"
                  name="viewing"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                >
                  <option value="">Arrange by email</option>
                  <option>Weekday morning</option>
                  <option>Weekday afternoon</option>
                  <option>Saturday by appointment</option>
                </select>
              </div>
              {error && (
                <p role="alert" id="request-error">
                  {error}
                </p>
              )}
              <p className="form-note" id="request-note">
                {endpoint
                  ? 'The atelier will reply personally. No deposit is taken online.'
                  : 'Preview experience. Prepare a personal copy of your enquiry. No payment is taken.'}
              </p>
              <button
                className="gold-button magnetic"
                disabled={status === 'sending'}
                type="submit"
              >
                <span>
                  {status === 'sending'
                    ? 'Sending…'
                    : intent === 'Private viewing'
                      ? 'Request a private viewing'
                      : 'Request reservation'}{' '}
                  <Icon kind="diagonal" size={16} />
                </span>
              </button>
            </form>
          )}
          <a className="sheet-link" onClick={sheet} href="/enquiry.html">
            Printable enquiry sheet ↗
          </a>
        </div>
      </div>
    </section>
  );
}
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.removeAttribute('data-scene');
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function App() {
  const [perf, showPerf] = useState(false);
  useEffect(() => showPerf(new URLSearchParams(location.search).get('perf') === '1'), []);
  const [selection, setSelection] = useState<Selection>(standard),
    [piece, setPiece] = useState('01'),
    [initials, setInitials] = useState(''),
    [chapter, setChapter] = useState(0),
    [intent, setIntent] = useState('Edition reservation'),
    [still, setStill] = useState(false),
    [systemStill, setSystemStill] = useState(false),
    [live, setLive] = useState(false);
  useEffect(() => {
    const read = () => {
      const restored = readEdition(new URL(location.href));
      stageState.selection = restored.selection;
      stageState.piece = restored.piece;
      setSelection(restored.selection);
      setPiece(restored.piece);
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  function syncUrl(s: Selection, number: string) {
    const url = new URL(location.href);
    url.searchParams.set('ref', code(s));
    url.searchParams.set('n', number);
    if (url.pathname.startsWith('/edition/')) url.pathname = `/edition/${code(s)}/`;
    history.replaceState(history.state, '', url);
  }
  function mark(number: string, text: string) {
    const letters = sanitize(text);
    stageState.piece = number;
    stageState.initials = letters;
    setPiece(number);
    setInitials(letters);
    syncUrl(selection, number);
  }
  useEffect(() => {
    document.documentElement.classList.add('edition-ready');
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setSystemStill(preference.matches);
    sync();
    try {
      setStill(sessionStorage.getItem('hv-still') === '1');
    } catch {}
    preference.addEventListener('change', sync);
    return () => {
      preference.removeEventListener('change', sync);
      document.documentElement.classList.remove('edition-ready');
    };
  }, []);
  useEffect(() => {
    stageState.reduced =
      still || systemStill || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (stageState.reduced) {
      setLive(false);
      return;
    }
    type Battery = EventTarget & { level: number; charging: boolean };
    const device = navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean; effectiveType?: string };
      getBattery?: () => Promise<Battery>;
    };
    const connection = device.connection;
    let settleScene!: (loaded: boolean) => void;
    const sceneReady = new Promise<boolean>((resolve) => {
      settleScene = resolve;
    });
    let disposed = false,
      cleanup: (() => void) | undefined,
      timer = 0,
      revision = 0;
    let battery: Battery | undefined;
    let admitted = false,
      motionAttached = false;
    const showScene = () => {
      if (
        !disposed &&
        motionAttached &&
        admitted &&
        !document.hidden &&
        !document.querySelector('.loader-seal')
      )
        setLive(true);
    };
    const update = () => {
      const generation = ++revision;
      admitted = false;
      clearTimeout(timer);
      if (
        connection?.saveData ||
        ['slow-2g', '2g', '3g'].includes(connection?.effectiveType || '') ||
        (battery && !battery.charging && battery.level < 0.2)
      ) {
        setLive(false);
        settleScene(false);
        return;
      }
      if (document.hidden) return;
      void Promise.resolve(document.querySelector<HTMLImageElement>('.hero-plate')?.decode())
        .catch(() => {})
        .then(() => {
          if (!disposed && generation === revision)
            timer = window.setTimeout(() => {
              if (disposed || generation !== revision || document.hidden) return;
              void loadScene().then(
                () => {
                  if (disposed || generation !== revision) return;
                  admitted = true;
                  settleScene(true);
                  showScene();
                },
                () => settleScene(false),
              );
            }, 0);
        });
    };
    const start = requestAnimationFrame(() => {
      update();
      import('./motion')
        .then(({ attachMotion }) => {
          if (!disposed) {
            cleanup = attachMotion(setChapter, sceneReady);
            motionAttached = true;
            showScene();
          }
        })
        .catch(() => {});
    });
    connection?.addEventListener?.('change', update);
    window.addEventListener('hv-curtain-open', showScene);
    document.addEventListener('visibilitychange', update);
    void device
      .getBattery?.()
      .then((result) => {
        if (disposed) return;
        battery = result;
        battery.addEventListener('chargingchange', update);
        battery.addEventListener('levelchange', update);
        update();
      })
      .catch(() => {});
    return () => {
      disposed = true;
      settleScene(false);
      cancelAnimationFrame(start);
      clearTimeout(timer);
      window.removeEventListener('hv-curtain-open', showScene);
      connection?.removeEventListener?.('change', update);
      document.removeEventListener('visibilitychange', update);
      battery?.removeEventListener('chargingchange', update);
      battery?.removeEventListener('levelchange', update);
      cleanup?.();
    };
  }, [still, systemStill]);
  function toggleMotion() {
    try {
      sessionStorage.setItem('hv-still', still ? '0' : '1');
    } catch {}
    setStill(!still);
  }
  function choose(g: number, i: number) {
    const s: Selection = [...selection];
    s[g] = i;
    stageState.selection = s;
    syncUrl(s, piece);
    setSelection(s);
  }
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      {perf && <PerfPanel />}
      <main id="main">
        <Hero still={still} systemStill={systemStill} toggle={toggleMotion} />
        <Figures />
        <Movement chapter={chapter} setChapter={setChapter} />
        <Craft />
        <Config
          s={selection}
          choose={choose}
          still={still || systemStill}
          piece={piece}
          initials={initials}
          change={mark}
        />
        <Specs />
        <Wrist />
        <Voices />
        <Reserve
          s={selection}
          intent={intent}
          setIntent={setIntent}
          piece={piece}
          initials={initials}
        />
      </main>
      <footer className="wrap footer">
        <Brand />
        <span>Independent watchmaking · Le Sentier, Switzerland</span>
        <a href="#top">Back to top ↑</a>
      </footer>
      {live && !still && !systemStill && (
        <SceneBoundary>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </SceneBoundary>
      )}
    </>
  );
}
