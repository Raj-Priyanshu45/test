import { useCallback, useEffect, useRef, useState } from 'react';
import {
  code,
  finishNames,
  money,
  pieces,
  price,
  proof,
  publicLink,
  sanitize,
  taken,
  type Selection,
} from './content';

export function PieceFields({
  piece,
  initials,
  change,
}: {
  piece: string;
  initials: string;
  change: (piece: string, initials: string) => void;
}) {
  return (
    <div className="piece-fields">
      <label>
        Edition number
        <select
          aria-label="Edition number"
          value={piece}
          onChange={(event) => change(event.target.value, initials)}
        >
          {pieces.map((number) => (
            <option key={number} disabled={taken.has(number)} value={number}>
              {number} / 88{taken.has(number) ? ' — allocated' : ''}
            </option>
          ))}
        </select>
      </label>
      <label>
        Initials <small>(optional)</small>
        <input
          aria-label="Caseback initials"
          autoComplete="off"
          spellCheck={false}
          value={initials}
          placeholder="A–Z"
          onChange={(event) => change(piece, sanitize(event.target.value))}
        />
      </label>
    </div>
  );
}
export function ShareTools({ selection, piece }: { selection: Selection; piece: string }) {
  const [status, setStatus] = useState(''),
    [manual, setManual] = useState('');
  async function share() {
    const url = publicLink(selection, piece, location.origin);
    setManual('');
    if (navigator.share)
      try {
        await navigator.share({ title: 'Halden & Voss · Calibre 01', url });
        setStatus('Configuration shared.');
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Configuration link copied.');
    } catch {
      setManual(url);
      setStatus('Copy the configuration link from the field.');
    }
  }
  async function download() {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 750;
      const drawing = canvas.getContext('2d');
      if (!drawing) throw Error();
      const art = new Image();
      art.src = proof(selection);
      await Promise.all([art.decode(), document.fonts.ready]);
      const wash = drawing.createLinearGradient(0, 0, 1200, 750);
      wash.addColorStop(0, '#111713');
      wash.addColorStop(1, '#2d382e');
      drawing.fillStyle = wash;
      drawing.fillRect(0, 0, 1200, 750);
      drawing.drawImage(art, 580, 0, 710, 710);
      drawing.strokeStyle = '#7e755e';
      drawing.strokeRect(34, 34, 1132, 682);
      drawing.fillStyle = '#e2cfab';
      drawing.font = '18px Geist, sans-serif';
      drawing.fillText('H A L D E N   &   V O S S', 76, 102);
      drawing.font = '68px Playfair, serif';
      drawing.fillText('Calibre 01', 72, 280);
      drawing.font = 'italic 76px Playfair, serif';
      drawing.fillText('Tourbillon', 72, 371);
      drawing.font = '20px Geist, sans-serif';
      drawing.fillText(code(selection), 76, 470);
      drawing.font = '17px Geist, sans-serif';
      drawing.fillText(finishNames(selection), 76, 515, 510);
      drawing.fillText(`NUMBER ${piece} / 88     ·     ${money(price(selection))} USD`, 76, 607);
      drawing.fillText('ATELIER CONFIGURATION  /  NOT AN ALLOCATION', 76, 665);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw Error();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${code(selection)}-${piece}.png`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setStatus('Configuration card prepared.');
    } catch {
      setStatus('Card unavailable. Your printable enquiry sheet is still available.');
    }
  }
  return (
    <div className="share-tools">
      <button type="button" onClick={() => void share()}>
        Share configuration ↗
      </button>
      <button type="button" onClick={() => void download()}>
        Download configuration card ↓
      </button>
      <span role="status">{status}</span>
      {manual && (
        <input
          aria-label="Configuration link"
          readOnly
          value={manual}
          onFocus={(event) => event.target.select()}
        />
      )}
    </div>
  );
}
const turnsForHours = (hours: number) =>
  6 * (1 - Math.sqrt(1 - Math.min(72, Math.max(0, hours)) / 72));
type CrownDrive = { winding: number; windCrown: ((turns: number) => void) | null };
export function Crown({ drive }: { drive: CrownDrive }) {
  const [hours, setHours] = useState(0);
  const wind = useCallback(
    (value: number) => {
      const turns = Math.min(6, Math.max(0, value));
      if (Math.floor(turns * 12) !== Math.floor(drive.winding * 12))
        window.dispatchEvent(new Event('hv-ratchet'));
      drive.winding = turns;
      setHours(turns === 6 ? 72 : Math.min(71, Math.round(72 * (1 - (1 - turns / 6) ** 2))));
    },
    [drive],
  );
  useEffect(() => {
    drive.windCrown = wind;
    wind(drive.winding);
    return () => {
      drive.windCrown = null;
    };
  }, [drive, wind]);
  return (
    <div className="wind-control" data-cursor="Drag">
      <label htmlFor="wind-crown">
        Wind the crown <b>{hours} / 72 h</b>
      </label>
      <input
        id="wind-crown"
        type="range"
        min="0"
        max="72"
        step="1"
        value={hours}
        aria-valuenow={hours}
        aria-valuetext={hours === 72 ? '72 hours, fully wound' : `${hours} hours of reserve`}
        onChange={(event) => wind(turnsForHours(+event.target.value))}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          const rect = event.currentTarget.getBoundingClientRect();
          const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
          wind(6 * fraction);
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
          wind(6 * fraction);
        }}
        onKeyDown={(event) => {
          if (['Enter', ' '].includes(event.key)) {
            event.preventDefault();
            wind(turnsForHours(hours + 6));
          }
        }}
      />
      <small>
        {hours === 72 ? 'Firm stop · fully wound' : 'Slide the gauge or use the arrow keys.'}
        {hours < 72 && <span className="grip-hint"> On the watch, stroke the crown upwards.</span>}
      </small>
    </div>
  );
}
const studyLabels = {
  craft: 'I / Assembled study',
  flank: 'II / Case flank',
  wrist: 'III / Lug profile',
};
export function FolioRegister({ view }: { view: keyof typeof studyLabels }) {
  return (
    <div className="folio-register" aria-hidden="true">
      <img src={`/art/study-${view}.webp`} alt="" width="820" height="820" loading="lazy" />
      <span className="micro">{studyLabels[view]}</span>
    </div>
  );
}
export function Wrist() {
  const [cm, setCm] = useState(17),
    [scale, setScale] = useState(100);
  const ratio = 0.68,
    diameter = (cm * 20) / (Math.PI * (3 * (1 + ratio) - Math.sqrt((3 + ratio) * (1 + 3 * ratio))));
  return (
    <section className="wrist section" id="wrist">
      <FolioRegister view="wrist" />
      <div className="wrap wrist-grid">
        <div>
          <div className="eyebrow">
            <span />
            04 B / On the wrist
          </div>
          <h2>
            A question <em>of scale.</em>
          </h2>
          <p>
            The diameter tells only half the story. Measure just above the wrist bone, then compare
            the reach of the lugs.
          </p>
          <label htmlFor="wrist-range">
            Wrist circumference <b>{cm.toFixed(1)} cm</b>
          </label>
          <input
            id="wrist-range"
            type="range"
            min="13"
            max="21"
            step="0.1"
            value={cm}
            onChange={(event) => setCm(+event.target.value)}
          />
          <p className="wrist-dims">41 mm case · 47.8 mm lug-to-lug · 10.8 mm thick</p>
        </div>
        <figure>
          <svg
            viewBox="0 0 100 80"
            style={{ width: `${scale}mm` }}
            role="img"
            aria-label={`41 mm watch on an illustrative ${cm} cm wrist`}
          >
            <defs>
              <pattern id="hatch" width="2" height="2" patternUnits="userSpaceOnUse">
                <path d="M0 2 2 0" stroke="#51584c" strokeWidth=".16" />
              </pattern>
            </defs>
            <g transform="translate(50 40)">
              <path
                d={`M-52 ${-diameter * 0.54} Q-12 ${-diameter * 0.45} 0 ${-diameter / 2} T52 ${-diameter * 0.53} V${diameter * 0.53} Q12 ${diameter * 0.47} 0 ${diameter / 2} T-52 ${diameter * 0.55} Z`}
                fill="url(#hatch)"
                stroke="#85897a"
                strokeWidth=".3"
              />
              <path d={`M-9 ${-diameter / 2}h18v${diameter}H-9z`} fill="#353a30" />
              <rect x="-11.5" y="-23.9" width="23" height="47.8" rx="2" fill="#95866d" />
              <circle r="20.5" fill="#bfb495" />
              <circle r="19" fill="#203a35" stroke="#494f42" strokeWidth=".6" />
              {Array.from({ length: 12 }, (_, index) => (
                <path
                  key={index}
                  d="M0 -17v2.7"
                  transform={`rotate(${index * 30})`}
                  stroke="#d7c8a4"
                  strokeWidth=".52"
                />
              ))}
              <path d="m-8.3 -6 8.3 6 11.5-8.2" fill="none" stroke="#eee5cc" strokeWidth=".85" />
              <circle cy="10" r="4.6" fill="none" stroke="#b8a279" strokeWidth=".6" />
            </g>
          </svg>
          <figcaption>ORTHOGRAPHIC STUDY &nbsp; / &nbsp; Elliptical wrist approximation</figcaption>
          <details>
            <summary>Calibrate physical size</summary>
            <p>
              Match this line to the short edge of a standard payment card (53.98 mm). Screen size
              varies by device.
            </p>
            <i className="calibration" style={{ width: `${scale * 0.5398}mm` }} />
            <label>
              Drawing scale{' '}
              <input
                type="range"
                min="70"
                max="130"
                value={scale}
                onChange={(event) => setScale(+event.target.value)}
              />
            </label>
          </details>
        </figure>
      </div>
    </section>
  );
}
type OrientationCtor = { requestPermission?: () => Promise<string> };
export function Tilt({ set }: { set: (x: number, y: number) => void }) {
  const [supported, show] = useState(false),
    [active, enable] = useState(false),
    [message, report] = useState('');
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    show(isSecureContext && navigator.maxTouchPoints > 0 && 'DeviceOrientationEvent' in window);
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!active) return;
    let zero: number[] | undefined;
    const tilt = (event: DeviceOrientationEvent) => {
      if (document.hidden || event.beta === null || event.gamma === null) return;
      zero ??= [event.gamma, event.beta];
      const clamp = (value: number) => Math.max(-1, Math.min(1, value / 25));
      const angle = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
      const x = clamp(event.gamma - zero[0]),
        y = clamp(event.beta - zero[1]);
      set(
        clamp((x * Math.cos(angle) + y * Math.sin(angle)) * 25),
        clamp((y * Math.cos(angle) - x * Math.sin(angle)) * 25),
      );
    };
    window.addEventListener('deviceorientation', tilt);
    return () => {
      window.removeEventListener('deviceorientation', tilt);
      set(0, 0);
    };
  }, [active, set]);
  if (!supported) return null;
  return (
    <>
      <button
        type="button"
        className="sound"
        aria-pressed={active}
        onClick={async () => {
          if (active) {
            enable(false);
            return;
          }
          try {
            const method = (window.DeviceOrientationEvent as OrientationCtor).requestPermission;
            const granted =
              !method || (await method.call(window.DeviceOrientationEvent)) === 'granted';
            if (alive.current) {
              enable(granted);
              report(granted ? '' : 'Tilt permission was not granted.');
            }
          } catch {
            report('Tilt is unavailable.');
          }
        }}
      >
        {active ? 'Disable tilt' : 'Enable tilt'}
      </button>
      <span className="sr" role="status">
        {message}
      </span>
    </>
  );
}
