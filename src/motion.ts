import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { stageState } from './App';
import { ledgerRadius } from './scene/rail';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });
const ease = 'power3.out',
  stagger = 0.065;
const clamp = gsap.utils.clamp(0, 1);
function intro(sceneReady: Promise<boolean>) {
  let already = false;
  try {
    already = sessionStorage.getItem('hv-intro') === '1';
    sessionStorage.setItem('hv-intro', '1');
  } catch {}
  if (
    already ||
    document.hidden ||
    window.scrollY > 60 ||
    location.hash ||
    performance.now() > 1380 ||
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  )
    return () => {};
  const seal = document.createElement('div');
  seal.className = 'loader-seal';
  seal.setAttribute('aria-hidden', 'true');
  const ring = document.createElement('div');
  ring.className = 'loader-ring';
  seal.append(ring);
  const mark = document.querySelector('.maker-mark')?.cloneNode(true);
  if (mark) ring.append(mark);
  const hand = document.createElement('span');
  hand.className = 'loader-hand';
  ring.append(hand);
  document.body.append(seal);
  const completed = new Set<string>();
  let closed = false;
  const headline = gsap.timeline({ paused: true });
  if (document.documentElement.dataset.intro === 'armed') {
    delete document.documentElement.dataset.intro;
    document.getElementById('title-guard')?.remove();
    headline
      .from('.hero h1 .mask>*', { yPercent: 100, duration: 0.86, stagger, ease })
      .from('.hero-copy p,.hero-links', { y: 9, duration: 0.52, stagger, ease }, 0.16);
  }
  const tw = gsap
    .timeline({ paused: true })
    .to(hand, { rotation: 360, duration: 0.8, ease: 'none' });
  const uncover = () => {
    if (!seal.isConnected) return;
    seal.remove();
    window.dispatchEvent(new Event('hv-curtain-open'));
  };
  function end() {
    if (closed) return;
    closed = true;
    try {
      sessionStorage.setItem('hv-intro', '1');
    } catch {}
    headline.play();
    gsap.to(seal, {
      clipPath: 'inset(0 0 100% 0)',
      duration: 0.28,
      ease: 'power2.inOut',
      onComplete: uncover,
    });
  }
  const deadline = window.setTimeout(end, Math.max(0, 1400 - performance.now()));
  const hardStop = window.setTimeout(
    () => {
      end();
      uncover();
    },
    Math.max(0, 1700 - performance.now()),
  );
  const skip = () => {
    end();
    uncover();
  };
  window.addEventListener('keydown', skip, { once: true });
  window.addEventListener('pointerdown', skip, { once: true });
  const jobs = {
    poster: document.querySelector<HTMLImageElement>('.hero-plate')!.decode(),
    fonts: document.fonts.ready,
    scene: sceneReady,
  };
  for (const [name, job] of Object.entries(jobs)) {
    void job.then((result) => {
      if (closed) return;
      if (result === false) {
        end();
        return;
      }
      completed.add(name);
      seal.dataset.ready = [...completed].join(' ');
      gsap.to(tw, {
        progress: completed.size / 3,
        duration: 0.26,
        ease: 'sine.inOut',
        overwrite: true,
        onComplete: () => {
          if (completed.size === 3) end();
        },
      });
    }, end);
  }
  return () => {
    closed = true;
    clearTimeout(deadline);
    clearTimeout(hardStop);
    window.removeEventListener('keydown', skip);
    window.removeEventListener('pointerdown', skip);
    gsap.killTweensOf(tw);
    gsap.killTweensOf(seal);
    tw.kill();
    headline.revert();
    uncover();
  };
}
export function attachMotion(setChapter: (i: number) => void, sceneReady: Promise<boolean>) {
  const root = document.documentElement,
    mm = gsap.matchMedia();
  let lenis: Lenis | null = null;
  let detached = false;
  let firstLayout = true;
  const refresh = () => {
    if (!detached) ScrollTrigger.refresh();
  };
  void document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh, { once: true });
  mm.add(
    {
      active: '(prefers-reduced-motion: no-preference)',
      wide: '(min-width: 881px)',
      fine: '(hover: hover) and (pointer: fine)',
      short: '(max-width: 880px) and (max-height: 650px)',
    },
    (ctx) => {
      const { active, wide, fine, short } = ctx.conditions!;
      if (!active) return;
      const cleanups: (() => void)[] = [];
      const listen = <K extends keyof WindowEventMap>(
        el: Window,
        name: K,
        fn: (event: WindowEventMap[K]) => void,
      ) => {
        el.addEventListener(name, fn, { passive: true });
        cleanups.push(() => el.removeEventListener(name, fn));
      };
      function track(el: EventTarget, name: string, fn: EventListener) {
        el.addEventListener(name, fn);
        cleanups.push(() => el.removeEventListener(name, fn));
      }
      if (!short) root.classList.add('chapters-enhanced', wide ? 'motion-pin' : 'native-chapters');
      root.classList.add('motion-active');
      cleanups.push(intro(sceneReady));
      if (wide && fine) {
        lenis = new Lenis({
          autoRaf: false,
          smoothWheel: true,
          syncTouch: false,
          lerp: 0.13,
          anchors: { offset: -65 },
          prevent: (node) => node.matches('select,input,textarea,[data-lenis-prevent]'),
        });
        lenis.on('scroll', ScrollTrigger.update);
        const tick = (t: number) => lenis?.raf(t * 1000);
        gsap.ticker.add(tick);
        cleanups.push(() => {
          gsap.ticker.remove(tick);
          lenis?.destroy();
          lenis = null;
        });
      }
      const go = (y: number) => {
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo({ top: y, behavior: 'instant' });
        ScrollTrigger.update();
      };
      gsap.fromTo(
        '.hero-field',
        { opacity: 1 },
        {
          opacity: 0.46,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: '35% top', end: 'bottom top', scrub: true },
        },
      );
      const header = document.querySelector<HTMLElement>('.site-head')!;
      let oldY = window.scrollY,
        dist = 0;
      const showHeader = (visible: boolean) =>
        gsap.to(header, { yPercent: visible ? 0 : -100, duration: 0.23, ease, overwrite: true });
      const onScroll = () => {
        const y = window.scrollY,
          d = y - oldY;
        if (Math.sign(d) !== Math.sign(dist)) dist = 0;
        dist += d;
        oldY = y;
        if (y < 65 || header.matches(':focus-within,.menu-open')) {
          showHeader(true);
          return;
        }
        if (Math.abs(dist) > 24) {
          showHeader(dist < 0);
          dist = 0;
        }
      };
      listen(window, 'scroll', onScroll);
      track(header, 'focusin', () => {
        showHeader(true);
      });
      const movement = document.querySelector<HTMLElement>('.movement')!,
        moveStage = movement.querySelector<HTMLElement>('.movement-stick')!;
      const captions = Array.from(movement.querySelectorAll<HTMLElement>('.chapter'));
      const fades = captions.map((caption) => gsap.quickSetter(caption, 'opacity'));
      let chapter = -1;
      const readMovement = (driver: ScrollTrigger) => {
        stageState.progress = driver.progress;
        if (short) return;
        const position = driver.progress * 4;
        const next = Math.min(3, Math.floor(position));
        captions.forEach((caption, index) => {
          const enter = index === 0 ? 1 : clamp((position - index + 0.11) / 0.22);
          const exit = index === 3 ? 1 : clamp((index + 1.11 - position) / 0.22);
          fades[index](Math.min(enter, exit));
          if (chapter !== next) {
            caption.setAttribute('aria-hidden', String(index !== next));
            caption.inert = index !== next;
          }
        });
        if (chapter !== next) {
          chapter = next;
          setChapter(next);
        }
      };
      const driver = ScrollTrigger.create({
        trigger: movement,
        start: 'top top',
        end: wide ? () => `+=${innerHeight * 2.35}` : 'bottom bottom',
        pin: wide ? moveStage : false,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: readMovement,
        onRefresh: readMovement,
      });
      const rails = new Map<string, ScrollTrigger>([['movement', driver]]);
      readMovement(driver);
      cleanups.push(() =>
        captions.forEach((caption) => {
          caption.removeAttribute('aria-hidden');
          caption.inert = false;
        }),
      );
      stageState.chapterJump = (i) => {
        stageState.progress = (i + 0.5) / 4;
        go(driver.start + (driver.end - driver.start) * stageState.progress);
        setChapter(i);
      };
      if (wide) {
        const view = document.querySelector<HTMLElement>('.craft-view')!,
          panels = Array.from(view.children) as HTMLElement[];
        const setX = gsap.quickSetter(panels, 'x', 'px');
        const imageOffsets = panels.map((panel) =>
          gsap.quickSetter(panel.querySelector('img'), 'xPercent'),
        );
        gsap.set('.macro img', { scale: 1.055 });
        const setBar = gsap.quickSetter('.progress-track span', 'scaleX');
        let stride = panels[0].getBoundingClientRect().width + 18;
        let lastWidth = innerWidth,
          lastHeight = innerHeight;
        let current = -1;
        const readCraft = (driver: ScrollTrigger) => {
          const position = driver.progress * 4;
          setX(-stride * position);
          const index = Math.round(position);
          if (index !== current) {
            current = index;
            window.dispatchEvent(new CustomEvent('craft-index', { detail: index }));
          }
          imageOffsets.forEach((set, plate) =>
            set(gsap.utils.clamp(-2.4, 2.4, (position - plate) * 2.4)),
          );
          setBar(0.2 + 0.8 * driver.progress);
        };
        const craft = ScrollTrigger.create({
          trigger: '.craft',
          start: 'top top',
          end: () => `+=${stride * 4}`,
          pin: '.craft-stick',
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefreshInit: () => {
            stride = panels[0].getBoundingClientRect().width + 18;
            lastWidth = innerWidth;
            lastHeight = innerHeight;
          },
          onUpdate: readCraft,
          onRefresh: readCraft,
        });
        rails.set('craft', craft);
        stageState.galleryJump = (i) => {
          if (lastWidth !== innerWidth || lastHeight !== innerHeight) refresh();
          go(craft.start + ((craft.end - craft.start) * i) / 4);
        };
        const key = (e: Event) => {
          const k = (e as KeyboardEvent).key;
          if (k === 'ArrowRight' || k === 'ArrowLeft') {
            e.preventDefault();
            stageState.galleryJump?.(
              Math.max(0, Math.min(4, current + (k === 'ArrowRight' ? 1 : -1))),
            );
          }
        };
        track(view, 'keydown', key);
        cleanups.push(() => {
          gsap.set(panels, { clearProps: 'transform' });
          gsap.set('.macro img', { clearProps: 'transform' });
          gsap.set('.progress-track span', { clearProps: 'transform' });
        });
      }
      const topOf = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect().top + scrollY;
      const travel = { fraction: 0 };
      const sections = [
        'hero',
        'movement',
        'craft',
        'config',
        'specs',
        'wrist',
        'notes',
        'reserve',
      ];
      let anchors: number[][] = [],
        starts: number[] = [],
        ledgerCentre = 0,
        ledgerExit = 0,
        extent = 0;
      const survey = () => {
        extent = ScrollTrigger.maxScroll(window);
        const craft = topOf('#craft'),
          config = topOf('#configure'),
          specs = topOf('#specifications'),
          wrist = topOf('#wrist'),
          notes = topOf('.voices'),
          reserve = topOf('#reserve');
        const ledger = document.querySelector('.ledger-window')!.getBoundingClientRect();
        ledgerCentre = scrollY + ledger.top + ledger.height * 0.49;
        ledgerExit =
          ledgerCentre + Math.max(ledger.height / 2, ledgerRadius(innerWidth, innerHeight));
        starts = [0, topOf('#movement'), craft, config, specs, wrist, notes, reserve];
        anchors = [
          [0, 0],
          [driver.start, 1],
          [driver.end, 2],
          [craft - innerHeight * 0.28, 2.25],
          [rails.get('craft')?.end ?? config - innerHeight * 0.65, 2.72],
          [config, 3],
          [Math.max(config + 1, specs - innerHeight * 0.8), 3],
          [specs, 3.32],
          [wrist - innerHeight * 0.36, 3.62],
          [notes - innerHeight * 0.5, 3.8],
          [reserve, 4],
        ];
        for (let index = 1; index < anchors.length; index++)
          anchors[index][0] = Math.max(anchors[index - 1][0] + 1, anchors[index][0]);
      };
      const readWorld = () => {
        if (!anchors.length) return;
        const position = travel.fraction * extent;
        let index = 1;
        while (index < anchors.length - 1 && position > anchors[index][0]) index++;
        const [from, first] = anchors[index - 1],
          [to, last] = anchors[index];
        stageState.rail = first + (last - first) * clamp((position - from) / (to - from));
        const centre = position + innerHeight * 0.5;
        stageState.ledgerY = 1 - (2 * (ledgerCentre - position)) / innerHeight;
        const next = starts.findIndex((start) => start > centre);
        stageState.section =
          stageState.rail === 4 && position > ledgerExit
            ? ''
            : sections[next < 0 ? sections.length - 1 : Math.max(0, next - 1)];
      };
      survey();
      gsap.fromTo(
        travel,
        { fraction: 0 },
        {
          fraction: 1,
          ease: 'none',
          onUpdate: readWorld,
          scrollTrigger: {
            start: 0,
            end: 'max',
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: () => {
              survey();
              readWorld();
            },
          },
        },
      );
      for (const exposure of document.querySelectorAll('.exposure > span')) {
        gsap.fromTo(
          exposure,
          { xPercent: -25, opacity: 0.15 },
          {
            xPercent: 22,
            opacity: 0.85,
            ease: 'sine.inOut',
            scrollTrigger: {
              trigger: exposure.closest('section'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      }
      for (const counter of document.querySelectorAll<HTMLElement>('[data-count]')) {
        const n = Number(counter.dataset.count),
          v = { n: 0 };
        gsap.to(v, {
          n,
          duration: 0.86,
          ease,
          scrollTrigger: { trigger: counter, start: 'top 96%', once: true },
          onUpdate: () => {
            counter.textContent = Math.round(v.n).toLocaleString('en-US');
          },
        });
        cleanups.push(() => {
          counter.textContent = n.toLocaleString('en-US');
        });
      }
      gsap.from('.specs tr', {
        opacity: 0.1,
        y: 9,
        stagger,
        duration: 0.52,
        ease,
        scrollTrigger: { trigger: '.specs table', start: 'top 88%', once: true },
      });
      for (const title of document.querySelectorAll<HTMLElement>(
        '.hero h1 .mask > *, .section h2',
      )) {
        const hero = !!title.closest('h1');
        const split = SplitText.create(title, {
          type: hero ? 'words,chars' : 'lines,words',
          tag: 'span',
          aria: hero ? 'hidden' : 'auto',
          autoSplit: true,
          onSplit(self) {
            return hero
              ? gsap.to(self.chars, {
                  yPercent: -16,
                  stagger: 0.015,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: '.hero',
                    start: '25% top',
                    end: 'bottom top',
                    scrub: true,
                  },
                })
              : gsap.from(self.words, {
                  yPercent: 22,
                  opacity: 0.52,
                  stagger: 0.04,
                  ease: 'none',
                  scrollTrigger: { trigger: title, start: 'top 98%', end: 'top 76%', scrub: true },
                });
          },
        });
        cleanups.push(() => split.revert());
      }
      const strip = document.querySelector<HTMLElement>('.voice-window')!,
        stripTrack = strip.querySelector<HTMLElement>('.voice-track')!;
      let offset = 0,
        speed = -1,
        hover = false,
        focus = false,
        inView = false;
      const visibility = new IntersectionObserver(([e]) => (inView = e.isIntersecting));
      visibility.observe(strip);
      cleanups.push(() => visibility.disconnect());
      track(strip, 'pointerenter', () => {
        hover = true;
      });
      track(strip, 'pointerleave', () => {
        hover = false;
      });
      track(strip, 'focusin', () => {
        focus = true;
      });
      track(strip, 'focusout', () => {
        focus = false;
      });
      let prev = window.scrollY;
      listen(window, 'scroll', () => {
        const diff = window.scrollY - prev;
        prev = window.scrollY;
        if (Math.abs(diff) > 1)
          speed = -Math.sign(diff) * Math.min(2.4, 1 + Math.abs(diff) * 0.007);
      });
      const setStrip = gsap.quickSetter(stripTrack, 'x', 'px');
      const roll = (_t: number, dt: number) => {
        if (!inView || document.hidden || strip.dataset.paused === 'true' || focus) return;
        const length = stripTrack.scrollWidth / 2;
        if (!length) return;
        offset = (offset + (speed * (hover ? 5 : 23) * Math.min(dt, 50)) / 1000) % length;
        if (offset > 0) offset -= length;
        setStrip(offset);
      };
      gsap.ticker.add(roll);
      cleanups.push(() => {
        gsap.ticker.remove(roll);
        gsap.set(stripTrack, { clearProps: 'transform' });
      });
      if (fine) {
        const cursor = document.createElement('div');
        cursor.className = 'cursor';
        cursor.setAttribute('aria-hidden', 'true');
        document.body.append(cursor);
        const ring = document.createElement('span');
        ring.className = 'cursor-ring';
        const hint = document.createElement('span');
        cursor.append(ring, hint);
        gsap.set(cursor, { xPercent: -50, yPercent: -50, opacity: 0 });
        const toX = gsap.quickTo(cursor, 'x', { duration: 0.16, ease }),
          toY = gsap.quickTo(cursor, 'y', { duration: 0.16, ease });
        let mode = '';
        listen(window, 'pointermove', (e) => {
          stageState.pointer = [
            (e.clientX / innerWidth - 0.5) * 2,
            (0.5 - e.clientY / innerHeight) * 2,
          ];
          toX(e.clientX);
          toY(e.clientY);
          const node = e.target as Element;
          const next =
            node.closest('input,select,textarea') && !node.closest('[data-cursor]')
              ? 'off'
              : node.closest('[data-cursor]')
                ? 'Drag'
                : node.closest('.macro,.move-art')
                  ? 'View'
                  : node.closest('a,button,label')
                    ? 'hover'
                    : 'default';
          if (mode !== next) {
            mode = next;
            hint.textContent = ['Drag', 'View'].includes(next) ? next : '';
            gsap.to(ring, {
              scale: next === 'default' ? 0.22 : next === 'hover' ? 0.58 : 1,
              duration: 0.18,
              overwrite: true,
            });
            gsap.to(cursor, {
              opacity: next === 'off' ? 0 : 0.87,
              duration: 0.18,
              overwrite: 'auto',
            });
          }
        });
        track(document, 'pointerleave', () => {
          mode = '';
          gsap.set(cursor, { opacity: 0 });
        });
        cleanups.push(() => {
          toX.tween.kill();
          toY.tween.kill();
          gsap.killTweensOf(cursor);
          gsap.killTweensOf(ring);
          cursor.remove();
        });
        const magnet = (event: Event) => {
          const pointer = event as PointerEvent;
          const button = (pointer.target as Element).closest('.magnetic');
          const face = button?.firstElementChild;
          if (
            !button ||
            !face ||
            (pointer.type === 'pointerout' && button.contains(pointer.relatedTarget as Node))
          )
            return;
          const bounds = button.getBoundingClientRect();
          const release = pointer.type === 'pointerout';
          gsap.to(face, {
            x: release
              ? 0
              : gsap.utils.clamp(-8, 8, (pointer.clientX - bounds.left - bounds.width / 2) * 0.12),
            y: release ? 0 : (pointer.clientY - bounds.top - bounds.height / 2) * 0.16,
            duration: 0.18,
            ease,
            overwrite: true,
          });
        };
        track(document, 'pointermove', magnet);
        track(document, 'pointerout', magnet);
        cleanups.push(() => {
          gsap.killTweensOf('.magnetic > span');
          gsap.set('.magnetic > span', { clearProps: 'transform' });
        });
      }
      const obs = new MutationObserver(() => {
        const winding = document.querySelector('.wind-mark');
        if (winding) {
          gsap.fromTo(
            winding,
            { rotation: -210, scale: 0.78 },
            { rotation: 0, scale: 1, duration: 0.86, ease },
          );
          gsap.from('.success h3,.success p', {
            opacity: 0.2,
            y: 6,
            stagger,
            duration: 0.52,
            ease,
          });
        }
      });
      obs.observe(document.querySelector('.request-box')!, { childList: true });
      cleanups.push(() => {
        obs.disconnect();
        gsap.killTweensOf('.wind-mark,.success h3,.success p');
      });
      const bookmarkKey = () => `hv-reading:${location.pathname}${location.search}${location.hash}`;
      listen(window, 'pagehide', () => {
        try {
          const rail = Array.from(rails).find(
            ([, trigger]) => window.scrollY >= trigger.start && window.scrollY <= trigger.end,
          );
          if (rail)
            sessionStorage.setItem(bookmarkKey(), JSON.stringify([rail[0], rail[1].progress]));
          else sessionStorage.removeItem(bookmarkKey());
        } catch {}
      });
      refresh();
      if (firstLayout) {
        firstLayout = false;
        const navigation = performance.getEntriesByType('navigation')[0] as
          PerformanceNavigationTiming | undefined;
        let bookmark: unknown;
        try {
          if (navigation?.type === 'reload' || navigation?.type === 'back_forward')
            bookmark = JSON.parse(sessionStorage.getItem(bookmarkKey()) || 'null');
          sessionStorage.removeItem(bookmarkKey());
        } catch {}
        const rail =
          Array.isArray(bookmark) && typeof bookmark[1] === 'number'
            ? rails.get(bookmark[0])
            : undefined;
        const fraction = rail && Array.isArray(bookmark) ? clamp(bookmark[1]) : 0;
        const anchor =
          !rail && navigation?.type === 'navigate' && location.hash
            ? document.getElementById(location.hash.slice(1))
            : null;
        if (rail || anchor) {
          let pending = true;
          const cancel = () => {
            pending = false;
          };
          for (const action of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
            track(window, action, cancel);
          cleanups.push(cancel);
          const restore = () => {
            if (!pending || detached) return;
            pending = false;
            refresh();
            lenis?.resize();
            go(
              rail
                ? rail.start + (rail.end - rail.start) * fraction
                : window.scrollY + anchor!.getBoundingClientRect().top - 64,
            );
          };
          const afterLoad = () => {
            void document.fonts.ready.then(restore);
          };
          if (document.readyState === 'complete') afterLoad();
          else track(window, 'load', afterLoad);
        }
      }
      return () => {
        cleanups.reverse().forEach((fn) => fn());
        stageState.chapterJump = null;
        stageState.galleryJump = null;
        stageState.progress = clamp(stageState.progress);
        root.classList.remove(
          'motion-pin',
          'native-chapters',
          'chapters-enhanced',
          'motion-active',
        );
        gsap.killTweensOf(header);
        gsap.set(header, { clearProps: 'transform' });
        gsap.set('.chapter', { clearProps: 'opacity,transform' });
      };
    },
  );
  return () => {
    detached = true;
    window.removeEventListener('load', refresh);
    mm.revert();
  };
}
