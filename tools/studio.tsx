import { createRoot } from 'react-dom/client';
import { gsap } from 'gsap';
import WatchScene from '../src/scene/WatchScene';
import { stageState } from '../src/App';
import type { Selection } from '../src/content';

stageState.studio = true;
createRoot(document.getElementById('studio')!).render(<WatchScene />);
export async function expose(rail: number, selection: Selection, flip: boolean, piece: string) {
  Object.assign(stageState, {
    rail,
    selection,
    flip,
    piece,
    section: rail === 3 ? 'config' : 'hero',
  });
  await new Promise<void>((resolve) => {
    let frames = 0;
    const wait = () => {
      if (++frames === 4) {
        gsap.ticker.remove(wait);
        resolve();
      }
    };
    gsap.ticker.add(wait);
  });
  const canvas = document.querySelector('canvas')!;
  return canvas.toDataURL('image/webp', 0.91).split(',')[1];
}
