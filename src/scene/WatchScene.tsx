import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as T from 'three';
import { gsap } from 'gsap';
import { buildWatch } from './model';
import { baseZoom, sampleRail } from './rail';
import { watchTime } from './time';
import { crownGrip } from './crownGrip';
import { governor, type Tier } from './quality';
import { optics } from './optics';
import { recordFrame } from '../perf';
import { fieldUniforms, fieldVertex, fieldFragment } from './atmosphere';
import { stageState } from '../App';

const settings = { high: [2, 80, 1024], medium: [1.5, 32, 512], low: [1, 8, 0] };
function rendererName(gl: T.WebGLRenderer) {
  const context = gl.getContext(),
    extension = context.getExtension('WEBGL_debug_renderer_info');
  return extension ? String(context.getParameter(extension.UNMASKED_RENDERER_WEBGL)) : '';
}
function chooseTier(gpu: string): Tier {
  if (
    /swiftshader|llvmpipe|mali[- ]?g5|adreno.*[45]\d\d/i.test(gpu) ||
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 3 ||
    navigator.hardwareConcurrency < 4
  )
    return 'low';
  return matchMedia('(max-width: 880px), (pointer: coarse)').matches ? 'medium' : 'high';
}
function Lights({ studio }: { studio: T.Scene }) {
  return createPortal(
    <>
      <Lightformer
        form="rect"
        intensity={3.4}
        color="#fff3d7"
        scale={[6, 2, 1]}
        position={[-3, 4, 3]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={2.8}
        color="#d5e9ee"
        scale={[1.2, 6, 1]}
        position={[4, 1, 2]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={2.2}
        color="#eee1cc"
        scale={[4, 0.6, 1]}
        position={[1, -3, -3]}
        target={[0, 0, 0]}
      />
    </>,
    studio,
  );
}
function Engine({
  host,
  debug,
  restore,
  fail,
}: {
  host: HTMLDivElement;
  debug: HTMLOutputElement | null;
  restore: () => void;
  fail: () => void;
}) {
  const { gl, scene, camera, advance, setDpr, size } = useThree();
  const watch = useMemo(buildWatch, []),
    studio = useMemo(() => new T.Scene(), []);
  const gpuName = useMemo(() => rendererName(gl), [gl]);
  const adapt = useMemo(() => governor(chooseTier(gpuName)), [gpuName]);
  const [{ tier, scale }, setQuality] = useState(adapt.value);
  const lens = useRef<ReturnType<typeof optics> | null>(null);
  const grip = useRef<ReturnType<typeof crownGrip> | null>(null);
  const focusActive = useRef(false);
  useEffect(() => {
    if (stageState.studio) return;
    const control = crownGrip(watch.crown, camera, stageState);
    grip.current = control;
    return () => {
      control.dispose();
      grip.current = null;
    };
  }, [watch, camera]);
  const lamp = useRef<T.DirectionalLight>(null),
    elapsed = useRef(0),
    flip = useRef(0);
  const reverseLight = useRef<T.DirectionalLight>(null);
  const pose = useMemo(() => [] as number[], []);
  const frame = useMemo(() => [] as number[], []);
  const tilt = useMemo(() => new T.Vector2(), []);
  const field = useMemo(fieldUniforms, []);
  const motes = useMemo(() => {
    const points = new Float32Array(80 * 3);
    for (let index = 0; index < 80; index++)
      points.set(
        [
          Math.sin(index * 73.47) * 4,
          Math.cos(index * 49.7) * 3.5,
          -1.4 + Math.sin(index * 8.7) * 0.75,
        ],
        index * 3,
      );
    return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(points, 3));
  }, []);
  useLayoutEffect(() => {
    studio.background = new T.Color('#434944');
    let env: T.WebGLRenderTarget | undefined;
    const prepare = () => {
      if (document.hidden || env) return;
      const generator = new T.PMREMGenerator(gl);
      try {
        env = generator.fromScene(studio, 0.038, 0.1, 20);
        scene.environment = env.texture;
        scene.environmentIntensity = 1.08;
      } finally {
        generator.dispose();
      }
    };
    prepare();
    document.addEventListener('visibilitychange', prepare);
    return () => {
      document.removeEventListener('visibilitychange', prepare);
      scene.environment = null;
      env?.dispose();
    };
  }, [gl, scene, studio]);
  useEffect(
    () => () => {
      watch.dispose();
      motes.dispose();
    },
    [watch, motes],
  );
  useLayoutEffect(() => {
    const [dpr, count, shadow] = settings[tier];
    setDpr(Math.min(devicePixelRatio, dpr) * scale);
    host.dataset.scale = String(scale);
    host.dataset.quality = tier;
    motes.setDrawRange(0, count);
    gl.shadowMap.enabled = !!shadow;
    gl.shadowMap.type = tier === 'high' ? T.PCFSoftShadowMap : T.BasicShadowMap;
    const light = lamp.current!;
    light.castShadow = !!shadow;
    light.shadow.mapSize.setScalar(shadow || 128);
    return () => {
      light.shadow.map?.dispose();
      light.shadow.map = null;
    };
  }, [gl, host, motes, setDpr, tier, scale]);
  useLayoutEffect(() => {
    gl.info.autoReset = false;
    if (tier === 'low') return;
    const effect = optics(gl, scene, camera, tier === 'high');
    lens.current = effect;
    return () => {
      lens.current = null;
      effect.dispose();
    };
  }, [gl, scene, camera, tier]);
  useLayoutEffect(() => {
    lens.current?.size(
      size.width,
      size.height,
      Math.min(devicePixelRatio, settings[tier][0]) * scale,
    );
  }, [size, tier, scale]);
  useEffect(() => {
    const canvas = gl.domElement,
      html = document.documentElement;
    const plates = document.querySelectorAll(
      '.hero-plate,.move-art img,.config-art img,.config-art canvas,.folio-register img,.ledger-window img',
    );
    let last = 0,
      lost = false,
      frames = 0,
      sum = 0,
      handoff: gsap.core.Tween | undefined;
    const reveal = () => {
      grip.current?.hide();
      handoff?.kill();
      delete html.dataset.world;
      delete html.dataset.scene;
      host.style.visibility = 'hidden';
      gsap.set(plates, { clearProps: 'opacity' });
    };
    const onLoss = (event: Event) => {
      event.preventDefault();
      lost = true;
      reveal();
    };
    const reset = () => {
      last = 0;
      if (document.hidden) grip.current?.hide();
    };
    canvas.addEventListener('webglcontextlost', onLoss);
    canvas.addEventListener('webglcontextrestored', restore);
    document.addEventListener('visibilitychange', reset);
    const tick = () => {
      const section = stageState.section;
      if (document.hidden || lost || !section) {
        last = 0;
        grip.current?.hide();
        if (!section) {
          delete html.dataset.scene;
          host.style.visibility = 'hidden';
        }
        return;
      }
      const now = performance.now() / 1000,
        delta = last ? now - last : 0;
      last = now;
      elapsed.current += Math.min(delta, 0.08);
      try {
        advance(elapsed.current, false);
      } catch {
        reveal();
        fail();
        return;
      }
      const quality = host.dataset.quality!;
      const pass = !lens.current
        ? 'none'
        : quality === 'high'
          ? 'bloom/vignette/chromatic'
          : 'bloom/vignette';
      recordFrame(
        delta * 1000,
        quality,
        Number(host.dataset.scale),
        gpuName,
        pass,
        focusActive.current,
        gl.info,
      );
      if (!html.dataset.world) {
        html.dataset.world = 'live';
        host.style.visibility = 'visible';
        handoff = gsap.fromTo(
          plates,
          { opacity: 1 },
          { opacity: 0, duration: 0.42, ease: 'sine.inOut' },
        );
      }
      if (html.dataset.scene !== section) {
        host.style.visibility = 'visible';
        html.dataset.scene = section;
        host.dataset.pose = section;
        host.dataset.calls = String(gl.info.render.calls);
        host.dataset.triangles = String(gl.info.render.triangles);
      }
      if (delta > 0) {
        sum += delta;
        frames++;
      }
      if (sum > 1.1 && frames >= 10) {
        const fps = frames / sum;
        if (debug)
          debug.value = `${adapt.value().tier.toUpperCase()} · ${Math.round(fps)} FPS · ${host.dataset.scale}×`;
        if (!stageState.studio && adapt.sample(1000 / fps)) setQuality(adapt.value());
        sum = 0;
        frames = 0;
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      canvas.removeEventListener('webglcontextlost', onLoss);
      canvas.removeEventListener('webglcontextrestored', restore);
      document.removeEventListener('visibilitychange', reset);
      reveal();
    };
  }, [advance, debug, fail, gl, host, restore, adapt, gpuName]);
  useFrame((state, delta) => {
    const dt = Math.min(0.08, Math.max(0.001, delta)),
      still = stageState.studio,
      time = still ? 0 : state.clock.elapsedTime;
    const [cx, cy, cz, tx, ty, tz, fov, exposure, shiftX, shiftY, roll, explode, grade] =
      sampleRail(stageState.rail, pose);
    const perspective = camera as T.PerspectiveCamera,
      phone = size.width <= 760;
    const [phoneX, phoneY, phoneScale, wideScale] = sampleRail(stageState.rail, frame, true);
    const pointer = stageState.pointer;
    tilt.x = T.MathUtils.damp(tilt.x, stageState.tilt[0], 6, dt);
    tilt.y = T.MathUtils.damp(tilt.y, stageState.tilt[1], 6, dt);
    flip.current = still
      ? Number(stageState.flip)
      : T.MathUtils.damp(
          flip.current,
          Number(stageState.section === 'config' && stageState.flip),
          7,
          dt,
        );
    const ledgerBlend = T.MathUtils.smoothstep(stageState.rail, 3.8, 4);
    const orbit = ledgerBlend * Math.sin(time * 0.12) * 0.12,
      arc = flip.current * Math.PI + orbit;
    camera.position.set(
      cx * Math.cos(arc) + cz * Math.sin(arc),
      cy,
      cz * Math.cos(arc) - cx * Math.sin(arc),
    );
    camera.lookAt(tx, ty, tz);
    perspective.fov = fov;
    perspective.zoom =
      (still ? 0.82 : baseZoom(size.width, size.height)) *
      (1 + 0.24 * flip.current) *
      (still ? 1 : phone ? phoneScale : wideScale);
    const registration = T.MathUtils.lerp(phone ? phoneY : shiftY, stageState.ledgerY, ledgerBlend);
    perspective.setViewOffset(
      size.width,
      size.height,
      still ? 0 : (-(phone ? phoneX : shiftX) * size.width) / 2,
      still ? 0 : (registration * size.height) / 2,
      size.width,
      size.height,
    );
    const drift = (1 - explode) * (1 - flip.current);
    watch.root.rotation.set(
      (0.11 + tilt.y * 0.065 + pointer[1] * 0.034) * drift,
      (-0.16 + Math.sin(time * 0.18) * 0.038 + pointer[0] * 0.052 + tilt.x * 0.065) * drift,
      roll,
    );
    gl.toneMappingExposure = exposure;
    field.uGrade.value = grade;
    field.uTime.value = time;
    field.uExposure.value = exposure;
    field.uGrain.value = 0.003 + 0.003 * grade;
    field.uPointer.value.set(pointer[0], pointer[1]);
    if (lamp.current) {
      lamp.current.color.setRGB(1, 0.93 - grade * 0.09, 0.84 - grade * 0.14);
      lamp.current.position.set(-2.5 + tilt.x * 0.65, 3.8 + tilt.y * 0.65, 5.5);
    }
    if (reverseLight.current) reverseLight.current.intensity = 1.65 + flip.current * 2.8;
    watch.engrave(stageState.piece, stageState.initials);
    watch.configure(stageState.selection, still ? 4 : dt);
    watch.pose(
      explode,
      explode * Math.PI * 4,
      watchTime(new Date(), still),
      stageState.winding,
      Math.min(1, 0.032 / dt),
    );
    gl.info.reset();
    const aperture = Math.max(0, 1 - Math.abs(stageState.rail - 1.18) / 0.21);
    focusActive.current = !!lens.current && tier === 'high' && aperture > 0;
    if (lens.current) lens.current.frame(dt, Math.hypot(cx - tx, cy - ty, cz - tz), aperture);
    else gl.render(scene, camera);
    if (stageState.section === 'movement' && stageState.progress >= 0.75)
      grip.current?.place(size.width, size.height);
    else grip.current?.hide();
  }, 1);
  return (
    <>
      <Lights studio={studio} />
      <primitive object={watch.root} dispose={null} />
      <ambientLight intensity={0.72} />
      {tier !== 'low' && !stageState.studio && (
        <mesh renderOrder={-20} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
          <shaderMaterial
            depthTest={false}
            depthWrite={false}
            uniforms={field}
            vertexShader={fieldVertex}
            fragmentShader={fieldFragment}
          />
        </mesh>
      )}
      <directionalLight
        ref={lamp}
        position={[-2.5, 3.8, 5.5]}
        intensity={2.4}
        shadow-bias={-0.0008}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight
        ref={reverseLight}
        position={[2, -1, -4]}
        intensity={1.65}
        color="#ebecdc"
      />
      <points geometry={motes} visible={!stageState.studio}>
        <pointsMaterial size={0.009} color="#bfc3a5" transparent opacity={0.4} depthWrite={false} />
      </points>
    </>
  );
}
export default function WatchScene() {
  const [host, setHost] = useState<HTMLDivElement | null>(null),
    [debug, setDebug] = useState<HTMLOutputElement | null>(null),
    [epoch, setEpoch] = useState(0);
  const [enabled, setEnabled] = useState(() => {
    try {
      const ctx = document.createElement('canvas').getContext('webgl2');
      if (!ctx) return false;
      ctx.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch {
      return false;
    }
  });
  const restore = useMemo(() => () => setEpoch((value) => value + 1), []),
    fail = useMemo(() => () => setEnabled(false), []);
  if (!enabled) return null;
  return (
    <>
      <div
        className="scene-shell"
        aria-hidden="true"
        style={{ visibility: 'hidden' }}
        ref={setHost}
      >
        {host && (
          <Canvas
            key={epoch}
            frameloop="never"
            dpr={1}
            camera={{ fov: 38, near: 0.018, far: 60 }}
            gl={{
              antialias: true,
              alpha: true,
              preserveDrawingBuffer: stageState.studio,
              powerPreference: 'low-power',
            }}
            style={{ pointerEvents: 'none' }}
          >
            <Engine host={host} debug={debug} restore={restore} fail={fail} />
          </Canvas>
        )}
      </div>
      {import.meta.env.DEV && !stageState.studio && (
        <output ref={setDebug} className="scene-debug" aria-label="Graphics quality and frame rate">
          Measuring GPU
        </output>
      )}
    </>
  );
}
