// Ama Krushi Homepage Script

// Keep contact details and legal links visible when the translated row runs out of space.
function initTopBarFit() {
    const row = document.querySelector('.top-bar-inner');
    const message = row?.querySelector('.top-message');
    if (!message) return;
    const items = Array.from(row.children);
    function fit() {
        if (!row.clientWidth || window.innerWidth <= 992) return;
        message.hidden = false;
        const gap = parseFloat(getComputedStyle(row).columnGap);
        const required = items.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0);
        message.hidden = required + gap * (items.length - 1) > row.getBoundingClientRect().width;
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(row);
    else window.addEventListener('resize', fit);
    new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    document.fonts?.ready.then(fit);
    document.fonts?.addEventListener?.('loadingdone', fit);
    fit();
}

// Start optional transfers independently of the initial page load.
function whenLoaded(callback) {
    if (document.readyState === 'complete') callback();
    else window.addEventListener('load', callback, { once: true });
}

function deferPageMedia() {
    const fonts = document.querySelector('link[data-site-fonts]');
    if (fonts) whenLoaded(() => { fonts.disabled = false; });

    const targets = document.querySelectorAll('.rice-flower-border, .about-cta, iframe[data-src]');
    function activate(target) {
        if (target.matches('iframe')) {
            target.src = target.dataset.src;
            target.removeAttribute('data-src');
        } else target.classList.add('is-near');
    }
    if (!targets.length) return;
    if (!('IntersectionObserver' in window)) {
        targets.forEach(activate);
        return;
    }
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            activate(entry.target);
        }
    }, { rootMargin: '650px 0px' });
    targets.forEach(target => observer.observe(target));
}

document.addEventListener('DOMContentLoaded', () => {
    // Optional features must not block navigation, translations or reveals.
    for (const setup of [
        initPageBuffer, deferPageMedia, initLanguageSwitcher, initTopBarFit,
        initStickyHeader, initMobileMenu, initHeroSlider, initNewsFilters,
        initFarmersCounter, initFeatureGallery, initOdishaDistrictMap,
        initTestimonials, initScrollReveal, initBackToTop, initBrandText
    ]) {
        try { setup(); }
        catch (error) { console.warn(setup.name, error); }
    }
});

