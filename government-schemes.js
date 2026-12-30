(() => {
    'use strict';

    const byId = id => document.getElementById(id);
    const searchInput = byId('gs-search');
    const categorySelect = byId('gs-category');
    const grid = byId('gs-grid');
    const statusEl = byId('gs-status');
    const emptyState = byId('gs-empty');
    const clearBtn = byId('gs-clear-filters');

    const modal = byId('gs-modal');
    const modalDialog = modal.querySelector('.gs-modal-dialog');
    const modalCloseBtn = byId('gs-modal-close');
    const modalBody = byId('gs-modal-body');

    const local = () => document.documentElement.lang === 'or';
    const tr = (en, or) => (local() ? or : en);

    const categories = [
        { id: 'all', en: 'All Categories', or: 'ସମସ୍ତ ବର୍ଗ' },
        { id: 'financial', en: 'Financial Assistance', or: 'ଆର୍ଥିକ ସହାୟତା' },
        { id: 'insurance', en: 'Insurance', or: 'ଫସଲ ବୀମା' },
        { id: 'equipment', en: 'Equipment', or: 'କୃଷି ଯନ୍ତ୍ରପାତି' },
        { id: 'women', en: 'Women Farmers', or: 'ମହିଳା ଚାଷୀ' }
    ];

    const categoryArt = {
        financial: '<circle cx="32" cy="32" r="24" fill="#F4A900" opacity=".24"/><path d="M22 18H42M22 27H42M22 18H28C40 18 40 36 28 36H22L38 49" stroke="#1F3623" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
        insurance: '<path d="M32 10L50 18V33C50 44 41 51 32 55C23 51 14 44 14 33V18Z" fill="#EDF5E3" stroke="#1F3623" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 42V25M32 34Q23 32 22 23Q30 24 32 34ZM32 30Q41 28 42 20Q34 21 32 30Z" stroke="#367A34" stroke-width="2.5" fill="#5CA03E"/>',
        equipment: '<circle cx="24" cy="42" r="10" fill="#B85D19" opacity=".22" stroke="#1F3623" stroke-width="3.5"/><circle cx="24" cy="42" r="3.5" fill="#1F3623"/><circle cx="46" cy="45" r="7" stroke="#1F3623" stroke-width="3.5"/><path d="M16 32L20 20H34L38 30H50V40H33" stroke="#B85D19" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
        women: '<circle cx="32" cy="21" r="8" fill="#F4A900" opacity=".32" stroke="#1F3623" stroke-width="3.5"/><path d="M18 48C18 37 24 33 32 33C40 33 46 37 46 48" stroke="#1F3623" stroke-width="3.5" stroke-linecap="round"/><path d="M46 29V18M46 24Q53 22 54 16Q48 17 46 24Z" stroke="#367A34" stroke-width="2.5" fill="#5CA03E"/>'
    };

    const svg = body => `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">${body}</svg>`;

    let schemes = [];
    let activeSchemeId = null;
    let lastFocusedBeforeModal = null;
    let savedBodyOverflow = '';

    async function loadSchemes() {
        const res = await fetch('assets/data/government-schemes.json', {
            signal: window.AbortSignal?.timeout?.(12000)
        });
        if (!res.ok) throw new Error('Unable To Load Government Schemes');
        const data = await res.json();
        return data.schemes || [];
    }

    function populateCategories() {
        const prev = categorySelect.value || 'all';
        categorySelect.replaceChildren(
            ...categories.map(c => new Option(tr(c.en, c.or), c.id))
        );
        categorySelect.value = categories.some(c => c.id === prev) ? prev : 'all';
    }

    function filterSchemes() {
        const q = searchInput.value.trim().toLowerCase();
        const cat = categorySelect.value || 'all';
        return schemes.filter(s => {
            const catMatch = cat === 'all' || s.category === cat;
            if (!catMatch) return false;
            if (!q) return true;
            const hay = `${s.nameEn} ${s.nameOr} ${s.categoryEn} ${s.categoryOr} ${s.searchTerms || ''}`.toLowerCase();
            return hay.includes(q);
        });
    }

    function renderGrid(animate = false) {
        if (!schemes.length) return;
        const matched = filterSchemes();

        if (!matched.length) {
            grid.hidden = true;
            grid.replaceChildren();
            emptyState.hidden = false;
            statusEl.textContent = tr('0 Schemes Matched', '୦ଟି ଯୋଜନା ମିଳିଲା ।');
            return;
        }

        emptyState.hidden = true;
        grid.hidden = false;
        grid.classList.toggle('gs-grid--five', matched.length === 5);
        grid.classList.toggle('gs-animate', animate);

        const countText = matched.length === schemes.length
            ? tr(`Showing All ${matched.length} Verified Schemes`, `ସମସ୍ତ ${matched.length}ଟି ଯାଞ୍ଚକୃତ ଯୋଜନା ଦେଖାଯାଉଛି ।`)
            : tr(`Showing ${matched.length} Of ${schemes.length} Schemes`, `${schemes.length}ଟି ମଧ୍ୟରୁ ${matched.length}ଟି ଯୋଜନା ଦେଖାଯାଉଛି ।`);
        statusEl.textContent = countText;

        grid.innerHTML = matched.map(s => `
            <article class="gs-card" aria-labelledby="gs-card-${s.id}">
                <div class="gs-card-top">
                    <div class="gs-card-icon">${svg(categoryArt[s.category] || categoryArt.financial)}</div>
                    <span class="gs-badge">${tr(s.categoryEn, s.categoryOr)}</span>
                </div>
                <h3 id="gs-card-${s.id}">${tr(s.nameEn, s.nameOr)}</h3>
                <p class="gs-card-desc">${tr(s.descriptionEn, s.descriptionOr)}</p>
                <div class="gs-benefits-wrap">
                    <h4>${tr('Key Benefits', 'ମୁଖ୍ୟ ସୁବିଧା')}</h4>
                    <ul class="gs-benefits-list">
                        ${(local() ? s.benefitsOr : s.benefitsEn).map(b => `<li>${b}</li>`).join('')}
                    </ul>
                </div>
                <div class="gs-card-foot">
                    <span class="gs-verified">${tr('Verified', 'ଯାଞ୍ଚ ତାରିଖ')}: ${tr(s.verificationDateEn, s.verificationDateOr)}</span>
                    <button type="button" class="gs-btn gs-btn--primary gs-btn--full" data-scheme-id="${s.id}">
                        ${tr('View Details', 'ବିସ୍ତୃତ ଦେଖନ୍ତୁ')}
                    </button>
                </div>
            </article>
        `).join('');
    }

    function renderModalContent(scheme) {
        const benefits = local() ? scheme.benefitsOr : scheme.benefitsEn;
        const eligibility = local() ? scheme.eligibilityOr : scheme.eligibilityEn;
        const docs = local() ? scheme.documentsOr : scheme.documentsEn;
        const apply = local() ? scheme.howToApplyOr : scheme.howToApplyEn;

        modalBody.innerHTML = `
            <div class="gs-modal-head">
                <div class="gs-modal-badges">
                    <span class="gs-badge">${tr(scheme.categoryEn, scheme.categoryOr)}</span>
                    <span class="gs-status-pill">${tr(scheme.statusEn, scheme.statusOr)}</span>
                </div>
                <h3 id="gs-modal-title">${tr(scheme.nameEn, scheme.nameOr)}</h3>
                <p class="gs-modal-overview">${tr(scheme.descriptionEn, scheme.descriptionOr)}</p>
            </div>

            <section class="gs-modal-section">
                <h4>${tr('Key Benefits', 'ମୁଖ୍ୟ ସୁବିଧା')}</h4>
                <ul>${benefits.map(item => `<li>${item}</li>`).join('')}</ul>
            </section>

            <section class="gs-modal-section">
                <h4>${tr('Eligibility Criteria', 'ଯୋଗ୍ୟତା ମାନଦଣ୍ଡ')}</h4>
                <ul>${eligibility.map(item => `<li>${item}</li>`).join('')}</ul>
            </section>

            <section class="gs-modal-section">
                <h4>${tr('Required Documents', 'ଆବଶ୍ୟକ ଦସ୍ତାବିଜ')}</h4>
                <ul>${docs.map(item => `<li>${item}</li>`).join('')}</ul>
            </section>

            <section class="gs-modal-section">
                <h4>${tr('How To Apply', 'ଆବେଦନ ପ୍ରକ୍ରିୟା')}</h4>
                <ol>${apply.map(item => `<li>${item}</li>`).join('')}</ol>
            </section>

            <div class="gs-modal-meta">
                <span><strong>${tr('Official Information Source', 'ସରକାରୀ ତଥ୍ୟ ଉତ୍ସ')}:</strong>
                    <a href="${scheme.sourceUrl}" target="_blank" rel="noopener noreferrer">${tr(scheme.sourceNameEn, scheme.sourceNameOr)}</a>
                </span>
                <span><strong>${tr('Information Verification Date', 'ତଥ୍ୟ ଯାଞ୍ଚ ତାରିଖ')}:</strong> ${tr(scheme.verificationDateEn, scheme.verificationDateOr)}</span>
                <span><strong>${tr('Operational Status', 'ବର୍ତ୍ତମାନ ସ୍ଥିତି')}:</strong> ${tr(scheme.statusEn, scheme.statusOr)}</span>
            </div>

            <a class="gs-btn gs-btn--primary gs-btn--full" href="${scheme.officialWebsite}" target="_blank" rel="noopener noreferrer">
                ${tr('Visit Official Website ↗', 'ସରକାରୀ ୱେବସାଇଟ୍ ଦେଖନ୍ତୁ ↗')}
            </a>
        `;
    }

    function openModal(id) {
        const scheme = schemes.find(s => s.id === id);
        if (!scheme) return;
        activeSchemeId = id;
        lastFocusedBeforeModal = document.activeElement;
        renderModalContent(scheme);
        modal.hidden = false;
        savedBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        modalCloseBtn.focus();
    }

    function closeModal() {
        modal.hidden = true;
        activeSchemeId = null;
        document.body.style.overflow = savedBodyOverflow;
        if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
            lastFocusedBeforeModal.focus();
        }
    }

    function getFocusableInModal() {
        return [...modalDialog.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )].filter(el => el.offsetParent !== null);
    }

    function syncTranslations() {
        populateCategories();
        modalCloseBtn.setAttribute('aria-label', tr('Close Scheme Details', 'ଯୋଜନା ବିବରଣୀ ବନ୍ଦ କରନ୍ତୁ'));
        renderGrid(false);
        if (!modal.hidden && activeSchemeId) {
            const active = schemes.find(s => s.id === activeSchemeId);
            if (active) renderModalContent(active);
        }
    }

    searchInput.addEventListener('input', () => renderGrid(false));
    categorySelect.addEventListener('change', () => renderGrid(true));
    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        categorySelect.value = 'all';
        renderGrid(true);
        searchInput.focus();
    });

    grid.addEventListener('click', e => {
        const btn = e.target.closest('[data-scheme-id]');
        if (btn) openModal(btn.dataset.schemeId);
    });

    modalCloseBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', e => {
        if (e.target.dataset.closeModal === 'true') closeModal();
    });

    document.addEventListener('keydown', e => {
        if (modal.hidden) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closeModal();
            return;
        }
        if (e.key === 'Tab') {
            const items = getFocusableInModal();
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    new MutationObserver(syncTranslations).observe(document.documentElement, { attributeFilter: ['lang'] });

    populateCategories();
    modalCloseBtn.setAttribute('aria-label', tr('Close Scheme Details', 'ଯୋଜନା ବିବରଣୀ ବନ୍ଦ କରନ୍ତୁ'));
    loadSchemes()
        .then(list => {
            schemes = list;
            renderGrid(true);
        })
        .catch(() => {
            statusEl.textContent = tr(
                'Could Not Load Government Schemes Data. Please Refresh And Try Again.',
                'ସରକାରୀ ଯୋଜନା ତଥ୍ୟ ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ । ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ ।'
            );
        });
})();
