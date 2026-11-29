const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

menuButton.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
});

nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
    menuButton.focus();
  }
});

document.querySelector('#year').textContent = new Date().getFullYear();

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

// Page progress and active-section navigation keep long pages easy to orient in.
const topbar = document.querySelector('.topbar');
let scrollQueued = false;
function updatePageProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? Math.min(100, (window.scrollY / scrollable) * 100) : 0;
  topbar.style.setProperty('--scroll-progress', `${progress}%`);
  topbar.classList.toggle('scrolled', window.scrollY > 8);
  scrollQueued = false;
}
window.addEventListener('scroll', () => {
  if (!scrollQueued) {
    scrollQueued = true;
    requestAnimationFrame(updatePageProgress);
  }
}, { passive: true });
updatePageProgress();

const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
const navTargets = navLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => {
      const active = link.hash === `#${entry.target.id}`;
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-110px 0px -110px 0px', threshold: 0 });
navTargets.forEach((target) => sectionObserver.observe(target));

// On pointer devices, concept previews respond with a small, eased 3D lean.
if (window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelectorAll('.project-preview').forEach((preview) => {
    const model = preview.querySelector('.project-browser');
    preview.addEventListener('pointermove', (event) => {
      const bounds = preview.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      model.style.setProperty('--preview-rx', `${-y * 5}deg`);
      model.style.setProperty('--preview-ry', `${x * 7}deg`);
      preview.style.setProperty('--pointer-x', `${(x + 0.5) * 100}%`);
      preview.style.setProperty('--pointer-y', `${(y + 0.5) * 100}%`);
    });
    preview.addEventListener('pointerleave', () => {
      model.style.setProperty('--preview-rx', '0deg');
      model.style.setProperty('--preview-ry', '0deg');
    });
  });
}

// Keep the FAQ tidy by opening one answer at a time.
document.querySelectorAll('.faq-item').forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    document.querySelectorAll('.faq-item').forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});

// Primary actions lean slightly toward the pointer, then settle back smoothly.
if (window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelectorAll('.hero-actions .button, .contact .button').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const bounds = button.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      button.style.setProperty('--mag-x', `${x * 7}px`);
      button.style.setProperty('--mag-y', `${y * 5}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.setProperty('--mag-x', '0px');
      button.style.setProperty('--mag-y', '0px');
    });
  });
}

// Give each card a restrained, pointer-driven 3D lean on desktop.
if (window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelectorAll('.service-card, .member-image, .plan-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      card.style.setProperty('--card-rx', `${-y * 5}deg`);
      card.style.setProperty('--card-ry', `${x * 6}deg`);
      card.style.setProperty('--pointer-x', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--pointer-y', `${(y + 0.5) * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--card-rx', '0deg');
      card.style.setProperty('--card-ry', '0deg');
    });
  });
}

// The logo is sampled into a shallow 3D point cloud so it can rotate and disperse.
const heroVisual = document.querySelector('.hero-visual');
const logoCanvas = document.querySelector('.logo-canvas');
const logoContext = logoCanvas.getContext('2d');
const sourceLogo = new Image();
sourceLogo.src = 'assets/oasisweb-logo.png';
const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointerFine = window.matchMedia('(pointer: fine)').matches;
let logoPoints = [];
let logoWidth = 0;
let logoHeight = 0;
let logoFrame = 0;
let logoVisible = true;
let pointerTiltX = 0;
let pointerTiltY = 0;
let currentTiltX = 0;
let currentTiltY = 0;
let tiltSettling = false;
let burstStarted = 0;

