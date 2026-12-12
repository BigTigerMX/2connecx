(() => {
  const stage = document.querySelector('.ecosystem-stage');
  if (!stage) return;
  const world = stage.querySelector('.ecosystem-world');
  const nodes = [...world.querySelectorAll('.ecosystem-node')];
  const reset = document.querySelector('.orbit-reset');
  let active = null;
  function frame() {
    const mobile = stage.clientWidth < 600;
    world.classList.toggle('compact', mobile);
    const width = mobile ? 700 : 1000, height = mobile ? 990 : 740;
    const scale = active ? Math.min(stage.clientWidth / 350, stage.clientHeight / 350) : Math.min(stage.clientWidth / width, stage.clientHeight / height);
    const x = active ? active.offsetLeft + active.offsetWidth / 2 : width / 2;
    const y = active ? active.offsetTop + active.offsetHeight / 2 : height / 2;
    world.style.transform = `translate(${stage.clientWidth / 2}px, ${stage.clientHeight / 2}px) scale(${scale}) translate(${-x}px, ${-y}px)`;
  }
  function select(node) {
    active = node;
    nodes.forEach(n => {
      n.classList.toggle('selected', n === node);
      n.querySelector('.node-select').setAttribute('aria-expanded', String(n === node));
      n.querySelector('.node-detail').inert = n !== node;
      n.inert = !!node && n !== node;
    });
    stage.classList.toggle('focused', !!node);
    reset.hidden = !node;
    frame();
  }
  nodes.forEach(node => node.querySelector('.node-select').addEventListener('click', e => {
    e.preventDefault();
    select(active === node ? null : node);
  }));
  reset.addEventListener('click', () => { const previous = active; select(null); previous?.querySelector('.node-select').focus({preventScroll:true}); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && active) reset.click(); });
  stage.addEventListener('click', e => { if (active && !e.target.closest('.ecosystem-node')) reset.click(); });
  world.classList.add('interactive');
  new ResizeObserver(frame).observe(stage);
  frame();
})();
