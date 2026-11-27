import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
import { EffectComposer, RenderPass, ShaderPass } from 'three-stdlib';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as T from 'three';
import { gsap } from 'gsap';
import { buildWatch } from './model';
import { stageState } from '../App';

type Tier = 'high' | 'medium' | 'low';
const settings = {
  high: { dpr: 2, motes: 80, shadow: 1024 },
  medium: { dpr: 1.5, motes: 32, shadow: 512 },
  low: { dpr: 1, motes: 8, shadow: 0 },
};
const targetIds = ['hero-art', 'movement-art', 'config-art'];
const vertex = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fieldFragment = `varying vec2 vUv;uniform float uTime;uniform vec2 uPointer;void main(){vec2 p=(vUv-.5)*3.;float t=uTime*.12;float a=sin(p.x*3.1+p.y*2.3+t+sin(p.y*2.7-t)*.8+uPointer.x*.18);float b=sin(p.x*4.-p.y*1.2-t*.7+uPointer.y*.16);float ribbon=pow(max(0.,1.-abs(a*.72+b*.28)),7.);float mask=1.-smoothstep(.25,1.6,length(p));gl_FragColor=vec4(.37,.46,.36,(.09+ribbon*.22)*mask);}`;
const glowShader = {
  uniforms: { tDiffuse: { value: null }, stepSize: { value: new T.Vector2() } },
  vertexShader: vertex,
  fragmentShader:
    `varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 stepSize;vec3 bright(vec2 uv){vec3 c=texture2D(tDiffuse,uv).rgb;return max(c-.76,0.);}void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=stepSize*2.;c.rgb+=(bright(vUv+d)+bright(vUv-d)+bright(vUv+vec2(d.x,-d.y))+bright(vUv+vec2(-d.x,d.y)))*.085;gl_FragColor=c; #include <colorspace_fragment>\n}`.replace(
      'c; #',
      'c;\n#',
    ),
};
function Lights({ studio }: { studio: T.Scene }) {
  return createPortal(
    <>
      <Lightformer
        form="rect"
        intensity={3.2}
        color="#fff4dc"
        scale={[6, 2, 1]}
        position={[-3, 4, 3]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={2.4}
        color="#e1edec"
        scale={[1.2, 6, 1]}
        position={[4, 1, 2]}
        target={[0, 0, 0]}
      />
      <Lightformer
        intensity={2}
        color="#eee1cc"
        scale={[4, 0.6, 1]}
        position={[1, -3, 3]}
        target={[0, 0, 0]}
      />
    </>,
    studio,
  );
}
function chooseTier(gl: T.WebGLRenderer): Tier {
  const ctx = gl.getContext(),
    ext = ctx.getExtension('WEBGL_debug_renderer_info'),
    gpu = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (
    /swiftshader|llvmpipe|mali[- ]?g5|adreno.*[45]\d\d/i.test(gpu) ||
    (nav.deviceMemory ?? 8) <= 3 ||
    navigator.hardwareConcurrency < 4
  )
    return 'low';
  return matchMedia('(max-width: 880px), (pointer: coarse)').matches ? 'medium' : 'high';
}
function keyframe(p: number, stops: number[][]) {
  let i = 1;
  while (i < stops.length - 1 && p > stops[i][0]) i++;
  const a = stops[i - 1],
    b = stops[i];
  let t = T.MathUtils.clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
  t = t * t * (3 - 2 * t);
  return a.slice(1).map((v, j) => T.MathUtils.lerp(v, b[j + 1], t));
}
const rail = [
  [0, 0, 0, 7.1, 0, 0, 0],
  [0.09, 0, -0.5, 2.45, 0, -0.55, 0],
  [0.18, 0, -0.69, 0.38, 0, -0.69, -0.25],
  [0.29, 2.5, -0.25, 4.35, 0, -0.27, 0],
  [0.49, 4.35, 0.9, 5.22, 0, -0.05, 0.15],
  [0.68, 4.9, 1.35, 5.36, 0, -0.16, 0.24],
  [0.83, 2.83, 0.6, 6.14, 0, 0, 0.1],
  [1, 0.04, 0, 7.1, 0, 0, 0],
];
const separation = [
  [0, 0],
  [0.12, 0.08],
  [0.3, 0.72],
  [0.55, 1],
  [0.76, 1],
  [1, 0],
];
function Engine({
  host,
  debug,
  onLost,
  onFailure,
}: {
  host: HTMLDivElement;
  debug: HTMLOutputElement | null;
  onLost: (v: boolean) => void;
  onFailure: () => void;
}) {
  const { gl, scene, camera, setDpr, advance } = useThree();
  const watch = useMemo(buildWatch, []),
    studio = useMemo(() => new T.Scene(), []);
  const [tier, setTier] = useState<Tier>(() => chooseTier(gl));
  const sec = useRef('hero'),
    progress = useRef(0),
    elapsed = useRef(0),
    light = useRef<T.DirectionalLight>(null);
  const renderTarget = useRef<EffectComposer | null>(null);
  const shader = useMemo(() => ({ uTime: { value: 0 }, uPointer: { value: new T.Vector2() } }), []);
  const stars = useMemo(() => {
    const pos = new Float32Array(80 * 3);
    for (let i = 0; i < 80; i++) {
      pos[i * 3] = Math.sin(i * 73.47) * 3.6;
      pos[i * 3 + 1] = Math.cos(i * 49.7) * 3.1;
      pos[i * 3 + 2] = -1.4 + Math.sin(i * 8.7) * 0.75;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    return g;
  }, []);
  const motes = useRef<T.Points>(null);
  const target = useMemo(() => new T.Vector3(), []);
  useLayoutEffect(() => {
    studio.background = new T.Color('#404640');
    const gen = new T.PMREMGenerator(gl);
    const env = gen.fromScene(studio, 0.038, 0.1, 20);
    scene.environment = env.texture;
    scene.environmentIntensity = 1.08;
    gen.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [studio, gl, scene]);
  useEffect(
    () => () => {
      watch.dispose();
      stars.dispose();
    },
    [watch, stars],
  );
  useEffect(() => {
    setDpr(
      Math.min(
        devicePixelRatio,
        settings[tier].dpr,
        matchMedia('(pointer:coarse)').matches ? 1.5 : 2,
      ),
    );
    stars.setDrawRange(0, settings[tier].motes);
    host.dataset.quality = tier;
    gl.shadowMap.type = tier === 'high' ? T.PCFSoftShadowMap : T.BasicShadowMap;
    gl.shadowMap.enabled = tier !== 'low';
    if (light.current) {
      light.current.castShadow = tier !== 'low';
      light.current.shadow.mapSize.setScalar(settings[tier].shadow || 128);
      light.current.shadow.map?.dispose();
      light.current.shadow.map = null;
    }
    if (tier !== 'high') return;
    const composer = new EffectComposer(gl);
    const pass = new RenderPass(scene, camera);
    const glow = new ShaderPass(glowShader);
    composer.addPass(pass);
    composer.addPass(glow);
    renderTarget.current = composer;
    let prev = '';
    const resize = () => {
      const { width, height } = gl.domElement;
      if (prev === `${width}/${height}`) return;
      prev = `${width}/${height}`;
      composer.setPixelRatio(1);
      composer.setSize(width, height);
      glow.uniforms.stepSize.value.set(1 / width, 1 / height);
    };
    resize();
    const ob = new ResizeObserver(resize);
    ob.observe(host);
    return () => {
      ob.disconnect();
      renderTarget.current = null;
      glow.dispose?.();
      composer.dispose();
    };
  }, [tier, gl, scene, camera, setDpr, stars, host]);
  useEffect(() => {
    const plates = targetIds.map((id) => document.getElementById(id)!);
    const canvas = gl.domElement;
    let renderedSection = '';
    let activePlate: Element | null = null;
    let blend: gsap.core.Timeline | undefined;
    const exposePlate = () => {
      blend?.kill();
      blend = undefined;
      if (activePlate)
        for (const image of activePlate.querySelectorAll<HTMLElement>('img, canvas'))
          image.style.removeProperty('opacity');
      activePlate = null;
      renderedSection = '';
      delete document.documentElement.dataset.scene;
      host.style.visibility = 'hidden';
    };
    let lost = false,
      frames = 0,
      slow = 0,
      sum = 0,
      last = 0,
      lastKey = '';
    const onLoss = (e: Event) => {
      e.preventDefault();
      lost = true;
      onLost(true);
      exposePlate();
    };
    const onRestore = () => {
      onLost(false);
    };
    canvas.addEventListener('webglcontextlost', onLoss);
    canvas.addEventListener('webglcontextrestored', onRestore);
    let dirty = true,
      win = -1;
    let rect: DOMRect | undefined;
    const measure = () => {
      dirty = true;
    };
    const onVisibility = () => {
      last = 0;
      measure();
    };
    const observer = new ResizeObserver(measure);
    for (const plate of plates) observer.observe(plate);
    window.addEventListener('scroll', measure, { passive: true, capture: true });
    window.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', onVisibility);
    const tick = () => {
      if (lost || document.hidden) return;
      if (dirty) {
        dirty = false;
        win = -1;
        let best = 18;
        for (const [index, plate] of plates.entries()) {
          const bounds = plate.getBoundingClientRect();
          const visible = Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
          if (visible > best && bounds.right > 0 && bounds.left < innerWidth) {
            win = index;
            rect = bounds;
            best = visible;
          }
        }
      }
      if (win < 0 || !rect) {
        if (renderedSection) exposePlate();
        last = 0;
        return;
      }
      const section = ['hero', 'movement', 'config'][win];
      const switched = renderedSection !== section;
      sec.current = section;
      stageState.section = section;
      const key = [rect.x, rect.y, rect.width, rect.height].map(Math.round).join('/');
      if (key !== lastKey) {
        host.style.transform = `translate3d(${rect.x}px,${rect.y}px,0)`;
        host.style.width = `${rect.width}px`;
        host.style.height = `${rect.height}px`;
        lastKey = key;
      }
      const now = performance.now() / 1000;
      const dt = last && !switched ? now - last : 0;
      last = now;
      elapsed.current += Math.min(dt, 0.08);
      if (switched) progress.current = stageState.progress;
      try {
        advance(elapsed.current, false);
      } catch {
        lost = true;
        exposePlate();
        onFailure();
        return;
      }
      if (switched) {
        exposePlate();
        activePlate = plates[win];
        renderedSection = section;
        host.dataset.pose = section;
        host.dataset.calls = String(gl.info.render.calls);
        host.dataset.triangles = String(gl.info.render.triangles);
        host.style.visibility = 'visible';
        blend = gsap
          .timeline()
          .fromTo(host, { opacity: 0 }, { opacity: 1, duration: 0.42, ease: 'sine.inOut' })
          .fromTo(
            activePlate.querySelectorAll('img,canvas'),
            { opacity: 1 },
            { opacity: 0, duration: 0.42, ease: 'sine.inOut' },
            0,
          );
        document.documentElement.dataset.scene = section;
        frames = 0;
        sum = 0;
        slow = 0;
      }
      if (dt > 0) {
        sum += dt;
        frames++;
      }
      if (frames >= 10 && sum >= 1.1) {
        const fps = frames / sum;
        if (debug) debug.value = `${tier.toUpperCase()} · ${Math.round(fps)} FPS`;
        slow = fps < (tier === 'high' ? 44 : 27) ? slow + 1 : 0;
        if (slow >= 2 && tier !== 'low') {
          setTier(tier === 'high' ? 'medium' : 'low');
          slow = 0;
        }
        frames = 0;
        sum = 0;
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      observer.disconnect();
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLoss);
      canvas.removeEventListener('webglcontextrestored', onRestore);
      exposePlate();
    };
  }, [advance, gl, host, debug, tier, onLost, onFailure]);
  useFrame((state, delta) => {
    const dt = Math.min(0.065, Math.max(0.001, delta)),
      time = state.clock.elapsedTime;
    const section = sec.current;
    const pointer = stageState.pointer;
    progress.current = T.MathUtils.damp(progress.current, stageState.progress, 12, dt);
    const p = progress.current;
    shader.uTime.value = time;
    shader.uPointer.value.set(pointer[0], pointer[1]);
    const perspective = camera as T.PerspectiveCamera;
    const narrow = Math.min(1, perspective.aspect / 1.01);
    let explosion = 0,
      drive = (time * tau) / 12;
    if (section === 'movement') {
      const [cx, cy, cz, tx, ty, tz] = keyframe(p, rail);
      camera.position.set(cx, cy, cz / Math.max(0.64, narrow));
      target.set(tx, ty, tz);
      watch.root.rotation.set(-0.03, 0.02, -0.08);
      explosion = keyframe(p, separation)[0];
      drive = p * Math.PI * 12;
    } else {
      camera.position.set(0, 0, (section === 'config' ? 7.3 : 7.5) / Math.max(0.64, narrow));
      target.set(0, 0, 0);
      watch.root.rotation.set(
        0.115 + pointer[1] * 0.052,
        -0.15 + Math.sin(time * 0.18) * 0.07 + pointer[0] * 0.075,
        -0.3 + (section === 'config' ? 0.07 : 0),
      );
    }
    camera.lookAt(target);
    watch.configure(section === 'config' ? stageState.selection : [0, 0, 0], dt);
    watch.pose(explosion, drive);
    if (motes.current) motes.current.rotation.z = Math.sin(time * 0.06) * 0.035;
    if (renderTarget.current) renderTarget.current.render(dt);
    else gl.render(scene, camera);
  }, 1);
  return (
    <>
      <Lights studio={studio} />
      <primitive object={watch.root} dispose={null} />
      <ambientLight intensity={0.64} />
      <directionalLight
        ref={light}
        position={[-2.5, 3.8, 5.5]}
        intensity={2.4}
        color="#fff2d8"
        shadow-bias={-0.0008}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />
      <directionalLight position={[3, -2, 3]} intensity={1.12} color="#c4d9dd" />
      <mesh position={[0, 0, -2.4]}>
        <planeGeometry args={[12, 10]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={shader}
          vertexShader={vertex}
          fragmentShader={fieldFragment}
        />
      </mesh>
      <points ref={motes} geometry={stars}>
        <pointsMaterial
          size={0.009}
          color="#bfc3a5"
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </points>
    </>
  );
}
const tau = 2 * Math.PI;
export default function WatchScene() {
  const [host, setHost] = useState<HTMLDivElement | null>(null),
    [debug, setDebug] = useState<HTMLOutputElement | null>(null),
    [epoch, setEpoch] = useState(0);
  const [enabled, setEnabled] = useState(() => {
    try {
      const c = document.createElement('canvas');
      const ctx = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
      if (!ctx) return false;
      ctx.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch {
      return false;
    }
  });
  const fallback = useMemo(() => () => setEnabled(false), []);
  const restored = useMemo(
    () => (lost: boolean) => {
      if (!lost) setEpoch((v) => v + 1);
    },
    [],
  );
  if (!enabled) return null;
  return (
    <>
      <div className="scene-shell" aria-hidden="true" ref={setHost}>
        {host && (
          <Canvas
            key={epoch}
            frameloop="never"
            dpr={1}
            camera={{ fov: 40, near: 0.03, far: 40, position: [0, 0, 7.5] }}
            gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
            style={{ pointerEvents: 'none' }}
          >
            <Engine host={host} debug={debug} onLost={restored} onFailure={fallback} />
          </Canvas>
        )}
      </div>
      {import.meta.env.DEV && (
        <output className="scene-debug" aria-label="Graphics quality and frame rate" ref={setDebug}>
          Measuring GPU
        </output>
      )}
    </>
  );
}