function loadKrushiShatiAssets() {
    if (window.__krushiShatiAssetsPromise) return window.__krushiShatiAssetsPromise;
    window.__krushiShatiAssetsPromise = (async () => {
        if (!document.querySelector('link[href$="krushi-shati.css"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'krushi-shati.css';
            document.head.appendChild(link);
        }
        const loadScript = (src) => new Promise((resolve, reject) => {
            if (document.querySelector(`script[src$="${src}"]`)) return resolve();
            const s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = resolve;
            s.onerror = reject;
            document.body.appendChild(s);
        });
        await loadScript('krushi-shati-engine.js');
        await loadScript('krushi-shati-ui.js');
    })();
    return window.__krushiShatiAssetsPromise;
}

function initBackToTop() {
    const dock = document.createElement('div');
    dock.className = 'fab-dock';
    dock.setAttribute('role', 'region');

    // 1. Krushi-Shati (Top)
    const ksSlot = document.createElement('div');
    ksSlot.className = 'fab-slot';

    const ksBtn = document.createElement('button');
    ksBtn.type = 'button';
    ksBtn.className = 'fab-btn fab-krushishati';
    ksBtn.innerHTML = `
        <img class="fab-avatar-img" src="assets/images/krushi-shati.png" alt="Krushi-Shati" width="56" height="56" hidden />
        <svg class="fab-avatar-fallback" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 8V4H8"/>
            <rect width="16" height="12" x="4" y="8" rx="4"/>
            <path d="M2 14h2"/>
            <path d="M20 14h2"/>
            <path d="M15 13v2"/>
            <path d="M9 13v2"/>
        </svg>
        <span class="fab-tooltip" aria-hidden="true"></span>`;

    const ksAvatarImg = ksBtn.querySelector('.fab-avatar-img');
    const ksAvatarFallback = ksBtn.querySelector('.fab-avatar-fallback');
    if (ksAvatarImg && ksAvatarFallback) {
        // Keep the fallback visible until the PNG is ready, including cached loads.
        const showAvatar = () => {
            ksAvatarFallback.hidden = true;
            ksAvatarImg.hidden = false;
        };
        if (ksAvatarImg.complete && ksAvatarImg.naturalWidth) showAvatar();
        else ksAvatarImg.addEventListener('load', showAvatar, { once: true });
    }

    ksSlot.append(ksBtn);

    // 2. WhatsApp (Middle)
    const waSlot = document.createElement('div');
    waSlot.className = 'fab-slot';

    const waLink = document.createElement('a');
    waLink.className = 'fab-btn fab-whatsapp';
    waLink.href = 'https://wa.me/919438754108';
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    waLink.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.25.7-1.43 1.33-1.99 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .41.01.59.01.19 0 .44-.07.69.52.25.6.86 2.09.94 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.39-.45.52-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.45 1.51.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.08.13.08.73-.17 1.43z"/>
        </svg>
        <span class="fab-tooltip" aria-hidden="true"></span>`;

    waSlot.append(waLink);

    // 3. Back To Top (Bottom, scroll-triggered)
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'back-to-top';
    button.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20V4 M5 11l7-7 7 7"/>
        </svg>`;

    dock.append(ksSlot, waSlot, button);
    document.body.append(dock);

    let visible = false;
    let pending = false;

    function update() {
        pending = false;
        const next = window.scrollY > 300;
        if (next === visible) return;
        visible = next;
        button.inert = !visible;
        button.classList.toggle('is-visible', visible);
    }

    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(update);
    }

    loadKrushiShatiAssets();

    let nameTimer;
    ksBtn.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch') return;
        clearTimeout(nameTimer);
        ksBtn.classList.add('show-name');
        nameTimer = setTimeout(() => ksBtn.classList.remove('show-name'), 1050);
    });
    ksBtn.setAttribute('aria-haspopup', 'dialog');
    ksBtn.setAttribute('aria-expanded', 'false');
    ksBtn.addEventListener('click', async () => {
        await loadKrushiShatiAssets();
        window.KrushiShatiUI?.toggle();
    });

    button.addEventListener('click', () => {
        document.querySelector('.site-header .brand-lockup')?.focus({ preventScroll: true });
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
    });

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pageshow', schedule);

    function syncLabel() {
        const isEn = document.documentElement.lang === 'en';
        dock.setAttribute('aria-label', isEn ? 'Quick Support Actions' : 'ତୁରନ୍ତ ସହାୟତା ବିକଳ୍ପ');
        ksBtn.setAttribute('aria-label', isEn ? 'Krushi-Shati' : 'କୃଷି ସାଥୀ');
        if (ksAvatarImg) ksAvatarImg.alt = isEn ? 'Krushi-Shati Digital Assistant' : 'କୃଷି ସାଥୀ ଡିଜିଟାଲ୍ ସହାୟକ';
        ksBtn.querySelector('.fab-tooltip').textContent = isEn ? 'Krushi-Shati' : 'କୃଷି ସାଥୀ';
        waLink.setAttribute('aria-label', isEn ? 'Chat on WhatsApp' : 'ହ୍ୱାଟ୍ସଆପ୍‌ରେ ଯୋଗାଯୋଗ କରନ୍ତୁ');
        waLink.querySelector('.fab-tooltip').textContent = isEn ? 'WhatsApp' : 'ହ୍ୱାଟ୍ସଆପ୍';
        button.setAttribute('aria-label', isEn ? 'Back To Top' : 'ଉପରକୁ ଫେରନ୍ତୁ');
    }

    new MutationObserver(syncLabel).observe(document.documentElement, { attributeFilter: ['lang'] });
    button.inert = true;
    syncLabel();
    update();
}

/* ==========================================
   PAGE BUFFER & NAVIGATION OVERLAY
========================================== */
/**
 * Controls the full-screen loading/navigation spinner overlay.
 * Called: DOMContentLoaded | Triggers: pageshow, internal .html link clicks
 * Targets: #pageBufferOverlay
 */
function initPageBuffer() {
    const overlay = document.getElementById('pageBufferOverlay');
    if (!overlay) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
        overlay.classList.remove('is-active');
        return;
    }

    // Count time already displayed before DOM readiness toward the minimum.
    const firstPaint = performance.getEntriesByName?.('first-contentful-paint', 'paint')?.[0];
    const elapsed = firstPaint ? performance.now() - firstPaint.startTime : 0;
    setTimeout(() => overlay.classList.remove('is-active'), Math.max(0, 2000 - elapsed));
    overlay.classList.add('buffer-managed');

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            overlay.classList.remove('is-active');
        }
    });

    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

        const link = e.target.closest('a[href]');
        if (!link) return;

        const rawHref = link.getAttribute('href');
        if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;
        if (link.target === '_blank' || link.hasAttribute('download')) return;

        let targetUrl;
        try {
            targetUrl = new URL(rawHref, window.location.href);
        } catch {
            return;
        }

        if (targetUrl.origin !== window.location.origin) return;
        if (!targetUrl.pathname.endsWith('.html')) return;

        if (targetUrl.pathname === location.pathname && targetUrl.hash) return;
        overlay.classList.add('is-active');
        setTimeout(() => overlay.classList.remove('is-active'), 2000);
    });
}

/* ==========================================
   BILINGUAL LANGUAGE SWITCHER (ODIA / EN)
========================================== */
/**
 * Switches all [data-or][data-en] text, placeholders, and #farmersCounter between Odia and English.
 * Called: DOMContentLoaded | Triggers: click on .lang-btn[data-lang], localStorage init
 * Targets: document.documentElement.lang, .lang-btn, [data-or][data-en], [data-or-placeholder]
 */
