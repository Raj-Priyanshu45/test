import { Raycaster, Vector2, Vector3, type Camera, type Object3D } from 'three';

type Drive = { winding: number; windCrown: ((turns: number) => void) | null };

export function crownGrip(crown: Object3D, camera: Camera, drive: Drive) {
  const target = document.createElement('div');
  target.className = 'crown-grip';
  target.dataset.cursor = 'Drag';
  target.setAttribute('aria-hidden', 'true');
  target.hidden = true;
  document.body.append(target);
  const centre = new Vector3(),
    point = new Vector2(),
    ray = new Raycaster();
  let owner: number | null = null,
    lastY = 0,
    width = 1,
    height = 1;
  function release() {
    const id = owner;
    owner = null;
    if (id !== null && target.hasPointerCapture(id)) target.releasePointerCapture(id);
    delete target.dataset.grip;
  }
  function hide() {
    if (!target.hidden) {
      release();
      target.hidden = true;
    }
  }
  function down(event: PointerEvent) {
    if (
      target.hidden ||
      owner !== null ||
      !event.isPrimary ||
      event.button !== 0 ||
      !drive.windCrown
    )
      return;
    point.set((2 * event.clientX) / width - 1, 1 - (2 * event.clientY) / height);
    ray.setFromCamera(point, camera);
    const direct = ray.intersectObject(crown, true).length > 0;
    if (!direct && event.pointerType !== 'touch') return;
    event.preventDefault();
    owner = event.pointerId;
    lastY = event.clientY;
    target.setPointerCapture(owner);
    target.dataset.grip = direct ? 'mesh' : 'touch-margin';
  }
  function move(event: PointerEvent) {
    if (owner !== event.pointerId) return;
    const travel = Math.max(0, lastY - event.clientY);
    lastY = event.clientY;
    if (travel > 0) drive.windCrown?.(drive.winding + travel / 64);
  }
  function up(event: PointerEvent) {
    if (owner === event.pointerId) release();
  }
  target.onpointerdown = down;
  target.onpointermove = move;
  target.onpointerup = target.onpointercancel = target.onlostpointercapture = up;
  return {
    place(viewWidth: number, viewHeight: number) {
      width = viewWidth;
      height = viewHeight;
      crown.getWorldPosition(centre).project(camera);
      if (Math.abs(centre.x) >= 1 || Math.abs(centre.y) >= 1 || Math.abs(centre.z) >= 1) {
        hide();
        return;
      }
      target.style.transform = `translate3d(${Math.round(((centre.x + 1) * width) / 2) - 24}px,${Math.round(((1 - centre.y) * height) / 2) - 24}px,0)`;
      target.hidden = false;
    },
    hide,
    dispose() {
      release();
      target.remove();
    },
  };
}