function prepareLogo() {
  if (!sourceLogo.complete || !sourceLogo.naturalWidth) return;
  const sample = document.createElement('canvas');
  sample.width = sourceLogo.naturalWidth;
  sample.height = sourceLogo.naturalHeight;
  const sampleContext = sample.getContext('2d', { willReadFrequently: true });
  sampleContext.drawImage(sourceLogo, 0, 0);
  const { data } = sampleContext.getImageData(0, 0, sample.width, sample.height);
  const step = window.innerWidth < 650 ? 3 : 2;
  const sampled = [];
  for (let y = 0; y < sample.height; y += step) {
    for (let x = 0; x < sample.width; x += step) {
      const index = (y * sample.width + x) * 4;
      if (data[index + 3] < 90) continue;
      sampled.push({
        x: (x / sample.width - 0.5) * 2,
        y: (y / sample.height - 0.5) * 2,
        color: `rgba(${data[index]},${data[index + 1]},${data[index + 2]},${data[index + 3] / 255})`,
        seed: Math.random() * Math.PI * 2,
        scatterX: 0,
        scatterY: 0,
        scatterZ: 0
      });
    }
  }
  logoPoints = sampled;
  resizeLogoScene();
}

function resizeLogoScene() {
  const bounds = heroVisual.getBoundingClientRect();
  const density = Math.min(window.devicePixelRatio || 1, 2);
  logoWidth = bounds.width;
  logoHeight = bounds.height;
  logoCanvas.width = Math.round(logoWidth * density);
  logoCanvas.height = Math.round(logoHeight * density);
  logoContext.setTransform(density, 0, 0, density, 0, 0);
  if (logoPoints.length) {
    cancelAnimationFrame(logoFrame);
    logoFrame = 0;
    drawLogo(performance.now());
  }
}

function drawLogo(time = 0) {
  logoFrame = 0;
  logoContext.clearRect(0, 0, logoWidth, logoHeight);
  if (!logoPoints.length) return;

  const width = Math.min(logoWidth * (logoWidth < 500 ? 0.76 : 0.86), 430);
  const height = width * sourceLogo.naturalHeight / sourceLogo.naturalWidth;
  const centerX = logoWidth * 0.52;
  const centerY = logoHeight * 0.49;
  const seconds = time / 1000;
  currentTiltX += (pointerTiltX - currentTiltX) * 0.075;
  currentTiltY += (pointerTiltY - currentTiltY) * 0.075;
  tiltSettling = Math.abs(pointerTiltX - currentTiltX) > 0.001 || Math.abs(pointerTiltY - currentTiltY) > 0.001;
  const rotY = currentTiltX * 0.58 + (prefersStill ? 0 : Math.sin(seconds * 0.38) * 0.16);
  const rotX = currentTiltY * -0.4 + (prefersStill ? 0 : Math.sin(seconds * 0.57) * 0.065);
  const rotZ = currentTiltX * 0.1 + Math.sin(seconds * 0.27) * (prefersStill ? 0 : 0.025);
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const float = prefersStill ? 0 : Math.sin(seconds * 0.72) * 9 + Math.sin(seconds * 1.13) * 2;
  const burstAge = burstStarted ? (time - burstStarted) / 1000 : 0;
  const scatterTime = burstStarted ? Math.min(burstAge, 0.68) : 0;
  const reformRaw = burstStarted ? Math.max(0, Math.min((burstAge - 0.78) / 0.78, 1)) : 0;
  const reformPhase = reformRaw * reformRaw * (3 - 2 * reformRaw);
  const particlePresence = burstStarted ? Math.max(0, 1 - reformPhase) : 0;

  // A soft ground glow gives the floating mark a little depth.
  const glow = logoContext.createRadialGradient(centerX, centerY + height * 0.62 + float, 2, centerX, centerY + height * 0.62 + float, width * 0.52);
  glow.addColorStop(0, 'rgba(61,73,46,.16)');
  glow.addColorStop(1, 'rgba(61,73,46,0)');
  logoContext.fillStyle = glow;
  logoContext.beginPath();
  logoContext.ellipse(centerX, centerY + height * 0.58 + float, width * 0.51, height * 0.6, 0, 0, Math.PI * 2);
  logoContext.fill();

  // Draw the extruded side first, then the colored logo particles on the front.
  const depthLayers = burstStarted && burstAge > 0.02 ? [0] : [-8, -5, -2, 0];
  for (const layer of depthLayers) {
    const backFace = layer !== 0;
    for (const point of logoPoints) {
      const px = point.x * width / 2 + point.scatterX * scatterTime * particlePresence;
      const py = point.y * height / 2 + (point.scatterY * scatterTime + 0.5 * 290 * scatterTime * scatterTime) * particlePresence + float;
      const pz = layer + point.scatterZ * scatterTime * particlePresence;
      const rx = px * cosY - pz * sinY;
      const rz = px * sinY + pz * cosY;
      const ry = py * cosX - rz * sinX;
      const rz2 = py * sinX + rz * cosX;
      const rz3 = rx * Math.cos(rotZ) - ry * Math.sin(rotZ);
      const ry3 = rx * Math.sin(rotZ) + ry * Math.cos(rotZ);
      const perspective = Math.max(0.68, 1 + rz2 / 1050);
      const perspectiveX = centerX + rz3 * perspective;
      const perspectiveY = centerY + ry3 * perspective;
      const dotSize = Math.max(0.8, width / sourceLogo.naturalWidth * 2.5 * perspective);
      const color = backFace ? 'rgba(73,87,52,.66)' : point.color;
      logoContext.globalAlpha = backFace ? 0.72 : 1;
      logoContext.fillStyle = color;
      if (!backFace && burstStarted && burstAge > 0.015) {
        const powderSize = dotSize * (0.65 + (Math.sin(point.seed * 9) + 1) * 0.28);
        logoContext.globalAlpha = Math.max(0, particlePresence);
        logoContext.beginPath();
        logoContext.arc(perspectiveX, perspectiveY, powderSize / 2, 0, Math.PI * 2);
        logoContext.fill();
      } else {
        logoContext.fillRect(perspectiveX - dotSize / 2, perspectiveY - dotSize / 2, dotSize, dotSize);
      }
    }
  }
  logoContext.globalAlpha = 1;

  if (burstStarted && burstAge > 1.62) burstStarted = 0;
  if (logoVisible && (!prefersStill || burstStarted || tiltSettling)) logoFrame = requestAnimationFrame(drawLogo);
}