function initLanguageSwitcher() {
    const langButtons = document.querySelectorAll('.lang-btn[data-lang]');
    const heroLabels = document.querySelectorAll('.home-page .hero-content [data-en][data-or]');
    const mobileHero = window.matchMedia('(max-width: 992px)');

    // Both translations share a grid cell so the taller one sizes each row.
    function syncHeroLabels(event) {
        const active = document.documentElement.lang;
        const slide = document.querySelector('.hero-slide.active');
        heroLabels.forEach(label => {
            const subtitle = label.matches('.hero-subtitle');
            if (!subtitle && event?.type === 'herochange') return;
            const copy = lang => (subtitle && slide?.dataset[lang === 'en' ? 'pointsEn' : 'pointsOr']) || label.dataset[lang];
            if (!mobileHero.matches) {
                label.textContent = copy(active);
                return;
            }
            const versions = ['en', 'or'].map(lang => {
                const span = document.createElement('span');
                span.lang = lang;
                span.textContent = copy(lang);
                if (lang !== active) span.setAttribute('aria-hidden', 'true');
                return span;
            });
            label.replaceChildren(...versions);
        });
    }

    if (heroLabels.length) {
        document.addEventListener('herochange', syncHeroLabels);
        if (mobileHero.addEventListener) mobileHero.addEventListener('change', syncHeroLabels);
        else mobileHero.addListener(syncHeroLabels);
    }

    /**
     * Wraps the word named by data-accent-or / data-accent-en in a span so the
     * homepage can colour it. The bilingual swap replaces textContent, so the
     * mark is rebuilt every time the language changes. Elements without the
     * attributes (every other page) are ignored.
     */
    function markHeadingAccents() {
        const activeLang = document.documentElement.lang === 'en' ? 'en' : 'or';

        document.querySelectorAll('[data-accent-or][data-accent-en]').forEach(el => {
            const word = el.getAttribute(`data-accent-${activeLang}`);
            const text = el.textContent;
            if (!word || !text) return;

            const start = text.indexOf(word);
            if (start === -1) return;

            const accent = document.createElement('span');
            accent.className = 'heading-accent';
            accent.textContent = word;

            const fragment = document.createDocumentFragment();
            if (start > 0) fragment.appendChild(document.createTextNode(text.slice(0, start)));
            fragment.appendChild(accent);
            const rest = text.slice(start + word.length);
            if (rest) fragment.appendChild(document.createTextNode(rest));

            el.replaceChildren(fragment);
        });
    }

    function setLanguage(lang) {
        const activeLang = lang === 'en' ? 'en' : 'or';
        document.documentElement.lang = activeLang;

        langButtons.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-lang') === activeLang);
        });

        document.querySelectorAll('[data-or][data-en]').forEach(el => {
            const nextText = el.getAttribute(`data-${activeLang}`);
            if (nextText !== null) {
                el.textContent = nextText;
            }
        });

        document.querySelectorAll('[data-or-placeholder][data-en-placeholder]').forEach(el => {
            const nextPlaceholder = el.getAttribute(`data-${activeLang}-placeholder`);
            if (nextPlaceholder !== null) {
                el.setAttribute('placeholder', nextPlaceholder);
            }
        });

        try { localStorage.setItem('amaKrushiHomeLang', activeLang); }
        catch { /* Language switching still works without persistent storage. */ }
        markHeadingAccents();
        if (heroLabels.length) syncHeroLabels();
        if (typeof window.updateFarmersCounterLang === 'function') {
            window.updateFarmersCounterLang(activeLang);
        }
        if (typeof window.updateOdishaMapLang === 'function') {
            window.updateOdishaMapLang(activeLang);
        }
        if (typeof window.updateTestimonialsLang === 'function') {
            window.updateTestimonialsLang(activeLang);
        }
    }

    langButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            setLanguage(btn.getAttribute('data-lang'));
        });
    });

    const savedLang = document.documentElement.lang;
    setLanguage(savedLang === 'en' ? 'en' : 'or');
}

/* ==========================================
   STICKY HEADER & MOBILE DRAWER
========================================== */
/**
 * Toggles the .scrolled state on #siteHeader when scrolling past 24px.
 * Called: DOMContentLoaded | Triggers: window scroll (passive)
 * Targets: #siteHeader
 */
function initStickyHeader() {
    const header = document.getElementById('siteHeader');
    if (!header) return;

    function onScroll() {
        const isScrolled = window.scrollY > 20;
        header.classList.toggle('scrolled', isScrolled);
        header.classList.toggle('is-scrolled', isScrolled);
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
}

/**
 * Opens/closes the mobile navigation drawer and closes it on Escape or link click.
 * Called: DOMContentLoaded | Triggers: click on #mobileMenuBtn / drawer links, keydown Escape
 * Targets: #mobileMenuBtn, #mobileDrawer
 */
function initMobileMenu() {
    const btn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    if (!btn || !drawer) return;

    function setOpen(isOpen) {
        drawer.classList.toggle('open', isOpen);
        btn.setAttribute('aria-expanded', String(isOpen));
        drawer.setAttribute('aria-hidden', String(!isOpen));
    }

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(!drawer.classList.contains('open'));
    });

    drawer.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('click', (e) => {
        if (drawer.classList.contains('open') && !drawer.contains(e.target) && !btn.contains(e.target)) {
            setOpen(false);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('open')) {
            setOpen(false);
            btn.focus();
        }
    });
}

