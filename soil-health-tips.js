(() => {
    'use strict';

    const byId = id => document.getElementById(id);
    const form = byId('sh-form');
    const soilSelect = byId('sh-soil-type');
    const phInput = byId('sh-ph-input');
    const organicSelect = byId('sh-organic');
    const irrigationSelect = byId('sh-irrigation');
    const phError = byId('sh-ph-error');
    const formError = byId('sh-form-error');
    const initialStateCard = byId('sh-initial-state');
    const resultsView = byId('sh-results');
    const bookBtn = byId('sh-book-btn');

    const modal = byId('sh-modal');
    const modalDialog = modal.querySelector('.sh-modal-dialog');
    const modalCloseBtn = byId('sh-modal-close');
    const modalFormView = byId('sh-modal-form-view');
    const modalPreviewView = byId('sh-modal-preview-view');
    const modalDoneBtn = byId('sh-modal-done');
    const bookingForm = byId('sh-booking-form');

    const nameInput = byId('sh-book-name');
    const districtSelect = byId('sh-book-district');
    const locCombo = byId('sh-combo');
    const locSearchInput = byId('sh-book-location-search');
    const locList = byId('sh-book-location-list');
    const locOtherWrap = byId('sh-book-other-wrap');
    const locOtherInput = byId('sh-book-other');
    const mobileInput = byId('sh-book-mobile');

    const districts = window.ODISHA_DISTRICTS || [];
    const local = () => document.documentElement.lang === 'or';
    const tr = (en, or) => (local() ? or : en);
    const districtName = d => tr(d.id === 'kendujhar' ? 'Keonjhar' : d.nameEn, d.nameOr);

    const soilPhotoMap = {
        alluvial: 'assets/images/soil-alluvial.jpg',
        red: 'assets/images/soil-red.jpg',
        laterite: 'assets/images/soil-laterite.jpg',
        black: 'assets/images/soil-black.jpg',
        mixed: 'assets/images/soil-mixed.jpg',
        coastal_saline: 'assets/images/soil-coastal-saline.jpg',
        not_sure: 'assets/images/soil-health-tips.jpg'
    };

    const photoCredits = [
        { soil: 'Alluvial Soil', author: 'Amy Wells CA', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Alluvial_Parent_Material.jpg' },
        { soil: 'Red Soil', author: 'Thamizhpparithi Maari', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Red_soil_of_Tirunelveli_District.jpg' },
        { soil: 'Laterite Soil', author: 'Pinakpani', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Khoai_at_Shantiniketan_in_Birbhum_district_24.jpg' },
        { soil: 'Black Soil', author: 'HarãHayder', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Fendilhamento_em_Vertissolo_(Lima,_2014).png' },
        { soil: 'Mixed Soil', author: 'AJordan1971', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:B1e1fb1e76c7f8206d20bdd2a0d2f20e(1).jpg' },
        { soil: 'Coastal Saline Soil', author: 'Alfredobi (Public Domain)', license: 'Public Domain', url: 'https://commons.wikimedia.org/wiki/File:Afloramientos_de_sal.jpg' }
    ];

    const soilOptions = [
        { id: 'alluvial', en: 'Alluvial Soil', or: 'ପଟୁ ମାଟି' },
        { id: 'red', en: 'Red Soil', or: 'ଲାଲ୍ ମାଟି' },
        { id: 'laterite', en: 'Laterite Soil', or: 'ମାଙ୍କଡ଼ା ପଥୁରିଆ ମାଟି' },
        { id: 'black', en: 'Black Soil', or: 'କଳା ମାଟି' },
        { id: 'mixed', en: 'Mixed Soil', or: 'ମିଶ୍ରିତ ମାଟି' },
        { id: 'coastal_saline', en: 'Coastal Saline Soil', or: 'ଉପକୂଳ ଲୁଣି ମାଟି' },
        { id: 'not_sure', en: 'Not Sure', or: 'ଜଣା ନାହିଁ' }
    ];

    const organicOptions = [
        { id: 'low', en: 'Low', or: 'କମ୍' },
        { id: 'medium', en: 'Medium', or: 'ମଧ୍ୟମ' },
        { id: 'high', en: 'High', or: 'ଅଧିକ' },
        { id: 'not_sure', en: 'Not Sure', or: 'ଜଣା ନାହିଁ' }
    ];

    const irrigationOptions = [
        { id: 'rainfed', en: 'Rainfed', or: 'ବର୍ଷାନିର୍ଭର' },
        { id: 'canal', en: 'Canal', or: 'କେନାଲ' },
        { id: 'pump', en: 'Water Pump', or: 'ପାଣି ପମ୍ପ' },
        { id: 'drip', en: 'Drip Irrigation', or: 'ବୁନ୍ଦା ଜଳସେଚନ' },
        { id: 'sprinkler', en: 'Sprinkler', or: 'ସ୍ପ୍ରିଙ୍କଲର' },
        { id: 'other', en: 'Other Resource', or: 'ଅନ୍ୟ ଉତ୍ସ' }
    ];

    const cardIcons = {
        crops: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>',
        fertilizer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4"></path><path d="M6 8h12l-1.5 13h-9Z"></path><path d="M9 13h6"></path></svg>',
        tips: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 8v4l2.5 2.5"></path></svg>',
        yield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>'
    };

    let guidanceData = null;
    let guidancePromise = null;
    let locationsData = null;
    let locationsPromise = null;
    let lastAnalyzedInput = null;
    let selectedLocation = null; // { mode: 'verified'|'other', labelEn, labelOr, sourceIdentifier, officialCode, type }
    let lastFocusedBeforeModal = null;
    let savedBodyOverflow = '';

    async function fetchJson(path) {
        const res = await fetch(path, { signal: window.AbortSignal?.timeout?.(12000) });
        if (!res.ok) throw new Error(path);
        return res.json();
    }

    async function ensureGuidance() {
        if (guidanceData) return guidanceData;
        guidancePromise ??= fetchJson('assets/data/soil-health-guidance.json').finally(() => {
            guidancePromise = null;
        });
        guidanceData = await guidancePromise;
        return guidanceData;
    }

    async function ensureLocations() {
        if (locationsData) return locationsData;
        locationsPromise ??= fetchJson('assets/data/odisha-district-locations.json').finally(() => {
            locationsPromise = null;
        });
        locationsData = await locationsPromise;
        return locationsData;
    }

    /* ---------- Soil pH Validation & Classification ---------- */
    function parseOptionalPh() {
        const raw = phInput.value.trim();
        if (raw === '') return { ok: true, value: null };
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0 || num > 14) {
            return {
                ok: false,
                message: tr(
                    'Enter A Valid Soil pH Between 0 And 14, Or Leave Blank.',
                    '୦ ରୁ ୧୪ ମଧ୍ୟରେ ସଠିକ୍ ମାଟି pH ଲେଖନ୍ତୁ କିମ୍ବା ଖାଲି ଛାଡ଼ନ୍ତୁ ।'
                )
            };
        }
        return { ok: true, value: Math.round(num * 10) / 10 };
    }

    function validatePhInput() {
        const check = parseOptionalPh();
        phInput.setAttribute('aria-invalid', String(!check.ok));
        phError.textContent = check.ok ? '' : check.message;
        return check;
    }

    function classifyPh(ph, data) {
        if (ph === null) return null;
        return data.phBands.find(band => ph >= band.min && ph <= band.max) || data.phBands[2];
    }

    /* ---------- Verified Soil Analysis & Recommendation Logic ---------- */
    function evaluateCrops(soilType, ph, data) {
        const soilInfo = data.soilTypes[soilType];
        if (!soilInfo || soilType === 'not_sure') {
            return {
                crops: [],
                messageEn: 'Soil Type Unknown — Soil Testing Is Recommended Before Selecting Suitable Crops.',
                messageOr: 'ମାଟି ପ୍ରକାର ଅଜଣା, ଉପଯୁକ୍ତ ଫସଲ ବାଛିବା ପୂର୍ବରୁ ମାଟି ପରୀକ୍ଷା କରାଇବାକୁ ପରାମର୍ଶ ଦିଆଯାଉଛି ।'
            };
        }
        const bySoil = soilInfo.supportedCrops || [];
        if (ph === null) {
            return {
                crops: bySoil.map(id => ({ id, ...data.crops[id] })),
                messageEn: 'Showing General Soil-Type Matches. Confirm With A Soil pH Test.',
                messageOr: 'ସାଧାରଣ ମାଟି ପ୍ରକାର ଆଧାରିତ ଫସଲ । pH ପରୀକ୍ଷା ଦ୍ୱାରା ନିଶ୍ଚିତ କରନ୍ତୁ ।'
            };
        }
        const matched = bySoil.filter(id => {
            const c = data.crops[id];
            return c && ph >= c.phMin && ph <= c.phMax;
        });
        if (!matched.length) {
            return {
                crops: [],
                messageEn: 'Entered pH Lies Outside Standard Crop Ranges. Consult A Soil Laboratory Before Planting.',
                messageOr: 'ଦିଆଯାଇଥିବା pH ସାଧାରଣ ଫସଲ ସୀମା ବାହାରେ ଅଛି । ଚାଷ ପୂର୍ବରୁ ପରୀକ୍ଷାଗାର ପରାମର୍ଶ ନିଅନ୍ତୁ ।'
            };
        }
        return {
            crops: matched.map(id => ({ id, ...data.crops[id] })),
            messageEn: '',
            messageOr: ''
        };
    }

    function selectTips(inputs, data) {
        const chosen = [];
        const add = id => {
            if (data.tips[id] && !chosen.includes(id)) chosen.push(id);
        };

        if (
            inputs.ph === null ||
            inputs.soilType === 'not_sure' ||
            inputs.organic === 'not_sure' ||
            inputs.ph < 6.0 ||
            inputs.ph > 7.5
        ) {
            add('soil_testing');
        }
        if (
            inputs.organic === 'low' ||
            inputs.organic === 'not_sure' ||
            inputs.soilType === 'red' ||
            inputs.soilType === 'laterite'
        ) {
            add('organic_compost');
        }
        if (
            inputs.soilType === 'black' ||
            inputs.soilType === 'coastal_saline' ||
            inputs.irrigation === 'canal'
        ) {
            add('drainage_improvement');
        }
        if (
            inputs.irrigation === 'rainfed' ||
            inputs.soilType === 'red' ||
            inputs.soilType === 'laterite' ||
            inputs.soilType === 'mixed'
        ) {
            add('moisture_management');
        }
        if (
            inputs.soilType === 'alluvial' ||
            inputs.soilType === 'coastal_saline' ||
            inputs.organic === 'low'
        ) {
            add('green_manuring');
        }
        add('crop_rotation');
        add('soil_testing');
        add('organic_compost');

        return chosen.slice(0, 3).map(id => ({ id, ...data.tips[id] }));
    }

    function buildFertilizerGuidance(inputs) {
        if (inputs.ph !== null && inputs.ph < 5.5) {
            return {
                en: 'Strongly Acidic Soils Often Limit Phosphorus Uptake. Test Under The Soil Health Card Scheme Before Applying Lime Or Fertilizers, And Combine With Compost.',
                or: 'ଅତ୍ୟଧିକ ଅମ୍ଳୀୟ ମାଟିରେ ଫସଫରସ୍ ଗ୍ରହଣ କମିଯାଏ । ଚୂନ ବା ସାର ପ୍ରୟୋଗ ପୂର୍ବରୁ ମୃତ୍ତିକା ସ୍ୱାସ୍ଥ୍ୟ କାର୍ଡ ପରୀକ୍ଷା କରାନ୍ତୁ ଏବଂ ଜୈବିକ ଖତ ମିଶାନ୍ତୁ ।'
            };
        }
        if (inputs.ph !== null && inputs.ph > 7.5) {
            return {
                en: 'Alkaline Soils Can Reduce Micronutrient Availability. Obtain Soil Health Card Recommendations And Pair Balanced Fertilizers With Farmyard Manure.',
                or: 'କ୍ଷାରୀୟ ମାଟିରେ ସୂକ୍ଷ୍ମ ପୋଷକ ତତ୍ତ୍ୱ କମିପାରେ । ମୃତ୍ତିକା ସ୍ୱାସ୍ଥ୍ୟ କାର୍ଡ ପରାମର୍ଶ ଅନୁଯାୟୀ ସନ୍ତୁଳିତ ସାର ସହ ଗୋବର ଖତ ବ୍ୟବହାର କରନ୍ତୁ ।'
            };
        }
        if (inputs.organic === 'low' || inputs.organic === 'not_sure') {
            return {
                en: 'Integrate Well-Decomposed Farmyard Manure Or Vermicompost With Soil-Test-Based Fertilizer Schedules Rather Than Fixed Blanket Doses.',
                or: 'ଆନୁମାନିକ ସାର ବଦଳରେ ମାଟି ପରୀକ୍ଷା ଆଧାରିତ ସାର ସହିତ ପଚା ଗୋବର ଖତ ବା ଜିଆଖତ ମିଶାଇ ପ୍ରୟୋଗ କରନ୍ତୁ ।'
            };
        }
        return {
            en: 'Apply Integrated Nutrient Management Using Soil Health Card Test Results; Avoid Exact NPK Doses Without Crop-Specific Laboratory Reports.',
            or: 'ମୃତ୍ତିକା ସ୍ୱାସ୍ଥ୍ୟ କାର୍ଡ ରିପୋର୍ଟ ଅନୁଯାୟୀ ସମନ୍ୱିତ ପୋଷକ ତତ୍ତ୍ୱ ପ୍ରୟୋଗ କରନ୍ତୁ; ପରୀକ୍ଷାଗାର ତଥ୍ୟ ବିନା ନିର୍ଦ୍ଦିଷ୍ଟ NPK ମାତ୍ରା ବ୍ୟବହାର କରନ୍ତୁ ନାହିଁ ।'
        };
    }

    function buildYieldAdvice(inputs) {
        if (inputs.soilType === 'coastal_saline') {
            return {
                en: 'Use Salt-Tolerant Kharif Varieties, Maintain Surface Drainage To Flush Salts, And Schedule Irrigation Carefully With Soil Moisture.',
                or: 'ଲୁଣ-ସହନଶୀଳ ଖରିଫ କିସମ ବାଛନ୍ତୁ, ଲୁଣ ନିଷ୍କାସନ ପାଇଁ ନାଳ ବ୍ୟବସ୍ଥା ରଖନ୍ତୁ ଏବଂ ମାଟିର ଆର୍ଦ୍ରତା ଦେଖି ଜଳସେଚନ କରନ୍ତୁ ।'
            };
        }
        if (inputs.irrigation === 'rainfed') {
            return {
                en: 'Choose Seasonal Drought-Adapted Varieties, Retain Field Bunds And Organic Mulch To Conserve Monsoon Moisture Through Critical Growth Stages.',
                or: 'ଋତୁ ଅନୁଯାୟୀ ମରୁଡ଼ି-ସହନଶୀଳ କିସମ ଚାଷ କରନ୍ତୁ ଏବଂ ହିଡ଼ ବନ୍ଧ ଓ ଆଚ୍ଛାଦନ (ମଲ୍ଚିଂ) ଦ୍ୱାରା ବର୍ଷା ଜଳ ସଂରକ୍ଷଣ କରନ୍ତୁ ।'
            };
        }
        if (inputs.soilType === 'black') {
            return {
                en: 'Maintain Field Drainage During Heavy Rainfall And Avoid Tilling Waterlogged Clay Soil To Protect Root Aeration And Crop Stand.',
                or: 'ପ୍ରବଳ ବର୍ଷା ସମୟରେ ଜଳ ନିଷ୍କାସନ ସୁନିଶ୍ଚିତ କରନ୍ତୁ ଏବଂ ଅତ୍ୟଧିକ ଓଦା ଚିକିଟା ମାଟିରେ ହଳ ନ କରି ଚେରରେ ବାୟୁ ଚଳାଚଳ ରକ୍ଷା କରନ୍ତୁ ।'
            };
        }
        return {
            en: 'Align Sowing Timing With Seasonal Recommendations, Rotate Cereals With Pulses, And Schedule Irrigation Efficiently At Sensitive Crop Stages.',
            or: 'ଋତୁକାଳୀନ ସମୟ ଅନୁସାରେ ବୁଣାବୁଣି କରନ୍ତୁ, ଧାନ-ଡାଲି ଫସଲ ପର୍ଯ୍ୟାୟ କରନ୍ତୁ ଏବଂ ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ପର୍ଯ୍ୟାୟରେ ସଠିକ୍ ଜଳସେଚନ ଦିଅନ୍ତୁ ।'
        };
    }

    function wireSoilPhotoFallback(imgEl, soilName) {
        imgEl.addEventListener('error', () => {
            if (!imgEl.dataset.fallbackTried) {
                imgEl.dataset.fallbackTried = '1';
                imgEl.src = soilPhotoMap.not_sure;
                return;
            }
            const container = imgEl.parentElement;
            if (!container) return;
            const fallback = document.createElement('div');
            fallback.className = 'sh-photo-fallback';
            fallback.innerHTML = `<strong>${soilName}</strong><small>${tr('Reference Soil View', 'ମାଟି ସନ୍ଦର୍ଭ ଚିତ୍ର')}</small>`;
            container.replaceChildren(fallback);
        });
    }

    function renderResults(animate = true, moveFocus = true, data) {
        const soilType = soilSelect.value;
        const organic = organicSelect.value;
        const irrigation = irrigationSelect.value;
        const phCheck = validatePhInput();

        const soilMeta = soilOptions.find(o => o.id === soilType);
        const orgMeta = organicOptions.find(o => o.id === organic);
        const irrMeta = irrigationOptions.find(o => o.id === irrigation);
        const soilGuidance = data.soilTypes[soilType];
        const phBand = classifyPh(phCheck.value, data);
        const phFormatted = phCheck.value === null
            ? null
            : phCheck.value.toLocaleString(local() ? 'or-IN-u-nu-orya' : 'en-IN', { maximumFractionDigits: 1 });

        const inputs = { soilType, ph: phCheck.value, organic, irrigation };
        const cropResult = evaluateCrops(soilType, phCheck.value, data);
        const tips = selectTips(inputs, data);
        const fertilizer = buildFertilizerGuidance(inputs);
        const yieldAdvice = buildYieldAdvice(inputs);

        initialStateCard.hidden = true;
        resultsView.hidden = false;
        resultsView.classList.toggle('sh-fade-in', animate);

        const photoSrc = soilPhotoMap[soilType] || soilPhotoMap.not_sure;
        const soilDisplayName = tr(soilMeta.en, soilMeta.or);

        resultsView.innerHTML = `
            <article class="sh-main-card" aria-labelledby="sh-result-soil-title">
                <div class="sh-main-media">
                    <img id="sh-soil-photo" src="${photoSrc}" alt="${soilDisplayName}" loading="lazy" decoding="async" />
                </div>
                <div class="sh-main-body">
                    <p class="sh-main-kicker">${tr('Representative Soil Reference', 'ମାଟି ସନ୍ଦର୍ଭ ତଥ୍ୟ')}</p>
                    <h3 id="sh-result-soil-title" class="sh-main-title">${soilDisplayName}</h3>
                    <p class="sh-main-desc">${tr(soilGuidance.summaryEn, soilGuidance.summaryOr)}</p>
                    <p class="sh-main-ref-note">${tr('Representative Soil Reference Image (Not A Live Photograph Of Your Land)', 'ପ୍ରତିନିଧିତ୍ୱମୂଳକ ମାଟି ଚିତ୍ର (ଆପଣଙ୍କ ଜମିର ସିଧାସଳଖ ଫଟୋ ନୁହେଁ)')}</p>
                    <div class="sh-main-meta">
                        ${phBand ? `
                            <div class="sh-meta-item">
                                <span>${tr('Soil pH Condition', 'ମାଟିର pH ଅବସ୍ଥା')}</span>
                                <strong>${phFormatted} · ${tr(phBand.labelEn, phBand.labelOr)}</strong>
                            </div>
                        ` : ''}
                        <div class="sh-meta-item">
                            <span>${tr('Farmer-Reported Organic Matter', 'ଚାଷୀ ଜଣାଇଥିବା ଜୈବିକ ପଦାର୍ଥ')}</span>
                            <strong>${tr(orgMeta.en, orgMeta.or)}</strong>
                        </div>
                        <div class="sh-meta-item">
                            <span>${tr('Irrigation Type', 'ଜଳସେଚନ ପ୍ରକାର')}</span>
                            <strong>${tr(irrMeta.en, irrMeta.or)}</strong>
                        </div>
                    </div>
                </div>
            </article>

            <div class="sh-cards-grid">
                <article class="sh-info-card">
                    <h4 class="sh-card-heading">${cardIcons.crops}${tr('Suitable Crops', 'ଉପଯୁକ୍ତ ଫସଲ')}</h4>
                    ${cropResult.crops.length ? `
                        <div class="sh-crop-tags">
                            ${cropResult.crops.map(c => `<span class="sh-crop-tag">${tr(c.nameEn, c.nameOr)}</span>`).join('')}
                        </div>
                    ` : ''}
                    ${cropResult.messageEn ? `<p class="sh-info-text">${tr(cropResult.messageEn, cropResult.messageOr)}</p>` : ''}
                    <p class="sh-card-note">${tr('General Guidance Only · Suitability Also Depends On Nutrients, Drainage & Climate.', 'କେବଳ ସାଧାରଣ ପରାମର୍ଶ · ଉପଯୁକ୍ତତା ପୋଷକ ତତ୍ତ୍ୱ, ଜଳ ନିଷ୍କାସନ ଓ ପାଣିପାଗ ଉପରେ ନିର୍ଭର କରେ ।')}</p>
                </article>

                <article class="sh-info-card">
                    <h4 class="sh-card-heading">${cardIcons.fertilizer}${tr('Fertilizer Guidance', 'ସାର ପରିଚାଳନା ପରାମର୍ଶ')}</h4>
                    <p class="sh-info-text">${tr(fertilizer.en, fertilizer.or)}</p>
                </article>

                <article class="sh-info-card">
                    <h4 class="sh-card-heading">${cardIcons.tips}${tr('Improvement Tips', 'ମାଟି ଉନ୍ନତି ଟିପ୍ସ')}</h4>
                    <ul class="sh-info-list">
                        ${tips.map(t => `<li><strong>${tr(t.titleEn, t.titleOr)}:</strong> ${tr(t.bodyEn, t.bodyOr)}</li>`).join('')}
                    </ul>
                </article>

                <article class="sh-info-card">
                    <h4 class="sh-card-heading">${cardIcons.yield}${tr('Yield Advice', 'ଅମଳ ଉନ୍ନତି ପରାମର୍ଶ')}</h4>
                    <p class="sh-info-text">${tr(yieldAdvice.en, yieldAdvice.or)}</p>
                </article>
            </div>

            <details class="sh-sources-box">
                <summary><span class="sh-sources-badge" aria-hidden="true">i</span>${tr('Official Agricultural Sources & Image Credits', 'ସରକାରୀ କୃଷି ଉତ୍ସ ଓ ଚିତ୍ର ସୂଚନା')}</summary>
                <div class="sh-sources-content">
                    <p>${tr(
                        'Advisory Guidance Only — Does Not Measure Nitrogen, Phosphorus, Potassium, Moisture Percentage, Organic Carbon Percentage, Or Guaranteed Yield.',
                        'କେବଳ ପରାମର୍ଶ ସୂଚନା, ଏହା ନାଇଟ୍ରୋଜେନ୍, ଫସଫରସ୍, ପଟାସ୍, ଆର୍ଦ୍ରତା ଶତକଡ଼ା ବା ନିଶ୍ଚିତ ଅମଳ ମାପ କରେ ନାହିଁ ।'
                    )}</p>
                    <ul>
                        ${data.sources.map(src => `
                            <li><a href="${src.url}" target="_blank" rel="noopener noreferrer">${tr(src.nameEn, src.nameOr)}</a></li>
                        `).join('')}
                    </ul>
                    <ul>
                        ${photoCredits.map(c => `
                            <li>${c.soil}: <a href="${c.url}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a> (${c.author}, ${c.license})</li>
                        `).join('')}
                    </ul>
                </div>
            </details>
        `;

        const imgEl = byId('sh-soil-photo');
        if (imgEl) wireSoilPhotoFallback(imgEl, soilDisplayName);

        if (moveFocus) {
            resultsView.focus({ preventScroll: false });
        }
    }

    async function handleAnalyzeSubmit(e) {
        e.preventDefault();
        const phCheck = validatePhInput();

        soilSelect.setAttribute('aria-invalid', String(!soilSelect.value));
        organicSelect.setAttribute('aria-invalid', String(!organicSelect.value));
        irrigationSelect.setAttribute('aria-invalid', String(!irrigationSelect.value));

        if (!soilSelect.value || !organicSelect.value || !irrigationSelect.value || !phCheck.ok) {
            formError.textContent = tr(
                'Please Select Soil Type, Organic Matter Level, And Irrigation Type (Soil pH Is Optional Between 0 And 14).',
                'ଦୟାକରି ମାଟି ପ୍ରକାର, ଜୈବିକ ପଦାର୍ଥ ସ୍ତର ଓ ଜଳସେଚନ ପ୍ରକାର ବାଛନ୍ତୁ (pH ୦–୧୪ ଇଚ୍ଛାଧୀନ) ।'
            );
            return;
        }
        formError.textContent = '';

        try {
            const data = await ensureGuidance();
            lastAnalyzedInput = {
                soilType: soilSelect.value,
                ph: phCheck.value,
                organic: organicSelect.value,
                irrigation: irrigationSelect.value
            };
            renderResults(true, true, data);
        } catch {
            formError.textContent = tr(
                'Could Not Load Soil Guidance Data. Please Try Again.',
                'ମାଟି ପରାମର୍ଶ ତଥ୍ୟ ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ । ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ ।'
            );
        }
    }

    /* ---------- Dependent Searchable Village / Town Dropdown ---------- */
    function formatLocationLabel(loc) {
        if (local() && loc.nameOr) {
            return `${loc.nameOr} (${loc.nameEn})`;
        }
        return loc.nameEn;
    }

    function openLocationList(filterText = '') {
        if (locSearchInput.disabled || !districtSelect.value) return;
        const pool = locationsData?.districts?.[districtSelect.value] || [];
        const q = filterText.trim().toLowerCase();

        const filtered = pool.filter(loc => {
            if (!q) return true;
            const hay = `${loc.nameEn} ${loc.nameOr || ''} ${loc.sourceIdentifier || ''} ${loc.officialCode || ''}`.toLowerCase();
            return hay.includes(q);
        });

        const itemsHtml = filtered.map((loc, idx) => {
            const typeText = loc.type === 'Town' ? tr('Town', 'ସହର') : tr('Village', 'ଗ୍ରାମ');
            const isSel = selectedLocation && selectedLocation.mode === 'verified' && selectedLocation.nameEn === loc.nameEn;
            return `
                <li>
                    <button type="button" class="sh-combo-option" role="option" data-loc-idx="${idx}" aria-selected="${isSel}">
                        <span>${formatLocationLabel(loc)}</span>
                        <span class="sh-combo-type">${typeText}</span>
                    </button>
                </li>
            `;
        }).join('');

        const otherSel = selectedLocation && selectedLocation.mode === 'other';
        const otherHtml = `
            <li>
                <button type="button" class="sh-combo-option" role="option" data-loc-other="true" aria-selected="${otherSel}">
                    <span>${tr('Other Village / Town (Enter Manually)', 'ଅନ୍ୟ ଗ୍ରାମ / ସହର (ନିଜେ ଲେଖନ୍ତୁ)')}</span>
                    <span class="sh-combo-type">${tr('Manual', 'ମାନୁଆଲ୍')}</span>
                </button>
            </li>
        `;

        const emptyMsg = !filtered.length && q
            ? `<li class="sh-combo-empty">${tr('No Listed Record Matched — Select Other Below.', 'ତାଲିକାରେ ମିଳିଲା ନାହିଁ — ତଳେ ଅନ୍ୟ ବାଛନ୍ତୁ ।')}</li>`
            : '';

        locList.innerHTML = itemsHtml + emptyMsg + otherHtml;
        locList.hidden = false;
        locSearchInput.setAttribute('aria-expanded', 'true');
        locList._currentPool = filtered;
    }

    function closeLocationList() {
        locList.hidden = true;
        locSearchInput.setAttribute('aria-expanded', 'false');
    }

    function resetLocationField(enableSearch = false) {
        selectedLocation = null;
        locSearchInput.value = '';
        locSearchInput.disabled = !enableSearch;
        locSearchInput.setAttribute('aria-invalid', 'false');
        locOtherWrap.hidden = true;
        locOtherInput.value = '';
        locOtherInput.disabled = true;
        locOtherInput.setAttribute('aria-invalid', 'false');
        closeLocationList();
        byId('sh-err-location').textContent = '';
    }

    async function handleDistrictChange() {
        districtSelect.setAttribute('aria-invalid', 'false');
        byId('sh-err-district').textContent = '';
        const did = districtSelect.value;

        if (!did) {
            resetLocationField(false);
            return;
        }

        resetLocationField(true);
        locSearchInput.placeholder = tr('Loading Locations…', 'ସ୍ଥାନ ଲୋଡ୍ ହେଉଛି…');
        try {
            await ensureLocations();
            locSearchInput.placeholder = tr('Select Village / Town', 'ଗ୍ରାମ / ସହର ବାଛନ୍ତୁ');
        } catch {
            locSearchInput.placeholder = tr('Select Village / Town', 'ଗ୍ରାମ / ସହର ବାଛନ୍ତୁ');
        }
    }

    /* ---------- Modal Explicit State Management ---------- */
    function setModalView(mode) {
        const isPreview = mode === 'preview';
        modalFormView.hidden = isPreview;
        modalFormView.setAttribute('aria-hidden', String(isPreview));
        modalPreviewView.hidden = !isPreview;
        modalPreviewView.setAttribute('aria-hidden', String(!isPreview));
    }

    function clearBookingErrors() {
        ['name', 'district', 'location', 'mobile'].forEach(key => {
            byId('sh-err-' + key).textContent = '';
        });
        bookingForm.querySelectorAll('[aria-invalid]').forEach(el => el.setAttribute('aria-invalid', 'false'));
    }

    function clearTemporaryBookingData() {
        bookingForm.reset();
        resetLocationField(false);
        clearBookingErrors();
    }

    function openBookingModal() {
        lastFocusedBeforeModal = document.activeElement;
        setModalView('form');
        clearBookingErrors();
        modal.hidden = false;
        modal.classList.add('is-open');
        savedBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        ensureLocations().catch(() => {});
        nameInput.focus();
    }

    function closeBookingModal(clearData = false) {
        modal.classList.remove('is-open');
        modal.hidden = true;
        document.body.style.overflow = savedBodyOverflow;
        closeLocationList();
        if (clearData) {
            clearTemporaryBookingData();
        }
        setModalView('form');
        if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
            lastFocusedBeforeModal.focus();
        }
    }

    function getFocusableInModal() {
        const activeContainer = modalFormView.hidden ? modalPreviewView : modalFormView;
        return [
            modalCloseBtn,
            ...activeContainer.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled])')
        ].filter(el => el && !el.hidden && el.offsetParent !== null);
    }

    function validateBookingForm() {
        clearBookingErrors();
        let valid = true;

        if (nameInput.value.trim().length < 2) {
            nameInput.setAttribute('aria-invalid', 'true');
            byId('sh-err-name').textContent = tr('Enter Your Full Name.', 'ଆପଣଙ୍କ ସମ୍ପୂର୍ଣ୍ଣ ନାମ ଲେଖନ୍ତୁ ।');
            valid = false;
        }

        if (!districtSelect.value) {
            districtSelect.setAttribute('aria-invalid', 'true');
            byId('sh-err-district').textContent = tr('Select Your District.', 'ଆପଣଙ୍କ ଜିଲ୍ଲା ବାଛନ୍ତୁ ।');
            valid = false;
        }

        if (!selectedLocation) {
            locSearchInput.setAttribute('aria-invalid', 'true');
            byId('sh-err-location').textContent = tr('Select Your Village Or Town.', 'ଆପଣଙ୍କ ଗ୍ରାମ ବା ସହର ବାଛନ୍ତୁ ।');
            valid = false;
        } else if (selectedLocation.mode === 'other' && locOtherInput.value.trim().length < 2) {
            locOtherInput.setAttribute('aria-invalid', 'true');
            byId('sh-err-location').textContent = tr('Enter Your Village Or Town Name.', 'ଆପଣଙ୍କ ଗ୍ରାମ ବା ସହରର ନାମ ଲେଖନ୍ତୁ ।');
            valid = false;
        }

        const digits = mobileInput.value.replace(/\D/g, '');
        if (!/^[6-9]\d{9}$/.test(digits)) {
            mobileInput.setAttribute('aria-invalid', 'true');
            byId('sh-err-mobile').textContent = tr(
                'Enter A Valid 10-Digit Indian Mobile Number.',
                'ଏକ ସଠିକ୍ ୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ଭାରତୀୟ ମୋବାଇଲ୍ ନମ୍ବର ଦିଅନ୍ତୁ ।'
            );
            valid = false;
        }

        return { valid, digits };
    }

    // Structured payload builder prepared cleanly for future backend integration (no network transmission or storage).
    function buildBookingPayload(digits) {
        return {
            fullName: nameInput.value.trim(),
            districtId: districtSelect.value,
            location: selectedLocation.mode === 'other'
                ? { type: 'Custom', name: locOtherInput.value.trim() }
                : {
                    type: selectedLocation.type,
                    name: selectedLocation.nameEn,
                    sourceIdentifier: selectedLocation.sourceIdentifier,
                    officialCode: selectedLocation.officialCode
                },
            contactNumber: '+91' + digits
        };
    }

    /* ---------- Bilingual Dropdown Sync ---------- */
    function populateSelect(node, placeholder, items) {
        const prev = node.value;
        node.replaceChildren(
            new Option(placeholder, ''),
            ...items.map(item => new Option(tr(item.en, item.or), item.id))
        );
        node.value = prev;
    }

    function populateBookingDistricts() {
        const prev = districtSelect.value;
        districtSelect.replaceChildren(
            new Option(tr('Select District', 'ଜିଲ୍ଲା ବାଛନ୍ତୁ'), ''),
            ...districts.map(d => new Option(districtName(d), d.id))
        );
        districtSelect.value = prev;
    }

    function syncTranslations() {
        populateSelect(soilSelect, tr('Select Soil Type', 'ମାଟି ପ୍ରକାର ବାଛନ୍ତୁ'), soilOptions);
        populateSelect(organicSelect, tr('Select Organic Matter Level', 'ଜୈବିକ ପଦାର୍ଥ ସ୍ତର ବାଛନ୍ତୁ'), organicOptions);
        populateSelect(irrigationSelect, tr('Select Irrigation Type', 'ଜଳସେଚନ ପ୍ରକାର ବାଛନ୍ତୁ'), irrigationOptions);

        phInput.placeholder = tr('e.g. 6.5 (Optional)', 'ଯଥା ୬.୫ (ଇଚ୍ଛାଧୀନ)');
        locSearchInput.placeholder = tr('Select Village / Town', 'ଗ୍ରାମ / ସହର ବାଛନ୍ତୁ');
        locOtherInput.placeholder = tr('Enter Village Or Town Name', 'ଗ୍ରାମ ବା ସହରର ନାମ ଲେଖନ୍ତୁ');
        mobileInput.placeholder = tr('10-Digit Mobile Number', '୧୦-ଅଙ୍କ ମୋବାଇଲ୍ ନମ୍ବର');
        modalCloseBtn.setAttribute('aria-label', tr('Close Booking Modal', 'ବୁକିଂ ବନ୍ଦ କରନ୍ତୁ'));

        populateBookingDistricts();

        if (selectedLocation && selectedLocation.mode === 'verified') {
            locSearchInput.value = formatLocationLabel(selectedLocation);
        } else if (selectedLocation && selectedLocation.mode === 'other') {
            locSearchInput.value = tr('Other Village / Town (Enter Manually)', 'ଅନ୍ୟ ଗ୍ରାମ / ସହର (ନିଜେ ଲେଖନ୍ତୁ)');
        }

        if (phError.textContent) validatePhInput();
        if (formError.textContent) {
            formError.textContent = tr(
                'Please Select Soil Type, Organic Matter Level, And Irrigation Type (Soil pH Is Optional Between 0 And 14).',
                'ଦୟାକରି ମାଟି ପ୍ରକାର, ଜୈବିକ ପଦାର୍ଥ ସ୍ତର ଓ ଜଳସେଚନ ପ୍ରକାର ବାଛନ୍ତୁ (pH ୦–୧୪ ଇଚ୍ଛାଧୀନ) ।'
            );
        }
        if (lastAnalyzedInput && !resultsView.hidden && guidanceData) {
            renderResults(false, false, guidanceData);
        }
    }

    /* ---------- Event Listeners ---------- */
    phInput.addEventListener('input', () => {
        validatePhInput();
        formError.textContent = '';
    });

    [soilSelect, organicSelect, irrigationSelect].forEach(sel => {
        sel.addEventListener('change', () => {
            sel.setAttribute('aria-invalid', 'false');
            formError.textContent = '';
        });
    });

    form.addEventListener('submit', handleAnalyzeSubmit);
    bookBtn.addEventListener('click', openBookingModal);

    districtSelect.addEventListener('change', handleDistrictChange);

    locSearchInput.addEventListener('focus', () => openLocationList(''));
    locSearchInput.addEventListener('click', () => openLocationList(''));
    locSearchInput.addEventListener('input', () => {
        selectedLocation = null;
        locOtherWrap.hidden = true;
        locOtherInput.disabled = true;
        locSearchInput.setAttribute('aria-invalid', 'false');
        byId('sh-err-location').textContent = '';
        openLocationList(locSearchInput.value);
    });

    locList.addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (!btn) return;
        if (btn.dataset.locOther === 'true') {
            selectedLocation = { mode: 'other' };
            locSearchInput.value = tr('Other Village / Town (Enter Manually)', 'ଅନ୍ୟ ଗ୍ରାମ / ସହର (ନିଜେ ଲେଖନ୍ତୁ)');
            locOtherWrap.hidden = false;
            locOtherInput.disabled = false;
            closeLocationList();
            byId('sh-err-location').textContent = '';
            locOtherInput.focus();
            return;
        }
        const idx = Number(btn.dataset.locIdx);
        const loc = locList._currentPool?.[idx];
        if (!loc) return;
        selectedLocation = { mode: 'verified', ...loc };
        locSearchInput.value = formatLocationLabel(loc);
        locOtherWrap.hidden = true;
        locOtherInput.value = '';
        locOtherInput.disabled = true;
        locSearchInput.setAttribute('aria-invalid', 'false');
        byId('sh-err-location').textContent = '';
        closeLocationList();
    });

    document.addEventListener('click', e => {
        if (!locCombo.contains(e.target)) {
            closeLocationList();
        }
    });

    mobileInput.addEventListener('input', () => {
        const cleaned = mobileInput.value.replace(/\D/g, '').slice(0, 10);
        if (mobileInput.value !== cleaned) mobileInput.value = cleaned;
        mobileInput.setAttribute('aria-invalid', 'false');
        byId('sh-err-mobile').textContent = '';
    });

    nameInput.addEventListener('input', () => {
        nameInput.setAttribute('aria-invalid', 'false');
        byId('sh-err-name').textContent = '';
    });

    locOtherInput.addEventListener('input', () => {
        locOtherInput.setAttribute('aria-invalid', 'false');
        byId('sh-err-location').textContent = '';
    });

    modalCloseBtn.addEventListener('click', () => closeBookingModal(false));
    modalDoneBtn.addEventListener('click', () => closeBookingModal(true));
    modal.addEventListener('click', e => {
        if (e.target.dataset.closeModal === 'true') {
            closeBookingModal(!modalPreviewView.hidden);
        }
    });

    document.addEventListener('keydown', e => {
        if (modal.hidden) return;
        if (e.key === 'Escape') {
            if (!locList.hidden) {
                e.preventDefault();
                closeLocationList();
                return;
            }
            e.preventDefault();
            closeBookingModal(!modalPreviewView.hidden);
            return;
        }
        if (e.key === 'Tab') {
            const focusables = getFocusableInModal();
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    bookingForm.addEventListener('submit', e => {
        e.preventDefault();
        const check = validateBookingForm();
        if (!check.valid) return;
        buildBookingPayload(check.digits);
        setModalView('preview');
        modalDoneBtn.focus();
    });

    new MutationObserver(syncTranslations).observe(document.documentElement, { attributeFilter: ['lang'] });
    syncTranslations();

    function openTestLink() {
        if (location.hash === '#soil-test' && modal.hidden) openBookingModal();
    }
    window.addEventListener('hashchange', openTestLink);
    openTestLink();
})();
