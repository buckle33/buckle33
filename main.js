document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Mobile Menu ----------
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');
mobileMenuBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
document.querySelectorAll('.mobile-link').forEach(link => {
    link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
});

// ---------- Lightbox Modal ----------
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.getElementById('lightbox-close');

function openLightbox(src, alt, title) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || title || 'Preview';
    lightboxCaption.textContent = title || alt || '';
    lightbox.classList.remove('hidden');
    lightbox.classList.add('flex');
    document.body.classList.add('overflow-hidden');
}
function closeLightbox() {
    lightbox.classList.add('hidden');
    lightbox.classList.remove('flex');
    document.body.classList.remove('overflow-hidden');
}
document.querySelectorAll('.lightbox-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
        const img = trigger.querySelector('img');
        if (img) openLightbox(img.src, img.alt, trigger.dataset.title);
    });
});
lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) closeLightbox();
});

// ---------- IntersectionObserver Reveal Animations ----------
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

(() => {
    const container = document.getElementById('macbook-turntable');
    const img = document.getElementById('turntable-img');
    if (!container || !img) return;

    const totalFrames = 36;
    const framePath = (i) => `assets/${String(i).padStart(4, '0')}.png`;

    // Preload all frames so dragging has zero flicker
    for (let i = 1; i <= totalFrames; i++) {
        const preload = new Image();
        preload.src = framePath(i);
    }

    let currentFrame = 1;
    let isDragging = false;
    let startX = 0;
    let startFrame = 1;
    const pixelsPerFrame = 8; // Lower = faster spin, higher = slower/smoother

    const updateFrame = (dx) => {
        const delta = Math.round(dx / pixelsPerFrame);
        let next = ((startFrame - 1 - delta) % totalFrames + totalFrames) % totalFrames + 1;
        if (next !== currentFrame) {
            currentFrame = next;
            img.src = framePath(currentFrame);
        }
    };

    container.addEventListener('pointerdown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startFrame = currentFrame;
        container.setPointerCapture(e.pointerId);
    });

    container.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        updateFrame(e.clientX - startX);
    });

    const stopDrag = () => { isDragging = false; };
    container.addEventListener('pointerup', stopDrag);
    container.addEventListener('pointercancel', stopDrag);
})();

// ============================================================
// HERO SCROLL-SCRUBBED 3D SEQUENCE PLAYER
// ============================================================
const USE_IMAGE_SEQUENCE = false; // SWAP: Set to true once your Blender frames are in assets/frames/
const FRAME_COUNT = 60;           // SWAP: Total number of exported frames
const FRAME_PATH = (index) => `assets/frames/frame_${String(index).padStart(4, '0')}.webp`; // SWAP: Match your filename & extension (.webp / .png)

const heroSection = document.getElementById('hero-scroll');
const canvas = document.getElementById('hero-canvas');
const ctx = canvas.getContext('2d');
const heroText1 = document.getElementById('hero-text-1');
const heroText2 = document.getElementById('hero-text-2');
const scrollCue = document.getElementById('scroll-cue');
const scrollProgressBar = document.getElementById('scroll-progress');

let canvasWidth = 0;
let canvasHeight = 0;
let targetProgress = 0;
let smoothProgress = 0;

// Preload Blender frames if USE_IMAGE_SEQUENCE is enabled
const frames = [];
if (USE_IMAGE_SEQUENCE) {
    for (let i = 1; i <= FRAME_COUNT; i++) {
        const img = new Image();
        img.src = FRAME_PATH(i);
        frames.push(img);
    }
}

function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = canvas.clientWidth;
    canvasHeight = canvas.clientHeight;
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Procedural 3D Icosphere/Cube-like wireframe centerpiece (renders cleanly before Blender frames exist)
function createOctaTorusPoints() {
    const pts = [];
    const rings = 16;
    const segs = 28;
    const R = 1.45;
    const r = 0.52;
    for (let i = 0; i < rings; i++) {
        const u = (i / rings) * Math.PI * 2;
        for (let j = 0; j < segs; j++) {
            const v = (j / segs) * Math.PI * 2;
            pts.push({
                x: (R + r * Math.cos(v)) * Math.cos(u),
                y: (R + r * Math.cos(v)) * Math.sin(u),
                z: r * Math.sin(v),
                ring: i,
                seg: j
            });
        }
    }
    return { pts, rings, segs };
}
const torus = createOctaTorusPoints();