/* ==========================================
   HERO MULTI-PHOTO SLIDER
========================================== */
/**
 * Auto-advances hero background slides, farmer cutouts, and indicator dots every 4500ms.
 * Called: DOMContentLoaded | Triggers: 4500ms interval timer, click on .hero-dot
 * Targets: #heroSlider, #heroDots, #heroFarmerWrap
 */
function initHeroSlider() {
    const slider = document.getElementById('heroSlider');
    const primary = document.querySelector('.home-page .hero-primary');
    const dotsContainer = document.getElementById('heroDots');
    const farmerWrap = document.getElementById('heroFarmerWrap');
    if (!slider) return;

    const slides = Array.from(slider.querySelectorAll('.hero-slide'));
    const dots = dotsContainer ? Array.from(dotsContainer.querySelectorAll('.hero-dot')) : [];
    const farmerSlides = farmerWrap ? Array.from(farmerWrap.querySelectorAll('.hero-farmer-slide')) : [];
    if (slides.length <= 1) return;

    let currentIndex = slides.findIndex(s => s.classList.contains('active'));
    if (currentIndex < 0) currentIndex = 0;

    let timerId = null;

    function prepareSlide(index) {
        const slide = slides[index];
        if (slide.dataset.background) {
            slide.style.backgroundImage = `url("${slide.dataset.background}")`;
            delete slide.dataset.background;
        }
        const farmer = farmerSlides[index]?.querySelector('img[data-src]');
        if (farmer) {
            farmer.src = farmer.dataset.src;
            delete farmer.dataset.src;
        }
    }

    function goToSlide(index) {
        const nextIndex = (index + slides.length) % slides.length;
        prepareSlide(nextIndex);
        const isProduct = slides[nextIndex].classList.contains('hero-product-slide');
        slider.classList.toggle('is-product', isProduct);
        if (primary) primary.href = isProduct ? 'product.html' : 'about.html';
        slides.forEach((s, i) => s.classList.toggle('active', i === nextIndex));
        farmerSlides.forEach((f, i) => f.classList.toggle('active', i === nextIndex));
        dots.forEach((d, i) => {
            const isActive = i === nextIndex;
            d.classList.toggle('active', isActive);
            d.setAttribute('aria-selected', String(isActive));
        });
        currentIndex = nextIndex;
        document.dispatchEvent(new Event('herochange'));
        if (document.readyState === 'complete') prepareSlide((currentIndex + 1) % slides.length);
    }

    function startTimer() {
        stopTimer();
        timerId = setInterval(() => {
            goToSlide(currentIndex + 1);
        }, 4500);
    }

    function stopTimer() {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
            goToSlide(idx);
            startTimer();
        });
    });

    goToSlide(currentIndex);
    whenLoaded(() => {
        prepareSlide((currentIndex + 1) % slides.length);
        slides.forEach((slide, index) => {
            if (slide.classList.contains('hero-product-slide')) prepareSlide(index);
        });
    });
    startTimer();
}

/**
 * Filters news cards by category if .news-filter-btn elements are present.
 * Called: DOMContentLoaded | Triggers: click on .news-filter-btn
 * Targets: .news-filter-btn, .news-featured-card, .news-sub-card
 */
function initNewsFilters() {
    const newsSection = document.getElementById('news');
    if (!newsSection) return;

    const filterBtns = Array.from(newsSection.querySelectorAll('.news-filter-btn'));
    const cards = Array.from(newsSection.querySelectorAll('[data-category]'));
    if (!filterBtns.length || !cards.length) return;

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter') || 'all';
            filterBtns.forEach(b => b.classList.toggle('active', b === btn));

            cards.forEach(card => {
                const cats = (card.getAttribute('data-category') || '').split(/\s+/);
                const matches = filter === 'all' || cats.includes(filter);
                card.classList.toggle('news-card-hidden', !matches);
            });
        });
    });
}

/* ==========================================
   SCROLL REVEAL & FARMERS COUNTER
========================================== */
/**
 * Reveals .reveal sections as they enter the viewport using IntersectionObserver.
 * Called: DOMContentLoaded | Triggers: IntersectionObserver (threshold 0.14)
 * Targets: .reveal
 */
function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) {
        items.forEach(el => el.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0 });

    items.forEach(el => observer.observe(el));
    document.documentElement.classList.add('reveals-ready');
    window.addEventListener('pageshow', event => {
        if (!event.persisted) return;
        items.forEach(el => {
            if (!el.classList.contains('is-visible')) observer.observe(el);
        });
    });
}

/**
 * Formats a number in the Indian numbering system and converts digits to Odia when lang === 'or'.
 * Called: initFarmersCounter(), updateFarmersCounterLang(), initOdishaDistrictMap()
 */
