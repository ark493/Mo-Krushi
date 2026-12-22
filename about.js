/* Mo Krushi About Us — page enhancements.
   Kept separate from home.js so the shared script stays untouched.

   Progressive enhancement rules:
   - reveal styles only apply when <html> has .about-js (added below);
   - no JS, no .about-js class, content stays fully visible;
   - motion is disabled for prefers-reduced-motion. */

(function () {
    'use strict';

    var docEl = document.documentElement;
    var prefersReduced = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;



    function onReady(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    function initMissionVision() {
        document.querySelectorAll('.about-page .about-mv-card').forEach(function (card) {
            var hovering = false;
            var focused = false;
            var tapped = false;

            function update(event) {
                var fill = hovering || focused || tapped;
                if (fill === card.classList.contains('is-filled')) return;

                var origin = '50% 50%';
                if (event) {
                    var rect = card.getBoundingClientRect();
                    var x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
                    var y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
                    if (event.pointerType !== 'touch') {
                        // Project the crossing onto the nearest edge, keeping its other coordinate.
                        var edge = Math.min(x, rect.width - x, y, rect.height - y);
                        if (edge === x) x = 0;
                        else if (edge === rect.width - x) x = rect.width;
                        else if (edge === y) y = 0;
                        else y = rect.height;
                    }
                    origin = (100 * x / rect.width) + '% ' + (100 * y / rect.height) + '%';
                }

                // At rest, reposition the circle while it is invisible or fully covering
                // the card. Mid-transition, let CSS interpolate from the current circle.
                var moving = card.getAnimations && card.getAnimations({ subtree: true }).some(function (a) {
                    return a.transitionProperty === 'clip-path';
                });
                if (!moving) card.classList.add('is-setting-origin');
                card.style.setProperty('--mv-origin', origin);
                if (!moving) {
                    getComputedStyle(card, '::before').clipPath;
                    card.classList.remove('is-setting-origin');
                }
                card.classList.toggle('is-filled', fill);
            }

            card.addEventListener('pointerenter', function (event) {
                if (event.pointerType === 'touch') return;
                hovering = true;
                update(event);
            });
            card.addEventListener('pointerleave', function (event) {
                if (event.pointerType === 'touch') return;
                hovering = false;
                update(event);
            });
            card.addEventListener('pointerup', function (event) {
                if (event.pointerType !== 'touch' || !event.isPrimary) return;
                tapped = !tapped;
                update(event);
            });
            document.addEventListener('pointerdown', function (event) {
                if (tapped && !card.contains(event.target)) {
                    tapped = false;
                    update();
                }
            });
            card.addEventListener('focus', function () {
                focused = card.matches(':focus-visible');
                update();
            });
            card.addEventListener('blur', function () {
                focused = tapped = false;
                update();
            });
            card.addEventListener('keydown', function (event) {
                if (event.key !== 'Escape') return;
                focused = tapped = false;
                update();
            });
        });
    }

    /* Stagger cards inside each `data-reveal-group` container.
       The delay is stored in --d, which .about-reveal uses as a
       transition-delay. Pure CSS fallback: all items still visible. */
    function applyStagger() {
        var groups = document.querySelectorAll('.about-page [data-reveal-group]');
        Array.prototype.forEach.call(groups, function (group) {
            Array.prototype.forEach.call(group.children, function (child, index) {
                child.style.setProperty('--d', (index * 90) + 'ms');
            });
        });
    }

    /* Scroll reveal via IntersectionObserver.
       Falls back to showing everything when the API is missing. */
    function initReveal() {
        var items = document.querySelectorAll('.about-page .about-reveal');
        if (!items.length) return;

        function showAll() {
            Array.prototype.forEach.call(items, function (el) {
                el.classList.add('is-visible');
            });
        }

        if (prefersReduced || !('IntersectionObserver' in window)) {
            showAll();
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -48px 0px'
        });

        Array.prototype.forEach.call(items, function (el) {
            observer.observe(el);
        });
        docEl.classList.add('about-js');
    }

    /* Very subtle parallax on decorative SVG flourishes only.
       Images and text never move, so nothing can clip or jitter. */
    function initParallax() {
        if (prefersReduced) return;

        var layers = document.querySelectorAll('.about-page [data-parallax]');
        if (!layers.length) return;

        var ticking = false;
        var viewportH = window.innerHeight;

        function update() {
            var scrollY = window.pageYOffset || docEl.scrollTop || 0;
            Array.prototype.forEach.call(layers, function (el) {
                var speed = parseFloat(el.getAttribute('data-parallax')) || 0.06;
                var rect = el.getBoundingClientRect();
                if (rect.bottom < -160 || rect.top > viewportH + 160) return;
                var centre = rect.top + rect.height / 2;
                var offset = ((centre - viewportH / 2) * speed) * -1;
                el.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0)';
            });
            ticking = false;
        }

        function requestUpdate() {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(update);
        }

        update();
        window.addEventListener('scroll', requestUpdate, { passive: true });
        window.addEventListener('resize', function () {
            viewportH = window.innerHeight;
            requestUpdate();
        });
    }

    
    /* HERO SCROLL INTERACTION: desktop-only (>= 992px) subtle parallax & fade */
    function initAboutHeroScroll() {
        if (prefersReduced) return;
        var hero = document.querySelector('.about-page .about-hero');
        var bg = hero ? hero.querySelector('.about-hero-bg') : null;
        var inner = hero ? hero.querySelector('.about-hero-inner') : null;
        if (!hero || !bg) return;

        var ticking = false;
        function update() {
            ticking = false;
            if (window.innerWidth < 992) {
                bg.style.transform = '';
                if (inner) inner.style.opacity = '';
                return;
            }
            var scrollY = Math.max(0, window.pageYOffset || docEl.scrollTop || 0);
            var h = hero.offsetHeight || 520;
            var progress = Math.min(scrollY / h, 1);
            var offset = Math.min(scrollY * 0.16, 88);
            bg.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0)';
            if (inner) {
                inner.style.opacity = String(Math.max(0.35, 1 - progress * 0.65));
            }
        }

        window.addEventListener('scroll', function () {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(update);
        }, { passive: true });
    }

    /* In-content brand emphasis.
       The shared language switcher rewrites [data-or][data-en] textContent,
       which removes any inner markup. Wrap the brand name inside the page body
       after every swap; the header/footer wordmark sits outside .about-main
       and is deliberately untouched. */
    function markBrandMentions() {
        var root = document.querySelector('.about-page .about-main');
        if (!root || !document.createTreeWalker) return;

        var lang = document.documentElement.lang === 'en' ? 'en' : 'or';
        var needle = lang === 'en' ? 'Mo Krushi' : 'ମୋ କୃଷି';

        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                var parent = node.parentElement;
                if (!parent || !node.nodeValue || node.nodeValue.indexOf(needle) === -1) {
                    return NodeFilter.FILTER_REJECT;
                }
                if (parent.closest('.about-brand-mention')) {
                    return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_ACCEPT;
            }
        });

        var targets = [];
        while (walker.nextNode()) {
            targets.push(walker.currentNode);
        }

        targets.forEach(function (node) {
            var text = node.nodeValue;
            var fragment = document.createDocumentFragment();
            var from = 0;
            var at = text.indexOf(needle);

            while (at !== -1) {
                if (at > from) {
                    fragment.appendChild(document.createTextNode(text.slice(from, at)));
                }
                var mark = document.createElement('span');
                mark.className = 'about-brand-mention';
                mark.textContent = needle;
                fragment.appendChild(mark);
                from = at + needle.length;
                at = text.indexOf(needle, from);
            }

            if (from < text.length) {
                fragment.appendChild(document.createTextNode(text.slice(from)));
            }
            node.parentNode.replaceChild(fragment, node);
        });
    }

    function initJourneyBackground() {
        var layer = document.querySelector('.about-cta .about-journey-bg');
        if (!layer) return;

        var section = layer.parentElement;
        // Only request an optional portrait when a file is configured on the layer.
        var portraitPath = layer.dataset.mobileSrc;
        var mobile = window.matchMedia('(max-width: 767px)');
        var motion = window.matchMedia('(min-width: 768px) and (max-width: 992px) and (prefers-reduced-motion: no-preference)');
        var visible = !('IntersectionObserver' in window);
        var frame = 0;

        // Leave the landscape in place unless the optional portrait loads.
        function loadPortrait() {
            if (!mobile.matches) return;
            mobile.removeEventListener('change', loadPortrait);
            var portrait = new Image();
            portrait.onload = function () {
                layer.style.setProperty('--journey-mobile-image', 'url("' + portrait.src + '")');
            };
            portrait.src = portraitPath;
        }

        function updatePosition() {
            frame = 0;
            var rect = section.getBoundingClientRect();
            var progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
            layer.style.setProperty('--journey-progress', Math.max(-1, Math.min(1, 2 * progress - 1)));
        }

        function scheduleUpdate() {
            if (!frame) frame = window.requestAnimationFrame(updatePosition);
        }

        function syncMotion() {
            if (visible && motion.matches) {
                window.addEventListener('scroll', scheduleUpdate, { passive: true });
                window.addEventListener('resize', scheduleUpdate);
                scheduleUpdate();
            } else {
                window.removeEventListener('scroll', scheduleUpdate);
                window.removeEventListener('resize', scheduleUpdate);
                window.cancelAnimationFrame(frame);
                frame = 0;
            }
        }

        if (portraitPath) {
            mobile.addEventListener('change', loadPortrait);
            loadPortrait();
        }
        motion.addEventListener('change', syncMotion);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                visible = entries[entries.length - 1].isIntersecting;
                syncMotion();
            }, { rootMargin: '80px' }).observe(section);
        } else {
            syncMotion();
        }
    }

    onReady(function () {
        applyStagger();
        initReveal();
        initMissionVision();
        initParallax();
        initAboutHeroScroll();
        markBrandMentions();
        initJourneyBackground();
    });

    /* Re-apply after the shared switcher swaps the copy. Capture phase plus a
       timeout keeps this independent of home.js internals. */
    document.addEventListener('click', function (event) {
        var target = event.target;
        if (!target || !target.closest) return;
        if (target.closest('.lang-btn[data-lang]')) {
            window.setTimeout(markBrandMentions, 0);
        }
    }, true);
})();
