/** Scroll to a card on the page and highlight it. */
export function go(href: string) {
  const target = document.querySelector<HTMLElement>(href);
  if (!target) return;
  history.replaceState(null, '', href);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // tall cards would hide their title under the header if centered
  const block = target.offsetHeight > innerHeight * 0.7 ? 'start' : 'center';
  target.scrollIntoView({ block, behavior: still ? 'auto' : 'smooth' });
  target.classList.remove('found');
  void target.offsetWidth;
  target.classList.add('found');
}