function drawProcedural3D(progress) {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;
    const baseScale = Math.min(canvasWidth, canvasHeight) * 0.22 * (1 + progress * 0.28);

    // Subtle ambient glow behind the 3D form
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseScale * 2.4);
    glow.addColorStop(0, `rgba(41, 151, 255, ${0.14 + progress * 0.08})`);
    glow.addColorStop(0.5, 'rgba(255, 255, 255, 0.025)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const rotY = progress * Math.PI * 2.2 + 0.4;
    const rotX = 0.45 + Math.sin(progress * Math.PI) * 0.85;
    const rotZ = progress * 0.6;

    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosZ = Math.cos(rotZ), sinZ = Math.sin(rotZ);

    // Project 3D points to 2D
    const projected = torus.pts.map(p => {
        // Rotate Y
        let x = p.x * cosY - p.z * sinY;
        let z = p.x * sinY + p.z * cosY;
        let y = p.y;
        // Rotate X
        let y2 = y * cosX - z * sinX;
        let z2 = y * sinX + z * cosX;
        // Rotate Z
        let x3 = x * cosZ - y2 * sinZ;
        let y3 = x * sinZ + y2 * cosZ;

        const perspective = 4.2 / (4.2 + z2);
        return {
            sx: cx + x3 * baseScale * perspective,
            sy: cy + y3 * baseScale * perspective,
            z: z2
        };
    });

    // Draw subtle wireframe rings catching specular highlights
    ctx.lineWidth = 1;
    const { rings, segs } = torus;
    for (let i = 0; i < rings; i++) {
        for (let j = 0; j < segs; j++) {
            const idx = i * segs + j;
            const nextSeg = i * segs + ((j + 1) % segs);
            const nextRing = ((i + 1) % rings) * segs + j;

            const p1 = projected[idx];
            const depth = Math.max(0, Math.min(1, (1.8 - p1.z) / 3.4));
            const alpha = 0.08 + depth * 0.42;

            // Cool silver-to-blue specular shimmer
            ctx.strokeStyle = depth > 0.65
                ? `rgba(180, 220, 255, ${alpha})`
                : `rgba(134, 134, 139, ${alpha * 0.7})`;

            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(projected[nextSeg].sx, projected[nextSeg].sy);
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(projected[nextRing].sx, projected[nextRing].sy);
            ctx.stroke();
        }
    }
}

function drawImageSequenceFrame(progress) {
    const frameIndex = Math.min(FRAME_COUNT - 1, Math.max(0, Math.floor(progress * (FRAME_COUNT - 1))));
    const img = frames[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
        drawProcedural3D(progress);
        return;
    }
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    // Cover/contain center math so Blender frames stay crisp on any aspect ratio
    const scale = Math.min(canvasWidth / img.naturalWidth, canvasHeight / img.naturalHeight) * 1.05;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (canvasWidth - w) / 2, (canvasHeight - h) / 2, w, h);
}

function updateScrollTargets() {
    // Global top progress bar
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pageProgress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    scrollProgressBar.style.width = `${pageProgress * 100}%`;

    // Hero section scroll progress (0.0 to 1.0)
    const rect = heroSection.getBoundingClientRect();
    const scrollable = heroSection.offsetHeight - window.innerHeight;
    targetProgress = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 0;
}
window.addEventListener('scroll', updateScrollTargets, { passive: true });
updateScrollTargets();

function animateHero() {
    // Smooth lerp for silky Apple-style scrub feel
    smoothProgress += (targetProgress - smoothProgress) * 0.1;

    if (USE_IMAGE_SEQUENCE) {
        drawImageSequenceFrame(smoothProgress);
    } else {
        drawProcedural3D(smoothProgress);
    }

    // Crossfade hero typography based on scroll progress
    const t1Opacity = Math.max(0, 1 - smoothProgress * 2.8);
    heroText1.style.opacity = t1Opacity;
    heroText1.style.transform = `translateY(${-smoothProgress * 80}px) scale(${1 + smoothProgress * 0.06})`;

    const t2In = Math.max(0, Math.min(1, (smoothProgress - 0.35) * 3.2));
    const t2Out = Math.max(0, Math.min(1, 1 - (smoothProgress - 0.78) * 4));
    heroText2.style.opacity = t2In * t2Out;
    heroText2.style.transform = `translateY(${(1 - t2In) * 30}px)`;

    scrollCue.style.opacity = smoothProgress < 0.06 ? '1' : '0';

    requestAnimationFrame(animateHero);
}
requestAnimationFrame(animateHero);

document.querySelectorAll('.loop-carousel').forEach((track) => {
    const originals = Array.from(track.children);
    if (originals.length < 2) return;

    // Clone once for seamless forward/backward wrapping
    originals.forEach((el) => {
        const clone = el.cloneNode(true);
        clone.dataset.clone = 'true';
        // Avoid duplicate IDs (e.g. if a turntable sits inside a carousel)
        clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
        clone.removeAttribute('id');
        track.appendChild(clone);
    });

    let halfWidth = 0;
    const measure = () => {
        const firstClone = track.querySelector('[data-clone="true"]');
        halfWidth = firstClone ? firstClone.offsetLeft - track.offsetLeft : track.scrollWidth / 2;
    };
    measure();
    window.addEventListener('resize', measure);

    let adjusting = false;
    track.addEventListener('scroll', () => {
        if (adjusting || !halfWidth) return;

        if (track.scrollLeft >= halfWidth) {
            adjusting = true;
            const prevBehavior = track.style.scrollBehavior;
            track.style.scrollBehavior = 'auto';
            track.scrollLeft -= halfWidth;
            track.style.scrollBehavior = prevBehavior;
            requestAnimationFrame(() => { adjusting = false; });
        } else if (track.scrollLeft <= 0) {
            adjusting = true;
            const prevBehavior = track.style.scrollBehavior;
            track.style.scrollBehavior = 'auto';
            track.scrollLeft += halfWidth;
            track.style.scrollBehavior = prevBehavior;
            requestAnimationFrame(() => { adjusting = false; });
        }
    }, { passive: true });
});