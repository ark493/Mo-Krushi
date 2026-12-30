(() => {
    'use strict';
    const hero = document.querySelector('.product-hero');
    if (!hero) return;

    const slides = [...hero.querySelectorAll('.product-slide')];
    const dots = [...hero.querySelectorAll('.product-dot')];
    const toggle = hero.querySelector('.product-toggle');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let active = 0;
    let visible = !('IntersectionObserver' in window);
    let paused = motion.matches;
    let pending = null;
    let queued = null;
    let switching = false;
    let touch;
    let request = 0;

    const onScreen = () => visible && !document.hidden;
    const running = () => onScreen() && !paused;
    function labels() {
        const odia = document.documentElement.lang === 'or';
        hero.setAttribute('aria-label', odia ? 'ଉତ୍ପାଦ' : 'Product');
        const name = paused
            ? (odia ? 'ସ୍ୱୟଂଚାଳିତ ପରିବର୍ତ୍ତନ ଆରମ୍ଭ କରନ୍ତୁ' : 'Play Slideshow')
            : (odia ? 'ସ୍ୱୟଂଚାଳିତ ପରିବର୍ତ୍ତନ ବନ୍ଦ କରନ୍ତୁ' : 'Pause Slideshow');
        toggle.classList.toggle('paused', paused);
        toggle.title = name;
        toggle.setAttribute('aria-label', name);
    }

    const media = slides.map(slide => {
        const video = slide.querySelector('video');
        const photo = slide.querySelector('.product-scene img');
        const object = slide.querySelector('.product-object');
        const base = 'assets/images/' + slide.dataset.product + '-product';
        video.muted = true;
        video.addEventListener('error', () => video.classList.remove('playing'));

        // Only mount optional artwork after it loads. Keep the farm photo on failure.
        let ready;
        function prepare() {
            if (!ready) {
                const poster = new Image();
                poster.onload = () => {
                    photo.src = poster.src;
                    video.poster = poster.src;
                };
                poster.src = base + '-poster.jpg';
                const image = new Image();
                image.alt = '';
                const artwork = new Promise(resolve => {
                    image.onload = () => { object.append(image); resolve(); };
                    image.onerror = resolve;
                });
                image.src = base + '.png';
                ready = Promise.all([artwork, photo.decode().catch(() => {
                    if (!photo.naturalWidth) photo.src = 'assets/images/hero-paddy.jpg';
                })]);
            }
            if (!video.src && !paused) {
                video.preload = 'auto';
                video.src = video.dataset.src;
            }
            return ready;
        }
        return { video, prepare };
    });

    function play(index) {
        const {video} = media[index];
        video.playbackRate = 1;
        return video.play().then(() => {
            if (running() && (active === index || pending === index)) {
                video.classList.add('playing');
            } else {
                video.pause();
            }
        });
    }

    function cancelPending() {
        ++request;
        if (pending !== null) media[pending].video.pause();
        pending = null;
    }

    async function select(index) {
        if (switching) {
            queued = index;
            return;
        }
        if (pending === index) return;
        cancelPending();
        if (index === active) {
            if (running() && (media[active].video.paused || media[active].video.ended)) sync();
            return;
        }

        const token = request;
        pending = index;
        const incoming = media[index];
        const outgoing = media[active];
        await incoming.prepare();
        if (token !== request || !onScreen()) return;

        // The active layer retains its final frame until playback actually starts.
        // Freeze a manually interrupted slide on its current frame before
        // starting the next decoder. Automatic changes already reached ended.
        outgoing.video.pause();
        if (incoming.video.currentTime !== 0) incoming.video.currentTime = 0;
        if (running()) {
            try {
                await play(index);
            } catch {
                if (token !== request) return;
                incoming.video.classList.remove('playing');
                paused = true;
                labels();
            }
        }
        if (token !== request || !onScreen()) return;
        pending = null;
        switching = true;
        active = index;
        hero.classList.toggle('switching', !motion.matches);
        slides.forEach((slide, i) => {
            slide.classList.toggle('is-current', i === active);
            slide.setAttribute('aria-hidden', String(i !== active));
            dots[i].setAttribute('aria-pressed', String(i === active));
        });

        // Wait for the actual CSS effects, including cancellation on reduced motion.
        const effects = hero.getAnimations({subtree:true}).filter(effect =>
            effect.animationName === 'product-depth' ||
            effect.effect.target.classList.contains('product-scene'));
        await Promise.allSettled(effects.map(effect => effect.finished));
        hero.classList.remove('switching');
        switching = false;
        outgoing.video.classList.remove('playing');
        const next = queued;
        queued = null;
        if (next !== null && onScreen()) select(next);
    }

    media.forEach(({video}, index) => {
        video.addEventListener('ended', () => {
            if (active === index && running() && pending === null) select(1 - index);
        });
        video.addEventListener('playing', () => {
            if (active === index && running() && pending === null) media[1 - index].prepare();
        });
    });

    function sync() {
        cancelPending();
        labels();
        const current = media[active];
        if (!running()) {
            queued = null;
            current.video.pause();
            if (onScreen()) current.prepare();
            return;
        }
        if (current.video.ended) {
            select(1 - active);
            return;
        }
        current.prepare();
        if (!current.video.paused) return;
        play(active).catch(() => {
            if (current === media[active] && running() && current.video.paused) {
                current.video.classList.remove('playing');
                paused = true;
                labels();
            }
        });
    }
    dots.forEach((button, i) => button.addEventListener('click', () => select(i)));
    toggle.addEventListener('click', () => {
        paused = !paused;
        sync();
    });
    hero.addEventListener('touchstart', event => {
        touch = event.touches.length === 1 && !event.target.closest('button') ? event.touches[0] : null;
    }, {passive:true});
    hero.addEventListener('touchend', event => {
        if (!touch) return;
        const dx = event.changedTouches[0].clientX - touch.clientX;
        const dy = event.changedTouches[0].clientY - touch.clientY;
        touch = null;
        if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) select(1 - active);
    }, {passive:true});
    hero.addEventListener('touchcancel', () => { touch = null; }, {passive:true});

    new MutationObserver(labels).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', () => {
        if (motion.matches) paused = true;
        sync();
    });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
        }).observe(hero);
    }
    hero.querySelector('.product-controls').hidden = false;
    sync();
})();