function formatIndianNumber(num, lang) {
    const formatted = Math.round(num).toLocaleString('en-IN');
    if (lang !== 'or') return formatted;
    const odiaDigits = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
    return formatted.replace(/\d/g, d => odiaDigits[Number(d)]);
}

/**
 * Animates #farmersCounter from 0 to data-target on first viewport entry and syncs language switches.
 * Called: DOMContentLoaded | Triggers: IntersectionObserver (threshold 0.35), requestAnimationFrame
 * Targets: #farmersCounter, #about
 */
function initFarmersCounter() {
    const counterEl = document.getElementById('farmersCounter');
    const sectionEl = document.getElementById('about');
    if (!counterEl || !sectionEl) return;

    const target = Number(counterEl.getAttribute('data-target')) || 9396603;
    let currentValue = target;
    let hasAnimated = false;

    function getActiveLang() {
        return document.documentElement.lang === 'en' ? 'en' : 'or';
    }

    window.updateFarmersCounterLang = function (lang) {
        counterEl.textContent = formatIndianNumber(currentValue, lang === 'en' ? 'en' : 'or');
    };

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) {
        currentValue = target;
        counterEl.textContent = formatIndianNumber(target, getActiveLang());
        hasAnimated = true;
        return;
    }

    function runCountUp() {
        if (hasAnimated) return;
        hasAnimated = true;
        const duration = 1800;
        const start = performance.now();

        function tick(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            currentValue = Math.round(target * eased);
            counterEl.textContent = formatIndianNumber(currentValue, getActiveLang());

            if (progress < 1) {
                requestAnimationFrame(tick);
            } else {
                currentValue = target;
                counterEl.textContent = formatIndianNumber(target, getActiveLang());
            }
        }

        requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                runCountUp();
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.35 });

    observer.observe(sectionEl);
}

