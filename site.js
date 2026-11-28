const root = document.documentElement;
root.classList.add('enhanced');

const serviceTrack = document.querySelector('#service-track');
const serviceCards = [...serviceTrack.querySelectorAll('.service-card')];
const serviceCopies = Array.from({ length: 3 }, () => serviceCards.map(card => {
  const copy = card.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.hidden = true;
  return copy;
})).flat();
serviceTrack.append(...serviceCopies);

const languageButton = document.querySelector('#language');
const localized = [...document.querySelectorAll('[data-ml]')].map(element => ({
  element,
  english: element.textContent,
  malayalam: element.dataset.ml
}));
const localizedAlt = [...document.querySelectorAll('[data-alt-ml]')].map(element => ({
  element,
  english: element.alt,
  malayalam: element.dataset.altMl
}));
const localizedLabels = [...document.querySelectorAll('[data-label-ml]')].map(element => ({
  element,
  english: element.getAttribute('aria-label'),
  malayalam: element.dataset.labelMl
}));

function setLanguage(language) {
  const useMalayalam = language === 'ml';
  root.lang = language;
  for (const entry of localized) {
    entry.element.textContent = useMalayalam ? entry.malayalam : entry.english;
  }
  for (const entry of localizedAlt) {
    entry.element.alt = useMalayalam ? entry.malayalam : entry.english;
  }
  for (const entry of localizedLabels) {
    entry.element.setAttribute('aria-label', useMalayalam ? entry.malayalam : entry.english);
  }
  languageButton.textContent = useMalayalam ? 'English' : 'മലയാളം';
  languageButton.lang = useMalayalam ? 'en' : 'ml';
  languageButton.setAttribute('aria-label', useMalayalam ? 'Switch to English' : 'Switch to Malayalam');
}

try {
  if (localStorage.getItem('asnas-language') === 'ml') setLanguage('ml');
} catch {
  // Language switching still works without local storage.
}

languageButton.addEventListener('click', () => {
  const nextLanguage = root.lang === 'ml' ? 'en' : 'ml';
  setLanguage(nextLanguage);
  try {
    localStorage.setItem('asnas-language', nextLanguage);
  } catch {
    // The current language remains in use for this visit.
  }
});

const menu = document.querySelector('.menu-button');
const nav = document.querySelector('#main-nav');

function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const serviceArrows = [...document.querySelectorAll('.service-arrow')];
let serviceFrame;
let serviceFrameTime = 0;
let serviceLoopWidth = 0;
let serviceLoopStart = 0;
let servicePosition = 0;
let servicePaintedPosition = 0;
let serviceNudge = 0;
let serviceNativeUntil = 0;
let serviceTouching = false;

function wrapServicePosition(position) {
  const offset = position - serviceLoopStart;
  return serviceLoopStart + ((offset % serviceLoopWidth) + serviceLoopWidth) % serviceLoopWidth;
}

function paintServicePosition() {
  serviceTrack.scrollLeft = servicePosition;
  servicePaintedPosition = serviceTrack.scrollLeft;
}

function measureServiceLoop() {
  if (reducedMotion.matches) return;
  const phase = serviceLoopWidth ? (wrapServicePosition(servicePosition) - serviceLoopStart) / serviceLoopWidth : 0;
  serviceLoopWidth = serviceCopies[0].offsetLeft - serviceCards[0].offsetLeft;
  if (!serviceLoopWidth) return;
  const maxScroll = serviceTrack.scrollWidth - serviceTrack.clientWidth;
  serviceLoopStart = maxScroll >= 2 * serviceLoopWidth ? serviceLoopWidth : 0;
  servicePosition = serviceLoopStart + phase * serviceLoopWidth;
  paintServicePosition();
}

function animateServices(timestamp) {
  const elapsed = serviceFrameTime ? Math.min(40, timestamp - serviceFrameTime) : 0;
  serviceFrameTime = timestamp;
  const actualPosition = serviceTrack.scrollLeft;
  if (actualPosition !== servicePaintedPosition) {
    servicePosition = actualPosition;
    servicePaintedPosition = actualPosition;
    serviceNativeUntil = timestamp + 120;
  }
  if (serviceLoopWidth && !serviceTouching && timestamp >= serviceNativeUntil) {
    const nudge = serviceNudge * (1 - Math.exp(-elapsed / 95));
    serviceNudge -= nudge;
    servicePosition = wrapServicePosition(servicePosition + elapsed * .044 + nudge);
    paintServicePosition();
  }
  serviceFrame = requestAnimationFrame(animateServices);
}

function syncServiceMotion() {
  cancelAnimationFrame(serviceFrame);
  serviceFrameTime = 0;
  serviceNudge = 0;
  serviceNativeUntil = 0;
  serviceLoopWidth = 0;
  const animate = !reducedMotion.matches;
  serviceTrack.classList.toggle('is-looping', animate);
  serviceCopies.forEach(card => { card.hidden = !animate; });
  if (animate) {
    measureServiceLoop();
    serviceFrame = requestAnimationFrame(animateServices);
  } else {
    serviceTrack.scrollLeft = 0;
  }
}

