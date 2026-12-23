// Exact 6-stage cinematic scroll-driven choreography for the Mo Krushi IoT Soil Testing Device.
// Stages 01–05 are strictly scroll-driven (OFF -> Ready -> Insert -> Analysis + Readings -> Extract).
// Stage 06 unlocks interactive mouse/touch 3D rotation with live 3D-locked component pointers.
(() => {
    'use strict';

    const story = document.querySelector('.soil-story');
    const canvas = document.getElementById('soilCanvas');
    const steps = [...document.querySelectorAll('.soil-step')];
    const pointerWrap = document.getElementById('soilPointer');
    const pointerLine = document.getElementById('soilPointerLine');
    const pointerDot = document.getElementById('soilPointerDot');
    const pointerCallout = document.getElementById('soilPointerCallout');
    const hotspotsWrap = document.getElementById('soilHotspots');
    const partButtons = [...document.querySelectorAll('.soil-part-item')];
    if (!story || !canvas || steps.length !== 6) return;

    const compact = matchMedia('(max-width: 1024px)');
    const stageWrap = story.querySelector('.soil-stage-wrap');
    const isStacked = () => window.innerWidth <= 640 && window.innerHeight > 520;
    const adOpen = () => document.documentElement.classList.contains('soil-ad-open');
    const pointerSvg = pointerLine.ownerSVGElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = t => t * t * (3 - 2 * t);

    // 4 interactive components for Stage 06
    const COMPONENTS = [
        {
            meshes: ['Main_Enclosure', 'Protective_Corner_Pads', 'Side_Button', 'Rear_Panel'],
            point: [0.46, 0.12, 0.14],
            side: 'right',
            en: 'Protective Enclosure',
            or: 'ସୁରକ୍ଷା କଭର',
            viewYaw: -0.58,
            viewPitch: 0.16
        },
        {
            meshes: ['Digital_Display', 'Front_Bezel', 'Status_LED'],
            point: [0.20, 0.08, 0.26],
            side: 'right',
            en: 'Digital Display',
            or: 'ଡିଜିଟାଲ୍ ଡିସ୍‌ପ୍ଲେ',
            viewYaw: 0.02,
            viewPitch: 0.05
        },
        {
            meshes: ['Antenna', 'Antenna_Base'],
            point: [0.28, 0.80, 0.0],
            side: 'left',
            en: 'Wireless Antenna',
            or: 'ୱାୟାରଲେସ୍ ଆଣ୍ଟେନା',
            viewYaw: 0.42,
            viewPitch: 0.10
        },
        {
            meshes: ['Sensor_Probe_01', 'Sensor_Probe_02', 'Sensor_Probe_03', 'Probe_Base'],
            point: 'Sensor_Probe_02',
            side: 'right',
            en: 'Sensor Probes',
            or: 'ସେନ୍ସର୍ ପ୍ରୋବ୍',
            viewYaw: -0.28,
            viewPitch: -0.06
        }
    ];

    // Calibrated 3D keyframes matching the exact 6 stages (soil surface fixed at soilY = -0.95):
    const KEYFRAMES = [
        // 0 — Stage 01: POWER OFF (3/4 view, black screen, LED OFF)
        { yaw: -0.44, pitch:  0.14, roll: 0, zoom: 0.72, deviceY:  0.10, offsetX: 0.00, offsetY: 0.04, soilOpacity: 0.00, soilY: -0.95, cutaway: 0.00, highlight: null, pointer: null },
        // 1 — Stage 02: POWER ON (upright, Ready + cyan LED ON, moves down toward existing soil)
        { yaw:  0.00, pitch:  0.10, roll: 0, zoom: 0.56, deviceY:  0.46, offsetX: 0.00, offsetY: 0.04, soilOpacity: 1.00, soilY: -0.95, cutaway: 0.00, highlight: null, pointer: null },
        // 2 — Stage 03: SOIL INSERTION (ONLY metallic probes enter soil; still Ready)
        { yaw:  0.05, pitch:  0.06, roll: 0, zoom: 0.66, deviceY: -0.32, offsetX: 0.00, offsetY: 0.22, soilOpacity: 1.00, soilY: -0.95, cutaway: 0.05, highlight: null, pointer: null },
        // 3 — Stage 04: SOIL ANALYSIS & DISPLAY READINGS (probes inserted, cutaway opens, readings ON!)
        { yaw:  0.10, pitch: -0.01, roll: 0, zoom: 0.90, deviceY: -0.32, offsetX: 0.00, offsetY: 0.96, soilOpacity: 1.00, soilY: -0.95, cutaway: 1.00, highlight: ['Sensor_Probe_01', 'Sensor_Probe_02', 'Sensor_Probe_03', 'Probe_Base'], pointer: { point: 'Sensor_Probe_02', side: 'right', en: 'Soil Sensing Probes', or: 'ମାଟି ସେନ୍ସର୍ ପ୍ରୋବ୍' } },
        // 4 — Stage 05: DEVICE EXTRACTION (lifts out cleanly, readings stay visible, soil fades away)
        { yaw:  0.18, pitch:  0.10, roll: 0, zoom: 0.64, deviceY:  0.44, offsetX: 0.00, offsetY: 0.04, soilOpacity: 0.22, soilY: -0.95, cutaway: 0.00, highlight: null, pointer: null },
        // 5 — Stage 06: FINAL INTERACTIVE 3D PRODUCT SHOWCASE (drag rotate + component hotspots)
        { yaw: -0.40, pitch:  0.14, roll: 0, zoom: 0.76, deviceY:  0.10, offsetX: 0.00, offsetY: 0.04, soilOpacity: 0.00, soilY: -0.95, cutaway: 0.00, highlight: null, pointer: null }
    ];

    let viewer = null;
    let raf = 0;
    let visible = !('IntersectionObserver' in window);
    let activeIdx = -1;
    let selectedPart = 0;
    let interactive = false;
    let userYaw = -0.40;
    let userPitch = 0.14;
    let targetYaw = -0.40;
    let targetPitch = 0.14;
    let userDragged = false;
    let pointers = new Map();

    // Create 4 clickable hotspot buttons pinned to real 3D coordinates during Stage 06
    const hotspotBtns = COMPONENTS.map((comp, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'soil-hotspot-btn';
        btn.setAttribute('aria-pressed', String(idx === 0));
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectPart(idx, true);
        });
        hotspotsWrap.append(btn);
        return btn;
    });

    partButtons.forEach((btn, idx) => {
        btn.addEventListener('click', () => selectPart(idx, true));
    });

    function selectPart(idx, rotateTo) {
        selectedPart = idx;
        partButtons.forEach((b, i) => {
            b.classList.toggle('is-active', i === idx);
            b.setAttribute('aria-selected', String(i === idx));
        });
        hotspotBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
        if (rotateTo && interactive) {
            userDragged = true;
            targetYaw = COMPONENTS[idx].viewYaw;
            targetPitch = COMPONENTS[idx].viewPitch;
        }
        schedule();
    }

    // Display changes follow the same reversible stage coordinate as the probes.
    function screenState(pos) {
        const powered = pos >= .5;
        const displayMode = !powered ? 'off' : pos < 1.28 ? 'welcome'
            : pos < 2.45 ? 'ready' : pos < 2.78 ? 'analysis' : 'readings';
        return {
            displayMode,
            brightness: reduced.matches ? Number(powered) : ease(clamp((pos - .5) / .32)),
            ledOn: Number(powered),
            language: document.documentElement.lang === 'en' ? 'en' : 'or',
            loadingDot: reduced.matches ? -1 : Math.floor(performance.now() / 200) % 3
        };
    }

    function interpolatePose(posFloat) {
        const maxIdx = KEYFRAMES.length - 1;
        const clamped = clamp(posFloat, 0, maxIdx);
        const i0 = Math.floor(clamped);
        const i1 = Math.min(maxIdx, i0 + 1);
        const t = ease(clamped - i0);
        const a = KEYFRAMES[i0];
        const b = KEYFRAMES[i1];

        const nearest = (clamped - i0) < 0.5 ? a : b;

        return {
            yaw: lerp(a.yaw, b.yaw, t),
            pitch: lerp(a.pitch, b.pitch, t),
            roll: lerp(a.roll, b.roll, t),
            zoom: lerp(a.zoom, b.zoom, t),
            deviceY: lerp(a.deviceY, b.deviceY, t),
            offsetX: lerp(a.offsetX, b.offsetX, t),
            offsetY: lerp(a.offsetY, b.offsetY, t),
            soilOpacity: lerp(a.soilOpacity, b.soilOpacity, t),
            soilY: lerp(a.soilY, b.soilY, t),
            cutaway: lerp(a.cutaway, b.cutaway, t),
            highlight: nearest.highlight,
            pointer: nearest.pointer
        };
    }

    function updatePointer(pointer, canvasWidth, canvasHeight) {
        if (!pointerWrap || !viewer || !pointer) {
            if (pointerWrap) pointerWrap.hidden = true;
            return;
        }
        const [px, py] = viewer.projectPoint(pointer.point);
        const isEn = document.documentElement.lang === 'en';
        const label = isEn ? pointer.en : pointer.or;
        if (pointerCallout.textContent !== label) pointerCallout.textContent = label;
        pointerWrap.hidden = false;

        // Mobile labels occupy a separate row below the actual drawing area.
        const small = compact.matches;
        const width = small ? canvasWidth : 100;
        const height = small ? canvasHeight : 100;
        pointerSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        const x = px * width / 100, y = py * height / 100;
        pointerDot.setAttribute('cx', x);
        pointerDot.setAttribute('cy', y);
        pointerDot.setAttribute('r', small ? 4 : 1.4);
        if (small) {
            pointerCallout.style.removeProperty('left');
            pointerCallout.style.removeProperty('top');
            pointerLine.setAttribute('d', `M ${x} ${y} L ${width / 2} ${height}`);
            return;
        }
        const narrow = canvasWidth < 460;
        const offset = (pointer.side === 'left' ? -1 : 1) * (narrow ? 18 : 22);
        const tx = clamp(px + offset, narrow ? 28 : 18, narrow ? 72 : 82);
        const probe = pointer.point === 'Sensor_Probe_02';
        const ty = probe ? clamp(py + 6, 68, 85) : clamp(py - (narrow ? 10 : 8), 16, 84);
        pointerLine.setAttribute('d', `M ${x} ${y} L ${tx} ${ty}`);
        pointerCallout.style.left = tx + '%';
        pointerCallout.style.top = (ty + (probe ? 5.5 : narrow ? -7 : -5.5)) + '%';
    }

    function updateHotspots(width, height) {
        if (!hotspotsWrap || !viewer || !interactive) {
            if (hotspotsWrap) hotspotsWrap.hidden = true;
            return;
        }
        hotspotsWrap.hidden = false;
        const isEn = document.documentElement.lang === 'en';
        const placed = [];
        // Prioritize the selected point. Closely spaced alternatives remain
        // selectable via the existing component list alongside the viewer.
        const order = [selectedPart, ...COMPONENTS.keys()];
        for (const idx of new Set(order)) {
            const comp = COMPONENTS[idx];
            const [x, y] = viewer.projectPoint(comp.point);
            const btn = hotspotBtns[idx];
            // Keep the entire 44px hit area inside the stage, while the dot
            // stays on the model even when its component approaches an edge.
            if (compact.matches) {
                const px = x * width / 100, py = y * height / 100;
                const cx = clamp(px, 22, width - 22), cy = clamp(py, 22, height - 22);
                btn.hidden = placed.some(([a, b]) => Math.abs(cx - a) < 44 && Math.abs(cy - b) < 44);
                if (btn.hidden) continue;
                placed.push([cx, cy]);
                btn.style.left = cx + 'px';
                btn.style.top = cy + 'px';
                btn.style.setProperty('--marker-x', px - cx + 'px');
                btn.style.setProperty('--marker-y', py - cy + 'px');
            } else {
                btn.hidden = false;
                btn.style.left = clamp(x, 4, 96) + '%';
                btn.style.top = clamp(y, 4, 96) + '%';
            }
            btn.setAttribute('aria-label', isEn ? comp.en : comp.or);
        }
    }

    // Interpolate around the boundaries, holding the corresponding pose
    // through long readings and component descriptions in either language.
    function compactIndex(boxes, height, scrollY, stageHeight) {
        const focus = isStacked()
            ? stageHeight + Math.max(40, (height - stageHeight) * 0.36)
            : Math.min(height * .46, boxes[0].top + boxes[0].height / 2);
        for (let i = 1; i < boxes.length; i++) {
            const span = Math.min(height * .2, boxes[i-1].height * .45, boxes[i].height * .45);
            const delta = focus + scrollY - boxes[i].top;
            if (delta <= span) return i - 1 + clamp(.5 + delta / Math.max(1, 2 * span));
        }
        return boxes.length - 1;
    }

    let boxes, centers, width, height, stageHeight = 0, previous;
    function invalidate() {
        boxes = previous = null;
        schedule();
    }

    function computeScrollIndex() {
        const scrollY = window.scrollY;
        if (!boxes) {
            // Use document positions, excluding the animated entry transform on each step.
            const origin = steps[0].offsetParent.getBoundingClientRect().top + scrollY;
            boxes = steps.map(step => ({top: origin + step.offsetTop, height: step.offsetHeight}));
            centers = boxes.map(box => box.top + box.height / 2);
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            stageHeight = stageWrap ? stageWrap.offsetHeight : 0;
        }
        if (compact.matches) return compactIndex(boxes, window.innerHeight, scrollY, stageHeight);
        const focusY = scrollY + window.innerHeight * 0.48;
        if (focusY <= centers[0]) return 0;
        const last = centers.length - 1;
        if (focusY >= centers[last]) return last;
        for (let i = 0; i < last; i++) {
            const c0 = centers[i];
            const c1 = centers[i + 1];
            if (focusY >= c0 && focusY <= c1) {
                return i + clamp((focusY - c0) / Math.max(1, c1 - c0));
            }
        }
        return 0;
    }

    function setActiveStep(idx) {
        if (idx === activeIdx) return;
        activeIdx = idx;
        steps.forEach((el, i) => el.classList.toggle('is-active', i === idx));
        const nowInteractive = idx === 5;
        if (nowInteractive !== interactive) {
            interactive = nowInteractive;
            story.classList.toggle('is-interactive', interactive && Boolean(viewer));
            if (!interactive) {
                userDragged = false;
                pointers.clear();
                hotspotsWrap.hidden = true;
            }
        }
    }

    let loadingTimer = 0;
    let lateFrames = 0;
    let pixelCap = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ? 1.25 : 2;
    function updateFrame(now) {
        raf = 0;
        if (!visible || document.hidden || (adOpen() && previous) || (!boxes && !steps[0].offsetParent)) return;
        const pos = computeScrollIndex();
        const nearestIdx = Math.round(pos);
        setActiveStep(nearestIdx);

        if (!viewer || !width || !height) return;
        const pose = reduced.matches ? { ...KEYFRAMES[nearestIdx] } : interpolatePose(pos);

        if (interactive) {
            if (userDragged) {
                const dy = targetYaw - userYaw;
                const dp = targetPitch - userPitch;
                if (Math.abs(dy) > 0.002 || Math.abs(dp) > 0.002) {
                    userYaw += dy * 0.16;
                    userPitch += dp * 0.16;
                    schedule();
                } else {
                    userYaw = targetYaw;
                    userPitch = targetPitch;
                }
                pose.yaw = userYaw;
                pose.pitch = userPitch;
            } else {
                userYaw = targetYaw = pose.yaw;
                userPitch = targetPitch = pose.pitch;
            }
            const comp = COMPONENTS[selectedPart];
            pose.highlight = comp.meshes;
            pose.pointer = { point: comp.point, side: comp.side, en: comp.en, or: comp.or };
        }

        Object.assign(pose, screenState(pos));
        const loading = pose.displayMode === 'welcome' || pose.displayMode === 'analysis';
        if (loading && !reduced.matches && !adOpen() && !loadingTimer) {
            // Refresh just the loading dots between scroll events via the same frame queue.
            loadingTimer = setTimeout(() => {
                loadingTimer = 0;
                schedule();
            }, 200);
        } else if (!loading || reduced.matches || adOpen()) {
            clearTimeout(loadingTimer);
            loadingTimer = 0;
        }
        // Compact steps hold the same pose during long passages of text.
        const geometryChanged = !previous || previous.pos !== pos ||
            previous.yaw !== pose.yaw || previous.pitch !== pose.pitch ||
            previous.part !== selectedPart || previous.language !== pose.language;
        if (!geometryChanged && (!loading || previous.dot === pose.loadingDot)) return;
        viewer.setState(pose, width, height, pixelCap);
        if (geometryChanged) {
            updatePointer(pose.pointer, width, height);
            updateHotspots(width, height);
            lateFrames = performance.now() - now > 18 ? lateFrames + 1 : 0;
            if (lateFrames >= 8) pixelCap = 1.25;
        }
        previous = {pos, yaw: pose.yaw, pitch: pose.pitch, part: selectedPart,
            language: pose.language, dot: pose.loadingDot};
    }

    function stopFrame() {
        cancelAnimationFrame(raf);
        clearTimeout(loadingTimer);
        raf = loadingTimer = lateFrames = 0;
    }

    function schedule() {
        if (visible && !document.hidden && (!adOpen() || !previous) && !raf) raf = window.requestAnimationFrame(updateFrame);
    }

    // Mouse & touch drag rotation ONLY during Stage 06
    canvas.addEventListener('pointerdown', (e) => {
        if (!viewer || !interactive || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        userDragged = true;
    });
    canvas.addEventListener('pointermove', (e) => {
        const prev = pointers.get(e.pointerId);
        if (!prev || !interactive) return;
        const k = Math.PI / Math.max(240, width || 0);
        targetYaw += (e.clientX - prev.x) * k * 1.4;
        targetPitch = clamp(targetPitch + (e.clientY - prev.y) * k * 0.9, -0.7, 0.9);
        userYaw = targetYaw;
        userPitch = targetPitch;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        schedule();
    });
    const endDrag = (e) => pointers.delete(e.pointerId);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);

    function syncAlt() {
        const img = document.querySelector('.soil-fallback');
        if (!img) return;
        const isEn = document.documentElement.lang === 'en';
        img.alt = isEn ? 'IoT Based Mo Krushi Soil Testing Device' : 'IoT ଆଧାରିତ ମୋ କୃଷି ମାଟି ପରୀକ୍ଷା ଯନ୍ତ୍ର';
        invalidate();
    }

    async function init() {
        setActiveStep(0);
        syncAlt();
        document.fonts?.ready.then(invalidate);
        new MutationObserver(syncAlt).observe(document.documentElement, { attributeFilter: ['lang'] });

        if (window.createSoilViewer) {
            viewer = await window.createSoilViewer(
                canvas,
                () => {
                    story.classList.add('has-3d');
                    story.classList.toggle('is-interactive', interactive);
                    schedule();
                },
                () => {
                    viewer = null;
                    pointerWrap.hidden = hotspotsWrap.hidden = true;
                    story.classList.remove('has-3d', 'is-interactive');
                }
            );
        }

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                if (visible) invalidate();
                else stopFrame();
            }).observe(canvas);
        }
        if ('ResizeObserver' in window) {
            const resize = new ResizeObserver(invalidate);
            resize.observe(story);
            const bar = document.querySelector('.top-bar');
            if (bar) resize.observe(bar);
            resize.observe(canvas);
            steps.forEach(step => resize.observe(step));
        }
        document.addEventListener('visibilitychange', () => document.hidden ? stopFrame() : invalidate());
        let wasAdOpen = adOpen();
        new MutationObserver(() => {
            const open = adOpen();
            if (open === wasAdOpen) return;
            wasAdOpen = open;
            if (open) stopFrame();
            else invalidate();
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('pageshow', invalidate);
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', invalidate);
        window.addEventListener('orientationchange', invalidate);
        reduced.addEventListener('change', invalidate);
        schedule();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

// A single 16:9 media element follows the site's language and visibility
// (mirrors the approved drone-product.js popup + bottom section lifecycle).
(() => {
    'use strict';

    const section = document.querySelector('.soil-ad');
    if (!section) return;
    const popup = section.querySelector('.ad-popup');
    const close = popup.querySelector('.ad-close');
    const slot = section.querySelector('.ad-slot');
    const frame = section.querySelector('.ad-frame');
    const video = section.querySelector('video');
    const sound = section.querySelector('.ad-sound');
    const play = section.querySelector('.ad-play');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const odia = 'assets/video/mo-krushi-soil-odia.mp4';
    const hindi = 'assets/video/mo-krushi-soil-hindi.mp4';
    const isOdia = () => document.documentElement.lang === 'or';
    let opening = true, closing = false, visible = false, paused = reduced.matches;
    let suspended = false;
    let previousFocus, closeTimer, stallTimer;
    const failed = new Set();
    let source, resumeAt = 0, attempt = 0;

    function labels() {
        const or = isOdia();
        popup.setAttribute('aria-label', or ? 'ମୋ କୃଷି ମାଟି ପରୀକ୍ଷା ଯନ୍ତ୍ର' : 'Mo Krushi Soil Testing Device');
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
            // Keep the last position and mute state through rapid toggles before metadata arrives.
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
        if (popup.open) popup.close();
        popup.classList.remove('closing');
        document.documentElement.classList.remove('soil-ad-open');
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
            ? previousFocus : document.querySelector('.soil-back');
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
        document.documentElement.classList.add('soil-ad-open');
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
