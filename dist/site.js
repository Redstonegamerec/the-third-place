const toggle = document.querySelector('.toggle');
const navigation = document.querySelector('#navigation');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
  navigation.classList.toggle('open', open);
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
matchMedia('(min-width: 800px)').addEventListener('change', () => setMenu(false));
document.querySelector('[data-year]').textContent = new Date().getFullYear();

const categoryIndex = document.querySelector('.index');
if (categoryIndex && 'ResizeObserver' in window) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--index-height', categoryIndex.offsetHeight + 'px');
  }).observe(categoryIndex);
}

const frame = document.querySelector('.home-photo');
if (frame) {
  const image = frame.querySelector('img');
  const desk = document.querySelector('.work-note figure');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let alreadyRevealed = false;
  let observer;
  let pendingFrame = 0;

  function settle() {
    pendingFrame = 0;
    const bounds = frame.getBoundingClientRect();
    const travel = Math.max(1, bounds.bottom + window.scrollY);
    const progress = Math.max(0, Math.min(1, window.scrollY / travel));
    image.style.transform = 'scale(' + (1 + .035 * (1 - progress)) + ')';
  }
  function scheduleSettle() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(settle);
  }
  function configureMotion() {
    window.removeEventListener('scroll', scheduleSettle);
    window.removeEventListener('resize', scheduleSettle);
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    observer?.disconnect();
    if (preference.matches) {
      image.style.removeProperty('transform');
      desk.classList.remove('revealed');
      return;
    }
    settle();
    window.addEventListener('scroll', scheduleSettle, {passive:true});
    window.addEventListener('resize', scheduleSettle);
    if (!alreadyRevealed && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          alreadyRevealed = true;
          desk.classList.add('revealed');
          observer.disconnect();
        }
      });
      observer.observe(desk);
    }
  }
  configureMotion();
  preference.addEventListener('change', configureMotion);
}