function initFeatureGallery() {
    const gallery = document.querySelector('.feature-gallery');
    if (!gallery) return;

    const rail = gallery.querySelector('.fg-rail');
    const choices = Array.from(rail.querySelectorAll('button'));
    const captions = Array.from(gallery.querySelectorAll('.fg-caption'));
    const symbol = gallery.querySelector('.fg-symbol');
    const photos = gallery.querySelectorAll('.fg-photos img');
    const count = gallery.querySelector('.fg-count');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const total = choices.length;
    const number = n => String(n).padStart(2, '0');
    let active = 0;
    let expanded = true;
    let queued = null;
    let outgoing = null;
    const animations = [];
    let autoplay;
    let inView = false;
    let hovering = false;

    function syncAutoplay() {
        clearTimeout(autoplay);
        const paused = !inView || hovering || document.hidden || motion.matches ||
            gallery.querySelector(':focus-visible');
        gallery.querySelector('#feature-captions').setAttribute('aria-live', paused ? 'polite' : 'off');
        if (!paused) autoplay = setTimeout(() => step(1), 4500);
    }

    // Measure translated text in the existing caption grid, never in a second card.
    gallery.querySelectorAll('h3, p').forEach(label => {
        for (const lang of ['en', 'or']) {
            const measure = document.createElement('span');
            measure.className = 'fg-measure';
            measure.setAttribute('aria-hidden', 'true');
            measure.lang = lang;
            measure.textContent = label.dataset[lang];
            label.after(measure);
        }
    });

    function displayIcon(index) {
        const icon = choices[index].querySelector('svg').cloneNode(true);
        icon.setAttribute('aria-hidden', 'true');
        symbol.append(icon);
        return icon;
    }
    let current = displayIcon(active);

    function settle() {
        for (const animation of animations) {
            animation.onfinish = null;
            animation.cancel();
        }
        animations.length = 0;
        outgoing?.remove();
        outgoing = null;
        if (queued) {
            const next = queued;
            queued = null;
            select(next.index, next.open);
        }
    }

    function play(element, frames, duration, delay = 0) {
        const animation = element.animate(frames, {
            duration, delay, easing: 'cubic-bezier(.42, 0, .18, 1)', fill: 'both'
        });
        animations.push(animation);
        return animation;
    }

    // Invert a final SVG box back onto a measured source box about its center.
    function invert(first, last) {
        const x = first.left - last.left + (first.width - last.width) / 2;
        const y = first.top - last.top + (first.height - last.height) / 2;
        return `translate(${x}px, ${y}px) scale(${first.width / last.width})`;
    }

    function select(index, open = true) {
        syncAutoplay();
        if (animations.length) {
            queued = { index, open };
            return;
        }
        if (active === index && expanded === open) return;

        const changed = index !== active;
        const previous = choices[active];
        const choice = choices[index];
        if (captions[active].contains(document.activeElement)) symbol.focus({ preventScroll: true });

        // Keep scrolling confined to the thumbnail strip, before measuring First.
        const edge = rail.getBoundingClientRect();
        const item = choice.getBoundingClientRect();
        if (item.left < edge.left) rail.scrollLeft += item.left - edge.left - 5;
        if (item.right > edge.right) rail.scrollLeft += item.right - edge.right + 5;

        const first = current.getBoundingClientRect();
        const source = changed ? choice.querySelector('svg').getBoundingClientRect() : first;
        const destination = previous.querySelector('svg').getBoundingClientRect();

        active = index;
        expanded = open;
        symbol.setAttribute('aria-expanded', String(open));
        count.textContent = number(index + 1) + ' / ' + number(total);
        choices.forEach((button, i) => {
            button.setAttribute('aria-pressed', String(i === index));
            photos[i].classList.toggle('is-current', i === index);
            captions[i].classList.toggle('is-current', i === index);
            captions[i].inert = i !== index || !open;
        });
        if (changed) {
            outgoing = current;
            current = displayIcon(index);
        }

        // Last: both moving SVGs now occupy the final main slot.
        const last = current.getBoundingClientRect();
        if (motion.matches || !current.animate || !last.width || !source.width) {
            settle();
            return;
        }

        const frames = [{ transform: invert(source, last) }];
        if (changed) {
            const stage = gallery.querySelector('.fg-stage').getBoundingClientRect();
            // Keep both arcs on the copy side of the photograph, including stacked cards.
            const x = last.left + last.width / 2;
            const y = last.top + last.height / 2;
            const dx = (stage.right - x) * 0.58;
            const dy = (stage.bottom - y) * 0.48;
            frames.push({ transform: `translate(${dx}px, ${dy}px) scale(1.55)`, offset: 0.47 });
            const arc = (stage.right - x) * 0.09;
            play(outgoing, [
                { transform: invert(first, last) },
                { transform: `translate(${arc}px, ${dy}px) scale(.72)`, offset: 0.46 },
                { transform: invert(destination, last) }
            ], 850);
        }
        frames.push({ transform: 'translate(0, 0) scale(1)' });
        play(current, frames, 850);
        if (open) {
            const parts = captions[index].querySelectorAll('.fg-title, .fg-description, .fg-link');
            parts.forEach((part, i) => play(part, [
                { opacity: 0, transform: 'translateY(15px)' },
                { opacity: 1, transform: 'translateY(0)' }
            ], 220, 635 + 65 * i));
        }
        animations[animations.length - 1].onfinish = settle;
    }

    function step(delta) {
        select(((queued?.index ?? active) + delta + total) % total);
    }

    choices.forEach((button, i) => button.addEventListener('click', () => select(i)));
    gallery.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => step(Number(button.dataset.step)));
    });
    symbol.addEventListener('click', () => select(active, !expanded));
    gallery.addEventListener('keydown', event => {
        syncAutoplay();
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape') select(active, false);
        else if (event.key === 'ArrowLeft') step(-1);
        else if (event.key === 'ArrowRight') step(1);
        else if (event.key === 'Home') select(0);
        else if (event.key === 'End') select(total - 1);
        else return;
        event.preventDefault();
        if (rail.contains(event.target)) choices[queued?.index ?? active].focus({ preventScroll: true });
    });

    window.addEventListener('resize', settle);

    gallery.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        hovering = true;
        syncAutoplay();
    });
    gallery.addEventListener('pointerleave', () => {
        hovering = false;
        syncAutoplay();
    });
    gallery.addEventListener('focusin', syncAutoplay);
    gallery.addEventListener('focusout', () => queueMicrotask(syncAutoplay));
    document.addEventListener('visibilitychange', syncAutoplay);
    const motionChanged = () => {
        settle();
        syncAutoplay();
    };
    if (motion.addEventListener) motion.addEventListener('change', motionChanged);
    else motion.addListener(motionChanged);
    if (!window.IntersectionObserver) {
        inView = true;
        syncAutoplay();
        return;
    }
    const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !expanded && !gallery.matches(':focus-within')) select(active);
        syncAutoplay();
    });
    observer.observe(gallery);
}

/* ==========================================
   ODISHA 3D INTERACTIVE DISTRICT MAP
========================================== */
/**
 * Powers hover/click/keyboard selection and click-outside reset on the 30-district Odisha SVG map,
 * updating the same three FPO statistics for both statewide and district views.
 */
