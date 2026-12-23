(() => {
    'use strict';

    const story = document.querySelector('.flight');
    if (!story || story.classList.contains('has-parts')) return;

    const find = selector => story.querySelector(selector);
    const all = selector => [...story.querySelectorAll(selector)];
    const stage = find('.flight-stage');
    const tour = find('.flight-tour');
    const craft = find('.aircraft');
    const slots = all('.flight-slot');
    const copy = all('.flight-copy');
    const reveals = all('[data-reveal]');
    const parts = all('.flight-parts li');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const compact = matchMedia('(max-width: 1024px)');
    const stackedQuery = matchMedia('(max-width: 640px)');
    const adOpen = () => document.documentElement.classList.contains('drone-ad-open');
    const grass = find('.flight-crops');
    const clamp = value => Math.min(1, Math.max(0, value));
    const mix = (a, b, t) => a + (b - a) * t;
    // Both scroll distances and fractional animation intervals must reach 100%.
    const progress = (y, start, end) => end > start ? clamp((y - start) / (end - start)) : Number(y >= end);
    const smooth = t => t * t * (3 - 2 * t);
    const ramp = (t, a, b) => smooth(progress(t, a, b));

    const layer = find('.flight-points');
    const photo = craft.querySelector('img');
    const canvas = find('.drone-model');
    const controls = find('.model-controls');
    const shadows = all('.skid-shadow line');
    const leaders = find('.part-leaders');
    const callout = find('.part-callout');
    const descriptions = find('.flight-parts ol');
    const photoPoints = parts.map(part => [Number(part.dataset.x), Number(part.dataset.y)]);
    const paths = parts.map(() => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('pathLength', '1');
        leaders.append(path);
        return path;
    });
    const points = parts.map((part, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-controls', part.id);
        button.addEventListener('click', () => choose(index));
        layer.append(button);
        return button;
    });

    let current = -1;
    let modelPoints = null;
    let landed = false;
    let inView = !('IntersectionObserver' in window);
    let dragging = false;
    let timer;
    let geometry;
    let frame = 0;
    let dirty = true;
    let lastFlightY;

    // Keep the active touch target clear of nearby markers on small diagrams.
    function annotate() {
        const positions = modelPoints || photoPoints;
        const width = layer.clientWidth;
        const targetWidth = 100 * 44 / Math.max(width, 1);
        const placed = [];
        // Prioritize the lens between the closely spaced frame and tank.
        const order = new Set([current, parts.length - 1, ...points.keys()]);
        for (const i of order) {
            const point = positions[i];
            const active = current === i;
            const button = points[i];
            const blocked = !point || placed.some(([x, y]) =>
                Math.abs(point[0] - x) < targetWidth && Math.abs(point[1] - y) < 2 * targetWidth);
            button.hidden = blocked;
            button.setAttribute('aria-pressed', String(active));
            paths[i].classList.toggle('is-current', active && !blocked);
            if (blocked) continue;
            placed.push(point);
            const [x, y] = point;
            button.style.left = x + '%';
            button.style.top = y + '%';
            if (!active) continue;
            const tip = stackedQuery.matches ? -22 : (y > 50 ? 122 : -22);
            const direction = Math.sign(tip);
            paths[i].setAttribute('d', 'M' + x + ' ' + y + 'V' + (tip - direction * 17)
                + 'L50 ' + (tip - direction * 7) + 'V' + tip);
            callout.classList.toggle('below', !stackedQuery.matches && y > 50);
        }
        callout.hidden = !positions[current];
    }

    function showViewer() {
        const visible = Boolean(landed && modelPoints);
        controls.hidden = !modelPoints;
        canvas.tabIndex = visible ? 0 : -1;
        canvas.setAttribute('aria-hidden', String(!visible));
        photo.setAttribute('aria-hidden', String(visible));
    }

    function setModel(result) {
        story.classList.remove('awaiting-model');
        const ready = Boolean(modelPoints);
        modelPoints = result?.points || null;
        if (result) {
            result.feet.forEach((ends, i) => ends.forEach(([x, y], j) => {
                shadows[i].setAttribute('x' + (j + 1), x);
                shadows[i].setAttribute('y' + (j + 1), y);
            }));
        }
        if (ready !== Boolean(modelPoints)) {
            story.classList.toggle('has-model', Boolean(modelPoints));
            showViewer();
            invalidate();
        }
        annotate();
    }

    function loadViewer() {
        if (!window.loadDroneModel) return;
        window.loadDroneModel(canvas, setModel, interact, () => setModel(null))
            .catch(() => setModel(null));
    }

    // Reach even closely spaced markers on compact diagrams.
    layer.addEventListener('keydown', event => {
        if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        const start = points.indexOf(event.target);
        for (let step = 1; step <= parts.length; step++) {
            const next = (start + direction * step + parts.length) % parts.length;
            if (modelPoints && !modelPoints[next]) continue;
            choose(next);
            points[next].focus({ preventScroll: true });
            break;
        }
    });

    let reading = false;
    let keyboardFocus = false;
    stage.addEventListener('keydown', () => { keyboardFocus = true; clearTimeout(timer); });
    stage.addEventListener('pointerdown', () => { keyboardFocus = false; queueTour(10000); });

    stage.addEventListener('focusin', event => {
        keyboardFocus = !!window.CSS?.supports('selector(:focus-visible)') && event.target.matches(':focus-visible');
        queueTour(10000);
    });
    stage.addEventListener('focusout', () => queueMicrotask(() => queueTour(10000)));
    descriptions.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse') return;
        reading = true;
        clearTimeout(timer);
    });
    descriptions.addEventListener('pointerleave', () => {
        reading = false;
        queueTour(10000);
    });

    function queueTour(delay = 5000) {
        clearTimeout(timer);
        if (!landed || !inView || reduced.matches || dragging || reading || document.hidden || adOpen() ||
            stage.matches(':focus-within') && keyboardFocus) return;
        timer = setTimeout(() => {
            descriptions.setAttribute('aria-live', 'off');
            for (let step = 1; step <= parts.length; step++) {
                const next = (current + step) % parts.length;
                if (!modelPoints || modelPoints[next]) {
                    select(next);
                    break;
                }
            }
            queueTour();
        }, delay);
    }

    function interact(held) {
        dragging = held;
        queueTour(10000);
    }

    function setLanded(value) {
        if (landed === value) return;
        landed = value;
        story.classList.toggle('is-landed', value);
        showViewer();
        queueTour();
    }

    function select(index) {
        if (index === current) return;
        current = index;
        parts.forEach((part, i) => {
            part.classList.toggle('is-current', i === index);
            part.setAttribute('aria-hidden', String(i !== index));
        });
        callout.textContent = parts[index].querySelector('h3').textContent;
        annotate();
    }

    function choose(index) {
        queueTour(10000);
        descriptions.setAttribute('aria-live', 'polite');
        select((index + parts.length) % parts.length);
    }

    // All three flight targets remain in normal document flow.
    function measure(y) {
        const height = window.innerHeight;
        const narrow = compact.matches;
        const anchors = slots.map(slot => {
            const r = slot.getBoundingClientRect();
            return {
                x: r.left + r.width / 2,
                y: r.top + y + r.height / 2,
                width: r.width
            };
        });
        const [a, b, c] = anchors;
        const rect = stage.getBoundingClientRect();
        const top = rect.top + y;
        const text = copy.map(el => {
            const box = el.getBoundingClientRect();
            return { top: box.top + y, bottom: box.bottom + y };
        });
        // Fly across the gaps between the text columns instead of dimming them.
        const crossings = text.slice(1).map((next, i) => {
            const upper = text[i].bottom;
            const lower = Math.min(next.top, anchors[i + 1].y - anchors[i + 1].width / 4);
            return { middle: (upper + lower) / 2, gap: lower - upper };
        });
        const start = Math.max(0, a.y - height * .54);
        const field = b.y - height * .46;
        // Land when the diagram reaches the reading position, even if the
        // remaining document is shorter than a full viewport.
        const centred = top - Math.max(0, (height - rect.height) / 2);
        const maxScroll = document.documentElement.scrollHeight - height;
        const end = Math.min(maxScroll, Math.max(centred, c.y - height * .5));
        // The grass and hover slot share the same column. Cache its unskewed
        // document bounds here, leaving only the live sway to sample while spraying.
        const crops = {
            left: b.x - b.width / 2, width: b.width, height: grass.offsetHeight,
            top: b.y - b.width / 4 + grass.offsetTop - slots[1].offsetTop
        };
        const stacked = stackedQuery.matches;
        geometry = { anchors, crossings, start, field, end, narrow, stacked, text, crops };
        dirty = false;
    }

    // A reversible path in document coordinates. Both legs meet at the same
    // field anchor with zero bank, and the last leg eases into the ground.
    function pose(g, y) {
        const first = progress(y, g.start, g.field);
        const last = progress(y, g.field, g.end);
        const returning = y >= g.field;
        const [a, b, c] = g.anchors;
        const from = returning ? b : a;
        const to = returning ? c : b;
        const t = returning ? last : first;
        const { middle, gap } = g.crossings[returning ? 1 : 0];
        if (g.stacked) {
            const cy = mix(from.y, to.y, smooth(t));
            const x = mix(from.x, to.x, smooth(t));
            const bank = Math.sin(2 * Math.PI * t) * (returning ? -1 : 1);
            const scale = mix(from.width, to.width, smooth(t)) / c.width;
            const box = g.text[returning ? 1 : 0];
            const pad = 42;
            const enter = ramp(cy, box.top - pad * 1.5, box.top + 8);
            const exit = ramp(cy, box.bottom - 8, box.bottom + pad * 1.5);
            const opacity = 1 - 0.86 * enter * (1 - exit);
            return { first, last, x: x - c.x, y: cy - c.y, cy, scale, angle: bank * 1.8, opacity };
        }
        // On compact screens, clear the outgoing copy before crossing the gap.
        const u = g.narrow ? ramp(t, .32, .68) : ramp(t, .24, .76);
        const bank = Math.sin(2 * Math.PI * t) * (returning ? -1 : 1);
        const x = mix(from.x, to.x, u);
        const rise = ramp(t, 0, g.narrow ? .33 : .42);
        const descent = ramp(t, g.narrow ? .67 : .58, 1);
        const drift = gap * (g.narrow ? .08 : .12);
        const cy = mix(mix(from.y, middle - drift / 2, rise), to.y - drift, descent) + drift * smooth(t);
        const crossingWidth = Math.min(from.width * (g.narrow ? .84 : .72), gap * 1.45);
        const scale = mix(mix(from.width, crossingWidth, rise), to.width, descent) / c.width;
        return { first, last, x: x - c.x, y: cy - c.y, cy, scale, angle: bank * (g.narrow ? 2 : 4.5), opacity: 1 };
    }

    // Nozzle tips in the original 1600 x 800 PNG. Keep the mist in the
    // aircraft transform so the origins follow its scale and bank.
    const mist = document.createElement('canvas');
    mist.className = 'flight-mist';
    mist.setAttribute('aria-hidden', 'true');
    mist.hidden = true;
    craft.prepend(mist);
    const spray = mist.getContext('2d');
    const nozzles = [[222, 620], [374, 574], [1210, 610], [1413, 570]];
    let droplets = [];
    let nozzlePlane;
    // First leaf heights in 16 bands of drone-field-grass.png, as fractions
    // of the displayed image height. Also usable when canvas reads are blocked.
    const cropBands = [.36, .42, .32, .34, .42, .41, .36, .35, .40, .36, .39, .42, .36, .37, .42, .43];
    const fallbackCanopy = { edge: cropBands, depth: Math.max(...cropBands) };
    let canopy = fallbackCanopy;

    // Sample the first visible leaves once, excluding the PNG's transparent sky.
    function cropOutline() {
        const sample = document.createElement('canvas');
        sample.width = 160;
        sample.height = Math.round(sample.width * grass.naturalHeight / grass.naturalWidth);
        const ctx = sample.getContext('2d');
        if (!ctx) return null;
        let pixels;
        try {
            ctx.drawImage(grass, 0, 0, sample.width, sample.height);
            pixels = ctx.getImageData(0, 0, sample.width, sample.height).data;
        } catch {
            // Local file restrictions can prevent reading the image's alpha channel.
            return null;
        }
        const edge = new Float32Array(sample.width);
        for (let x = 0; x < sample.width; x++) {
            let y = 0;
            while (y < sample.height && pixels[4 * (y * sample.width + x) + 3] < 24) y++;
            // Some privacy settings return blank or opaque pixels without throwing.
            const height = y / sample.height;
            edge[x] = height > .2 && height < .7 ? height : cropBands[Math.floor(x * cropBands.length / sample.width)];
        }
        return { edge, depth: Math.max(...edge) };
    }
    const limited = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
    let lastSpray = 0;
    let costlySprays = 0;

    function positionMist(g, p) {
        const field = g.anchors[1];
        // The aircraft stays over the field while its centre eases vertically.
        // Keep full contrast through that hover, then fade before the crossing.
        const x = g.anchors[2].x + p.x;
        const distance = Math.abs(p.cy - field.y) / field.width;
        const strength = (1 - ramp(distance, .16, .25)) *
            (1 - ramp(Math.abs(x - field.x) / field.width, .02, .09)) *
            ramp(p.first, .75, .84) * (1 - ramp(p.last, .16, .25));
        mist.hidden = !spray || grass.hidden || !photo.naturalWidth || landed || !(strength > 0);
        if (mist.hidden) return;
        mist.style.opacity = strength;

        const angle = p.angle * Math.PI / 180;
        nozzlePlane = {
            x, y: p.cy, width: g.anchors[2].width * p.scale,
            cos: Math.cos(angle), sin: Math.sin(angle)
        };
        const width = Math.min(1024, Math.ceil(field.width * Math.min(devicePixelRatio, limited ? 1.25 : 1.5)));
        const count = Math.min(limited ? 88 : 116, Math.max(24, Math.round(field.width / (limited ? 6 : 5))));
        if (mist.width === Math.ceil(width * 1.1) && droplets.length === count * nozzles.length) return;
        mist.width = Math.ceil(width * 1.1);
        mist.height = Math.ceil(width * .92);
        // Work in aircraft widths, compensating for the canvas side gutters.
        spray.setTransform(mist.width / 1.1, 0, 0, mist.height / .92, mist.width * .05 / 1.1, 0);
        droplets = nozzles.flatMap(([x, y]) => Array.from({length: count}, (_, i) => ({
            x: x / 1600, y: (y - 528) / 1600,
            phase: (i + Math.random()) / count, hit: -1,
            duration: 720 + Math.random() * 380,
            // Leave room for wind and banking at the two outside nozzles.
            spread: (Math.random() * 2 - 1) * Math.min(.116, .55 * Math.min(x, 1600 - x) / 1600),
            size: (.65 + Math.random() * .55) * Math.min(.014, Math.max(.002, 1.05 / field.width)),
            shade: i % 3 === 0 ? '#ffffff' : '#67797d'
        })));
        lastSpray = costlySprays = 0;
    }

    function paintMist(now, sway) {
        lastSpray = now;
        spray.clearRect(-.05, 0, 1.1, .92);
        // Project the tilted spray strip into the moving crop image. The
        // grass sways with skewX and translateX about its bottom edge.
        const rect = geometry.crops;
        if (!rect.height || !rect.width) return;
        const skew = sway?.c || 0;
        const topLeft = rect.left + (sway?.e || 0) - skew * rect.height;
        const plane = nozzlePlane;
        const top = rect.top - plane.y;
        const columns = canopy.edge.length / rect.width;
        const depth = canopy.depth * rect.height;
        const vertical = plane.width * plane.cos;
        const breeze = .009 * Math.sin(now / 830);
        // Thin evenly across all four fans if repeated paints exceed their budget.
        const thin = costlySprays >= 6 && droplets.length >= 144;
        const started = performance.now();
        for (let i = 0; i < droplets.length; i++) {
            if (thin && i % 4 === 3) continue;
            const d = droplets[i];
            const age = now / d.duration + d.phase;
            const cycle = Math.floor(age);
            if (d.hit === cycle) continue;
            const t = age - cycle;
            const fall = t * (.8 + .2 * t);
            const x = d.x + t * (d.spread + breeze * t);
            // y=0 in the strip is .08 aircraft widths below the centre.
            const dx = (x - .5) * plane.width;
            const start = dx * plane.sin + (d.y + .08) * vertical - top;
            const travel = (depth - start) * fall;
            const y = d.y + travel / vertical;
            const imageY = start + travel;
            const imageX = plane.x + dx * plane.cos - (y + .08) * plane.width * plane.sin
                - topLeft - skew * imageY;
            const radius = d.size * (.8 + .2 * t);
            const extent = radius * plane.width * 1.65;
            const left = Math.floor((imageX - extent) * columns);
            const right = Math.floor((imageX + extent) * columns);
            let surface = canopy.edge[left];
            for (let col = left + 1; col <= right; col++) surface = Math.min(surface, canopy.edge[col]);
            const remaining = surface * rect.height - imageY - extent;
            // A drop cannot reappear in a gap behind a leaf during this pass.
            if (!(remaining > 0)) {
                d.hit = cycle;
                continue;
            }
            const fade = ramp(remaining, 0, .12 * rect.height);
            spray.globalAlpha = (d.shade === '#ffffff' ? .92 : .66) * fade;
            spray.fillStyle = d.shade;
            spray.beginPath();
            spray.ellipse(x, y, radius, radius * (1.65 - .55 * t), -d.spread * 2, 0, Math.PI * 2);
            spray.fill();
        }
        if (!thin) costlySprays = performance.now() - started > 6 ? costlySprays + 1 : 0;
    }

    function paintFlight(g, y) {
        const p = pose(g, y);
        positionMist(g, p);
        const landing = ramp(p.last, .62, 1);
        const flying = Math.sin(Math.PI * (p.first + p.last)) ** 2;
        craft.style.transform = p.last === 1 ? 'none' : 'translate3d(' + p.x + 'px,' + p.y + 'px,0) rotate(' + p.angle + 'deg) scale(' + p.scale + ')';
        if (g.stacked && p.last < 1) craft.style.opacity = p.opacity.toFixed(3);
        else craft.style.removeProperty('opacity');
        craft.style.setProperty('--altitude', (42 + flying * 28 - landing * 107) + '%');
        craft.style.setProperty('--shade', .56 - flying * .35 + landing * .38);
        craft.style.setProperty('--spread', .88 + flying * .18 - landing * .04);
        craft.style.setProperty('--depth', 1 + flying * .28 - landing * .56);
        craft.style.setProperty('--float', (1 - ramp(p.first, 0, .18)) * -2.4 + '%');
        story.classList.toggle('is-launching', p.first < .18);
        stage.style.setProperty('--land', landing);
    }

    function draw(now) {
        frame = 0;
        if (reduced.matches || document.hidden || (adOpen() && lastFlightY !== undefined)) return;
        const y = window.scrollY;
        if (dirty) {
            measure(y);
            lastFlightY = undefined;
        }
        const g = geometry;
        const paint = now - lastSpray >= 1000 / 30 - 1;
        // Read animated CSS before changing the aircraft transform or canvas.
        const transform = paint && !mist.hidden ? getComputedStyle(grass).transform : 'none';
        const sway = transform === 'none' ? null : new DOMMatrixReadOnly(transform);
        setLanded(y >= g.end - .5);
        const flightY = landed ? g.end : Math.max(g.start, y);
        if (flightY !== lastFlightY) {
            paintFlight(g, flightY);
            lastFlightY = flightY;
        }
        if (!mist.hidden) {
            if (paint) paintMist(now, sway);
            schedule();
        }
    }

    function schedule() {
        if (!frame && !reduced.matches && !document.hidden && (!adOpen() || lastFlightY === undefined)) frame = requestAnimationFrame(draw);
    }
    function invalidate() {
        dirty = true;
        schedule();
    }
    function translate() {
        const lang = document.documentElement.lang === 'en' ? 'en' : 'or';
        photo.alt = photo.getAttribute('data-alt-' + lang);
        points.forEach((button, index) => {
            const label = parts[index].querySelector('h3').getAttribute('data-' + lang);
            button.setAttribute('aria-label', label);
        });
        callout.textContent = points[current].getAttribute('aria-label');
        invalidate();
    }
    function motion() {
        story.classList.toggle('in-flight', !reduced.matches);
        if (reduced.matches) {
            mist.hidden = true;
            clearTimeout(timer);
            for (const el of [stage, craft]) el.removeAttribute('style');
            setLanded(true);
            story.classList.remove('is-launching');
        } else {
            queueTour();
            invalidate();
        }
    }
    function visibility() {
        story.classList.toggle('is-visible', !document.hidden);
        queueTour();
        if (document.hidden) {
            cancelAnimationFrame(frame);
            frame = 0;
            mist.hidden = true;
        } else invalidate();
    }

    // Keep the scene free of broken image placeholders until its artwork is supplied.
    function showGrass() {
        if (grass.naturalWidth) {
            grass.hidden = false;
            if (spray) canopy = cropOutline() || fallbackCanopy;
            invalidate();
        }
    }
    if (!photo.complete) photo.addEventListener('load', invalidate, { once: true });
    if (grass.complete) showGrass();
    else grass.addEventListener('load', showGrass, { once: true });
    story.classList.add('has-parts');
    story.classList.toggle('awaiting-model', Boolean(window.loadDroneModel));
    select(0);
    translate();
    motion();
    visibility();
    new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    let wasAdOpen = adOpen();
    new MutationObserver(() => {
        const open = adOpen();
        if (open === wasAdOpen) return;
        wasAdOpen = open;
        queueTour();
        if (open) {
            cancelAnimationFrame(frame);
            frame = 0;
        } else invalidate();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if ('ResizeObserver' in window) {
        const resize = new ResizeObserver(entries => {
            if (entries.some(entry => entry.target === slots[2])) annotate();
            invalidate();
        });
        [...all('.flight-scene'), ...slots, document.querySelector('.top-bar')].forEach(el => resize.observe(el));
    }
    if ('IntersectionObserver' in window) {
        const preload = new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            preload.disconnect();
            loadViewer();
        }, { rootMargin: '700px 0px' });
        preload.observe(tour);
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                entry.target.classList.toggle('in-view', entry.isIntersecting);
                if (entry.target === stage) {
                    inView = entry.isIntersecting;
                    queueTour();
                }
            }
        });
        all('.flight-scene').forEach(el => observer.observe(el));

        // One-shot reveals finish even when the reader stops scrolling.
        const entrance = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('entered');
                entrance.unobserve(entry.target);
            }
        });
        [...reveals, copy[2]].forEach(el => entrance.observe(el));
    } else {
        loadViewer();
    }
    if (!('ResizeObserver' in window)) window.addEventListener('resize', annotate);
    if (reduced.addEventListener) reduced.addEventListener('change', motion);
    else reduced.addListener(motion);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', invalidate);
    window.addEventListener('orientationchange', invalidate);
    window.addEventListener('pageshow', invalidate);
    document.addEventListener('visibilitychange', visibility);
    document.fonts.ready.then(invalidate);
})();

