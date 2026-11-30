const toggle = document.querySelector('.toggle');
function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
}
toggle.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
matchMedia('(min-width: 800px)').addEventListener('change', closeMenu);
document.querySelector('[data-year]').textContent = new Date().getFullYear();

// Apply motion only as a section enters view. Its content is readable without JS.
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('section-enter');
        observer.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll('.category, .split, .roompromo').forEach(section => observer.observe(section));
}