function initOdishaDistrictMap() {
    const svg = document.getElementById('odishaDistrictSvg');
    const panel = document.getElementById('odishaMapPanel');
    const districts = Array.isArray(window.ODISHA_DISTRICTS) ? window.ODISHA_DISTRICTS : [];
    if (!svg || !panel || !districts.length) return;

    const nameEl = panel.querySelector('#districtInfoName');
    const coverageLabel = panel.querySelector('#districtCoverageLabel');
    const values = panel.querySelectorAll('[data-stat]');

    // Loaded from the shared single-source-of-truth dataset (also used by Krushi-Shati).
    let statewide = null;
    let districtStats = null;

    const districtById = new Map(districts.map(d => [d.id, d]));
    const paths = svg.querySelectorAll('.odisha-district-path[data-district-id]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let selectedId = null;
    let hoveredId = null;

    function renderCard() {
        const lang = document.documentElement.lang === 'en' ? 'en' : 'or';
        const district = districtById.get(selectedId || hoveredId);
        const unavailable = lang === 'en' ? 'Data Unavailable' : 'ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ';

        nameEl.textContent = district
            ? (lang === 'en' ? district.nameEn : district.nameOr)
            : nameEl.dataset[lang];
        coverageLabel.textContent = district
            ? (lang === 'en' ? 'District Covered' : 'ଅନ୍ତର୍ଭୁକ୍ତ ଜିଲ୍ଲା')
            : coverageLabel.dataset[lang];

        // Keep initial HTML statewide values visible until the shared JSON loads or if loading fails.
        if (!district && !statewide) {
            values.forEach(el => {
                el.classList.remove('is-unavailable');
                const fallback = el.dataset[lang];
                if (fallback && el.textContent !== fallback) el.textContent = fallback;
            });
            return;
        }

        const stats = district
            ? { ...(districtStats?.[district.id] || {}), districts: 1 }
            : statewide;

        values.forEach(el => {
            const number = stats[el.dataset.stat];
            const available = Number.isInteger(number) && number >= 0;
            const text = available ? formatIndianNumber(number, lang) : unavailable;
            el.classList.toggle('is-unavailable', !available);
            if (el.textContent === text) return;
            el.textContent = text;
            if (!reducedMotion.matches && el.animate) {
                el.getAnimations().forEach(animation => animation.cancel());
                el.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 160 });
            }
        });
    }

    fetch('assets/data/odisha-fpo-statistics.json')
        .then(res => (res.ok ? res.json() : null))
        .then(payload => {
            if (!payload?.statewide || !payload?.districts) return;
            statewide = payload.statewide;
            districtStats = payload.districts;
            renderCard();
        })
        .catch(() => { /* Keep rendered HTML statewide values and show unavailable for districts if needed. */ });

    function syncPathClasses() {
        paths.forEach(path => {
            const id = path.getAttribute('data-district-id');
            path.classList.toggle('is-selected', id === selectedId);
        });
    }

    function resetSelection() {
        selectedId = null;
        hoveredId = null;
        syncPathClasses();
        renderCard();
    }

    window.updateOdishaMapLang = renderCard;

    paths.forEach(path => {
        const id = path.getAttribute('data-district-id');

        path.addEventListener('mouseenter', () => {
            if (selectedId) return;
            hoveredId = id;
            renderCard();
        });

        path.addEventListener('mouseleave', () => {
            if (hoveredId !== id) return;
            hoveredId = null;
            renderCard();
        });

        function toggleSelect() {
            hoveredId = null;
            selectedId = selectedId === id ? null : id;
            syncPathClasses();
            renderCard();
        }

        path.addEventListener('click', toggleSelect);
        path.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleSelect();
            }
        });
    });

    document.addEventListener('click', (e) => {
        if (selectedId && !e.target.closest('.odisha-district-path, .lang-btn')) {
            resetSelection();
        }
    });

    renderCard();
}

/* ==========================================
   FARMER TESTIMONIALS CAROUSEL
========================================== */
/**
 * Renders the 5 demo farmer testimonials with fade transition, dots, keyboard, and touch swipe.
 * Called: DOMContentLoaded | Triggers: click, keydown (ArrowLeft/ArrowRight), touchstart/touchend
 * Targets: #testimonialCarousel, #testimonialCard, #testimonialQuote, #testimonialCategory, #testimonialDots
 */
