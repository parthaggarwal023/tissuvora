'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function setupButtons(){document.querySelectorAll('button').forEach(button => {
    if(button.dataset.hoverReady)return;button.dataset.hoverReady='true';
    function reset() {
      button.classList.remove('pointer-hover');
      button.style.removeProperty('transform');
    }
    button.addEventListener('pointerenter', event => {
      if (button.disabled || !finePointer.matches) return;
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      button.style.setProperty('--hover-x', `${x}px`);
      button.style.setProperty('--hover-y', `${y}px`);
      button.style.setProperty('--hover-radius', `${Math.ceil(radius) + 2}px`);
      button.classList.add('pointer-hover');
    });
    button.addEventListener('pointermove', event => {
      if (button.disabled || !finePointer.matches || reducedMotion.matches) return;
      const rect = button.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2));
      const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2));
      button.style.transform = `perspective(600px) translate(${x * 2.5}px, ${y * 2.5 - 2}px) rotateX(${-y * 3}deg) rotateY(${x * 3}deg)`;
    });
    button.addEventListener('pointerleave', reset);
    button.addEventListener('pointercancel', reset);
    button.addEventListener('blur', reset);
    new MutationObserver(() => { if (button.disabled) reset(); }).observe(button, {attributes: true, attributeFilter: ['disabled']});
  });}
  setupButtons();
  document.addEventListener('tissuvora:result-ready', setupButtons);
});