function moveServiceCards(direction) {
  const distance = direction * (serviceCards[1].offsetLeft - serviceCards[0].offsetLeft);
  if (reducedMotion.matches) {
    serviceTrack.scrollBy({ left: distance, behavior: 'instant' });
  } else {
    serviceNudge += distance;
  }
}

serviceArrows.forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => moveServiceCards(button.classList.contains('service-prev') ? -1 : 1));
});
serviceTrack.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveServiceCards(event.key === 'ArrowRight' ? 1 : -1);
});
serviceTrack.addEventListener('touchstart', () => { serviceTouching = true; }, { passive: true });
for (const event of ['touchend', 'touchcancel']) {
  serviceTrack.addEventListener(event, () => { serviceTouching = false; }, { passive: true });
}
window.addEventListener('resize', measureServiceLoop);
reducedMotion.addEventListener('change', syncServiceMotion);
syncServiceMotion();


const aboutCopy = document.querySelector('.about-body');
const aboutPortrait = document.querySelector('.about-portrait');
const portraitFrame = document.querySelector('.about-portrait-frame');

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const revealThreshold = .08;
  const reveal = item => {
    item.classList.add('visible');
    observer.unobserve(item);
  };
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < revealThreshold) continue;
      if (entry.target === aboutPortrait && window.innerWidth > 740) reveal(aboutCopy);
      reveal(entry.target);
    }
  }, { threshold: revealThreshold, rootMargin: '0px 0px -3% 0px' });
  document.querySelectorAll('.reveal').forEach(item => observer.observe(item));
  root.classList.add('scroll-reveals');
}

let portraitMotionFrame = 0;
function updatePortraitMotion() {
  portraitMotionFrame = 0;
  if (reducedMotion.matches) {
    portraitFrame.classList.remove('portrait-motion');
    portraitFrame.style.removeProperty('--portrait-shift');
    return;
  }
  const { top, height } = portraitFrame.getBoundingClientRect();
  const progress = Math.min(1, Math.max(0, (window.innerHeight - top) / (window.innerHeight + height)));
  const shift = ((progress - .5) * -5).toFixed(2) + '%';
  portraitFrame.classList.add('portrait-motion');
  if (portraitFrame.style.getPropertyValue('--portrait-shift') !== shift) {
    portraitFrame.style.setProperty('--portrait-shift', shift);
  }
}

function requestPortraitMotion() {
  if (!portraitMotionFrame) portraitMotionFrame = requestAnimationFrame(updatePortraitMotion);
}

window.addEventListener('scroll', requestPortraitMotion, { passive: true });
window.addEventListener('resize', requestPortraitMotion);
reducedMotion.addEventListener('change', requestPortraitMotion);
requestPortraitMotion();

const heroSurface = document.querySelector('.hero-surface');
const artwork = document.querySelector('#art-frame');
let pointerFrame = 0;
let pointerPosition;

function resetArtwork() {
  artwork.classList.remove('spotlight-active');
  artwork.style.removeProperty('--dx');
  artwork.style.removeProperty('--dy');
}

function resetSpotlight() {
  cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  heroSurface.classList.remove('spotlight-active');
  resetArtwork();
}

heroSurface.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
  pointerPosition = { x: event.clientX, y: event.clientY };
  if (pointerFrame) return;
  pointerFrame = requestAnimationFrame(() => {
    pointerFrame = 0;
    const { x, y } = pointerPosition;
    const heroBounds = heroSurface.getBoundingClientRect();
    const artBounds = artwork.getBoundingClientRect();
    heroSurface.style.setProperty('--spot-x', `${x - heroBounds.left}px`);
    heroSurface.style.setProperty('--spot-y', `${y - heroBounds.top}px`);
    heroSurface.classList.add('spotlight-active');

    if (x < artBounds.left || x > artBounds.right || y < artBounds.top || y > artBounds.bottom) {
      resetArtwork();
      return;
    }
    const artX = x - artBounds.left;
    const artY = y - artBounds.top;
    artwork.style.setProperty('--reflection-x', `${artX}px`);
    artwork.style.setProperty('--reflection-y', `${artY}px`);
    artwork.style.setProperty('--dx', `${(artX - artBounds.width / 2) / 38}px`);
    artwork.style.setProperty('--dy', `${(artY - artBounds.height / 2) / 38}px`);
    artwork.classList.add('spotlight-active');
  });
});

heroSurface.addEventListener('pointerleave', resetSpotlight);
heroSurface.addEventListener('pointercancel', resetSpotlight);
reducedMotion.addEventListener('change', resetSpotlight);