// A single media element follows the site's language and visibility.
(() => {
    const section = document.querySelector('.flight-ad');
    if (!section) return;
    const popup = section.querySelector('.ad-popup');
    const close = popup.querySelector('.ad-close');
    const slot = section.querySelector('.ad-slot');
    const frame = section.querySelector('.ad-frame');
    const video = section.querySelector('video');
    const sound = section.querySelector('.ad-sound');
    const play = section.querySelector('.ad-play');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const odia = 'assets/video/mo-krushi-drone-odia.mp4';
    const hindi = 'assets/video/mo-krushi-drone-hindi.mp4';
    const isOdia = () => document.documentElement.lang === 'or';
    let opening = true, closing = false, visible = false, paused = reduced.matches;
    let suspended = false;
    let previousFocus, closeTimer, stallTimer;
    const failed = new Set();
    let source, resumeAt = 0, attempt = 0;

    function labels() {
        const or = isOdia();
        popup.setAttribute('aria-label', or ? 'ମୋ କୃଷି ଡ୍ରୋନ୍' : 'Mo Krushi Drone');
        close.setAttribute('aria-label', or ? 'ବିଜ୍ଞାପନ ବନ୍ଦ କରନ୍ତୁ' : 'Close Advertisement');
        const playing = !video.paused;
        play.classList.toggle('playing', playing);
        play.setAttribute('aria-label', playing ? (or ? 'ଭିଡିଓ ରୋକନ୍ତୁ' : 'Pause Video')
            : (or ? 'ଭିଡିଓ ଚଲାନ୍ତୁ' : 'Play Video'));
        sound.setAttribute('aria-pressed', String(!video.muted));
        sound.setAttribute('aria-label', video.muted ? (or ? 'ଶବ୍ଦ ଚାଲୁ କରନ୍ତୁ' : 'Unmute Video')
            : (or ? 'ଶବ୍ଦ ବନ୍ଦ କରନ୍ତୁ' : 'Mute Video'));
    }

    // A stalled opening stream must not strand the visitor behind the dialog.
    function watchStall() {
        clearTimeout(stallTimer);
        if (popup.open && !paused && !closing && !document.hidden) {
            stallTimer = setTimeout(dismiss, 12000);
        }
    }

    async function sync() {
        const id = ++attempt;
        clearTimeout(stallTimer);
        const active = opening ? popup.open && !closing : visible;
        if (!source || !active || paused || suspended || document.hidden || section.hidden) {
            video.pause();
            return;
        }
        if (resumeAt > 0) {
            watchStall();
            return; // Wait for the replacement track's duration before seeking.
        }
        try {
            if (video.paused || video.readyState < 3) watchStall();
            await video.play();
        } catch (error) {
            if (id !== attempt) return;
            clearTimeout(stallTimer);
            if (!video.muted && error.name !== 'NotSupportedError') {
                video.muted = true;
                return sync();
            }
            // Both autoplay modes were refused. Leave a keyboard-accessible play button.
            paused = true;
            video.pause();
            labels();
        }
    }

    function chooseSource() {
        labels();
        if (suspended || closing || section.hidden) return sync();
        const preferred = isOdia() ? odia : hindi;
        const path = failed.has(preferred) ? (preferred === odia ? hindi : odia) : preferred;
        if (failed.has(path)) {
            dismiss();
            section.hidden = true;
            return sync();
        }

        if (source !== path) {
            // Keep the last position through rapid toggles before metadata arrives.
            if (!resumeAt && !video.ended) resumeAt = video.currentTime;
            ++attempt;
            video.pause();
            source = path;
            video.preload = opening && !paused && !document.hidden ? 'auto' :
                (opening || visible ? 'metadata' : 'none');
            video.src = path;
        } else if (visible && video.preload === 'none') {
            video.preload = 'metadata';
        }
        sync();
    }

    video.addEventListener('loadedmetadata', () => {
        if (!resumeAt || video.readyState < 1 || video.currentSrc !== video.src) return;
        video.currentTime = Math.min(resumeAt, Math.max(0, video.duration - .05));
        resumeAt = 0;
        sync();
    });
    video.addEventListener('error', () => {
        if (!video.error || !source || failed.has(source)) return;
        failed.add(source);
        chooseSource();
    });

    function finishDismissal() {
        clearTimeout(closeTimer);
        popup.close();
        document.documentElement.classList.remove('drone-ad-open');
        slot.append(frame);
        video.preload = 'metadata';
        opening = false;
        closing = false;
        video.loop = true;
        video.muted = true;
        resumeAt = 0;
        if (video.readyState) video.currentTime = 0;
        paused = reduced.matches;
        const target = previousFocus?.isConnected && previousFocus !== document.body
            ? previousFocus : document.querySelector('.flight-back');
        target?.focus({ preventScroll: true });
        chooseSource();
    }

    function dismiss() {
        if (!popup.open || closing) return;
        closing = true;
        ++attempt;
        clearTimeout(stallTimer);
        video.pause();
        video.muted = true;
        popup.classList.add('closing');
        if (reduced.matches || document.hidden || video.error) finishDismissal();
        else closeTimer = setTimeout(finishDismissal, 160);
    }

    function openOnce() {
        if (!opening || popup.open || section.hidden || suspended) return;
        previousFocus = document.activeElement;
        try {
            popup.showModal();
        } catch {
            // Older browsers without modal support retain the inline player.
            opening = false;
            chooseSource();
            return;
        }
        popup.append(frame);
        video.loop = false;
        video.muted = false;
        document.documentElement.classList.add('drone-ad-open');
        labels();
        sync();
    }

    close.addEventListener('click', dismiss);
    popup.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss();
    });
    video.addEventListener('ended', dismiss);
    video.addEventListener('waiting', watchStall);
    video.addEventListener('playing', () => {
        clearTimeout(stallTimer);
        labels();
    });
    for (const event of ['pause', 'volumechange']) video.addEventListener(event, labels);
    sound.addEventListener('click', () => {
        video.muted = !video.muted;
        labels();
    });
    play.addEventListener('click', () => {
        paused = !video.paused;
        sync();
    });
    reduced.addEventListener?.('change', () => {
        paused = reduced.matches;
        sync();
    });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', () => {
        suspended = true;
        ++attempt;
        clearTimeout(stallTimer);
        video.pause();
        if (popup.open) finishDismissal();
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            suspended = false;
            chooseSource();
        }
    });
    new MutationObserver(chooseSource).observe(document.documentElement, {
        attributes: true, attributeFilter: ['lang']
    });

    // Observe the stationary slot, never the player while it is in the dialog.
    function setVisible(value) {
        if (visible === value) return;
        visible = value;
        if (!opening) chooseSource();
    }
    section.hidden = false;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
            setVisible(entries[entries.length - 1].intersectionRatio >= .3);
        }, { threshold: [0, .3] }).observe(slot);
    } else {
        const check = () => {
            const rect = slot.getBoundingClientRect();
            setVisible(rect.top < innerHeight - rect.height * .3 && rect.bottom > rect.height * .3);
        };
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('resize', check);
        check();
    }

    // Resolve the language while the existing page buffer is still on screen.
    chooseSource();
    const buffer = document.getElementById('pageBufferOverlay');
    if (buffer?.classList.contains('is-active')) {
        const ready = new MutationObserver(() => {
            if (buffer.classList.contains('is-active')) return;
            ready.disconnect();
            openOnce();
        });
        ready.observe(buffer, { attributes: true, attributeFilter: ['class'] });
    } else openOnce();
})();