function burstLogo() {
  if (burstStarted || !logoPoints.length) return;
  burstStarted = performance.now();
  heroVisual.classList.add('logo-bursting');
  window.setTimeout(() => heroVisual.classList.remove('logo-bursting'), 900);
  for (const point of logoPoints) {
    const angle = Math.random() * Math.PI * 2;
    const force = 80 + Math.random() * 260;
    point.scatterX = Math.cos(angle) * force;
    point.scatterY = Math.sin(angle) * force - (20 + Math.random() * 100);
    point.scatterZ = (Math.random() - 0.5) * 310;
  }
  cancelAnimationFrame(logoFrame);
  drawLogo(burstStarted);
}

sourceLogo.addEventListener('load', prepareLogo);
if (sourceLogo.complete && sourceLogo.naturalWidth) prepareLogo();
new ResizeObserver(resizeLogoScene).observe(heroVisual);
const logoObserver = new IntersectionObserver(([entry]) => {
  logoVisible = entry.isIntersecting;
  cancelAnimationFrame(logoFrame);
  if (logoVisible && (!prefersStill || burstStarted)) drawLogo(performance.now());
}, { threshold: 0.05 });
logoObserver.observe(heroVisual);
logoCanvas.addEventListener('click', burstLogo);
logoCanvas.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    burstLogo();
  }
});
heroVisual.addEventListener('pointermove', (event) => {
  if (!pointerFine) return;
  const bounds = heroVisual.getBoundingClientRect();
  pointerTiltX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2));
  pointerTiltY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2));
  if (prefersStill && !logoFrame) drawLogo();
});
heroVisual.addEventListener('pointerleave', () => {
  pointerTiltX = 0;
  pointerTiltY = 0;
  if (prefersStill && !logoFrame) drawLogo();
});
resizeLogoScene();
