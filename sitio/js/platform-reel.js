(() => {
  const reel = document.querySelector('.platform-reel');
  if (!reel) return;

  const view = reel.querySelector('.platform-reel__view');
  const group = reel.querySelector('.platform-reel__group');
  const controls = reel.querySelector('.platform-reel__controls');
  const toggle = reel.querySelector('.platform-reel__toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const copy = group.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  group.after(copy);

  let active = false;
  let visible = false;
  let hovered = false;
  let frame = 0;
  let position = 0;
  let lastTime = 0;
  let loopWidth = group.offsetWidth;

  function run(time) {
    if (lastTime && loopWidth > 0) {
      const elapsed = Math.min(time - lastTime, 50);
      position = (position + elapsed * 0.038) % loopWidth;
      view.scrollLeft = position;
    }
    lastTime = time;
    frame = requestAnimationFrame(run);
  }

  function sync() {
    const moving = active && visible && !hovered && document.activeElement !== view;
    if (moving && !frame) {
      lastTime = 0;
      position = view.scrollLeft % Math.max(1, loopWidth);
      frame = requestAnimationFrame(run);
    } else if (!moving && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function setAuto(on) {
    active = on;
    toggle.setAttribute('aria-pressed', String(on));
    copy.hidden = motion.matches && !on;
    sync();
  }

  controls.hidden = false;
  setAuto(!motion.matches);

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(view);

  const resize = new ResizeObserver(() => {
    loopWidth = group.offsetWidth;
  });
  resize.observe(group);

  toggle.addEventListener('click', () => setAuto(!active));
  motion.addEventListener('change', () => setAuto(!motion.matches));
  view.addEventListener('pointerenter', event => {
    hovered = event.pointerType === 'mouse';
    sync();
  });
  view.addEventListener('pointerleave', () => {
    hovered = false;
    sync();
  });
  view.addEventListener('focus', sync);
  view.addEventListener('blur', sync);
  view.addEventListener('pointerdown', () => setAuto(false));
  view.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) setAuto(false);
  });
  view.addEventListener('wheel', event => {
    if (event.deltaX || event.shiftKey) setAuto(false);
  }, { passive: true });

  for (const button of controls.querySelectorAll('[data-platform-step]')) {
    button.addEventListener('click', () => {
      setAuto(false);
      const [first, second] = group.children;
      const distance = (second.offsetLeft - first.offsetLeft) * Number(button.dataset.platformStep);
      view.scrollBy({ left: distance, behavior: motion.matches ? 'instant' : 'smooth' });
    });
  }
})();