function initTestimonials() {
    const carousel = document.getElementById('testimonialCarousel');
    const card = document.getElementById('testimonialCard');
    const quoteEl = document.getElementById('testimonialQuote');
    const categoryEl = document.getElementById('testimonialCategory');
    const dotsWrap = document.getElementById('testimonialDots');
    const prevBtn = document.getElementById('testimonialPrev');
    const nextBtn = document.getElementById('testimonialNext');
    const items = Array.isArray(window.FARMER_TESTIMONIALS) ? window.FARMER_TESTIMONIALS : [];

    if (!carousel || !card || !quoteEl || !categoryEl || !dotsWrap || !items.length) return;

    let currentIndex = 0;
    let touchStartX = 0;
    let timerId = null;
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function getActiveLang() {
        return document.documentElement.lang === 'en' ? 'en' : 'or';
    }

    function render(index, animate, direction) {
        const prevIndex = currentIndex;
        currentIndex = (index + items.length) % items.length;
        const item = items[currentIndex];
        const lang = getActiveLang();

        const applyText = () => {
            quoteEl.textContent = lang === 'en' ? item.quoteEn : item.quoteOr;
            categoryEl.textContent = lang === 'en' ? item.categoryEn : item.categoryOr;
            dotsWrap.querySelectorAll('.testimonial-dot').forEach((dot, i) => {
                const active = i === currentIndex;
                dot.classList.toggle('active', active);
                dot.setAttribute('aria-selected', String(active));
            });
        };

        if (!animate || prefersReduced) {
            applyText();
            return;
        }

        const dir = direction || (index >= prevIndex ? 'next' : 'prev');
        const exitClass = dir === 'prev' ? 'is-exit-right' : 'is-exit-left';
        const enterClass = dir === 'prev' ? 'is-enter-left' : 'is-enter-right';

        card.classList.add(exitClass);
        setTimeout(() => {
            applyText();
            card.classList.remove(exitClass);
            card.classList.add(enterClass);
            void card.offsetWidth;
            card.classList.remove(enterClass);
        }, 220);
    }

    function stopAutoSlide() {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    function startAutoSlide() {
        if (prefersReduced) return;
        stopAutoSlide();
        timerId = setInterval(() => {
            render(currentIndex + 1, true, 'next');
        }, 10000);
    }

    dotsWrap.innerHTML = items.map((_, i) =>
        `<button type="button" class="testimonial-dot${i === 0 ? ' active' : ''}" role="tab" aria-selected="${i === 0}" aria-label="Testimonial ${i + 1}"></button>`
    ).join('');

    dotsWrap.querySelectorAll('.testimonial-dot').forEach((dot, i) => {
        dot.addEventListener('click', () => { render(i, true); startAutoSlide(); });
    });

    if (prevBtn) prevBtn.addEventListener('click', () => { render(currentIndex - 1, true, 'prev'); startAutoSlide(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { render(currentIndex + 1, true, 'next'); startAutoSlide(); });

    carousel.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { render(currentIndex - 1, true, 'prev'); startAutoSlide(); }
        if (e.key === 'ArrowRight') { render(currentIndex + 1, true, 'next'); startAutoSlide(); }
    });

    carousel.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    carousel.addEventListener('touchend', (e) => {
        const diff = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diff) > 40) {
            render(diff > 0 ? currentIndex - 1 : currentIndex + 1, true);
            startAutoSlide();
        }
    }, { passive: true });

    carousel.addEventListener('mouseenter', stopAutoSlide);
    carousel.addEventListener('mouseleave', startAutoSlide);
    carousel.addEventListener('focusin', stopAutoSlide);
    carousel.addEventListener('focusout', (e) => {
        if (!carousel.contains(e.relatedTarget)) startAutoSlide();
    });

    window.updateTestimonialsLang = function () {
        render(currentIndex, false);
    };

    render(0, false);
    startAutoSlide();
}

/* ==========================================
   DESKTOP HERO PARALLAX (GPU-ONLY)
========================================== */
/**
 * Applies subtle GPU-only vertical parallax to .hero-slider on desktop (>= 992px).
 * Called: DOMContentLoaded | Triggers: passive scroll via requestAnimationFrame
 */
(function initHeroParallax() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || window.innerWidth < 992) return;
    const slider = document.getElementById('heroSlider');
    if (!slider) return;
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking || window.innerWidth < 992) return;
        ticking = true;
        requestAnimationFrame(() => {
            const offset = Math.min(window.scrollY * 0.14, 90);
            slider.style.transform = `translate3d(0, ${offset}px, 0)`;
            ticking = false;
        });
    }, { passive: true });
})();

// Translate first, then decorate descriptive text without parsing markup.
function initBrandText() {
    const excluded = [
        'nav, [role="navigation"], .site-header, .top-bar, .mobile-drawer, footer, .site-footer',
        '.brand-lockup, .brand-name, .cs-brand, .page-buffer-overlay, .animation-screen',
        'script, style, template, noscript, svg, canvas, video, code, pre, kbd, samp',
        'textarea, select, [contenteditable], .ks-msg--user, .mk-brand'
    ].join(', ');
    // Keep Odia grammatical suffixes outside the emphasized name.
    const brandName = /(Mo Krushi(?![\p{L}\p{N}_])|ମୋ କୃଷି)(?![@/]|\.[a-z0-9])/iu;
    const matches = new RegExp(brandName.source, 'giu');
    function emphasize(node) {
        const parent = node.parentElement;
        if (!parent || !brandName.test(node.data) || parent.closest(excluded)) return;
        const chunks = node.data.split(matches);
        // Keep translated labels as a single item so flex gaps stay unchanged.
        const fragment = parent.matches('.flight-label, .soil-label, .about-kicker, .section-kicker, .btn, .ks-chip')
            ? document.createElement('span') : document.createDocumentFragment();
        chunks.forEach((text, i) => {
            if (i % 2 === 0 || /[\p{L}\p{N}_@/\\]$/u.test(chunks[i - 1])) fragment.append(text);
            else {
                const brand = document.createElement('strong');
                brand.className = 'mk-brand';
                brand.textContent = text;
                fragment.append(brand);
            }
        });
        if (fragment.querySelector('.mk-brand')) node.replaceWith(fragment);
    }
    function scan(root) {
        if (root.nodeType === Node.TEXT_NODE) return emphasize(root);
        if (root.nodeType !== Node.ELEMENT_NODE || root.closest(excluded)) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(emphasize);
    }
    scan(document.body);
    new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'characterData') emphasize(record.target);
            else record.addedNodes.forEach(scan);
        }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
