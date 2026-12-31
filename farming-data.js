(() => {
    'use strict';
    const root = document.querySelector('.fd');
    const el = id => document.getElementById('fd-' + id);
    const districts = window.ODISHA_DISTRICTS;
    const paths = [...el('map').querySelectorAll('[data-district-id]')];
    const cards = [...root.querySelectorAll('[data-season]')];
    let calendar, state, stats, districtHistory, rain, monthly;
    let odia, formatter;
    const month = Number(new Intl.DateTimeFormat('en', {month:'numeric', timeZone:'Asia/Kolkata'}).format(new Date()));
    const plan = {season: month >= 6 && month < 10 ? 'kharif' : month >= 3 && month < 6 ? 'zaid' : 'rabi', place:'koraput', plant:'paddy'};
    const defaults = {district:'', year:'', cycle:'kharif', crop:'all'};
    const filter = {...defaults};
    const tr = (en, or) => odia ? or : en;
    const na = () => '—';
    const num = n => n == null ? na() : formatter.format(n);
    const value = (n, unit) => n == null ? na() : num(n) + ' ' + unit;
    const crop = id => tr(...calendar.crops[id]);
    const district = id => {
        const d = districts.find(item => item.id === id);
        return tr(id === 'kendujhar' ? 'Keonjhar' : d.nameEn, d.nameOr);
    };
    const season = id => ({
        kharif:tr('Kharif','ଖରିଫ'), rabi:tr('Rabi','ରବି'), zaid:tr('Zaid','ଜାଏଦ'),
        summer:tr('Summer','ଗ୍ରୀଷ୍ମ'), all:tr('All Seasons','ସବୁ ଋତୁ')
    })[id];
    const months = () => tr('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec','ଜାନୁ ଫେବ୍ରୁ ମାର୍ଚ୍ଚ ଏପ୍ରିଲ ମେ ଜୁନ୍ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେ ଅକ୍ଟୋ ନଭେ ଡିସେ').split(' ');
    const method = key => ({
        direct:tr('Direct Sown','ସିଧା ବୁଣା'), trans:tr('Transplanted','ରୁଆ'),
        paira:tr('Paira','ପଇରା'), millets:tr('Millet Group','ମିଲେଟ୍ ଗୋଷ୍ଠୀ')
    })[key];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const glyphs = {
        kharif:'M5 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 1 1 2 7H5M7 17l-1 3m6-3-1 5m6-5-1 3',
        rabi:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3m0 16-3-3-3 3M4 11l3-2-1-4m12 14-1-4 3-2M4 13l3 2-1 4M18 5l-1 4 3 2',
        zaid:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
        water:'M12 2C10 6 5 10 5 15a7 7 0 1 0 14 0c0-5-5-9-7-13ZM9 15q0 3 3 3',
        land:'M2 10l10-6 10 6-10 6ZM2 15l10 6 10-6M7 7l10 6',
        sow:'M2 18q10-5 20 0M4 21h16M8 11Q5 4 16 3q2 9-8 8Zm-2 3 6-7',
        time:'M3 13a9 9 0 1 1 18 0 9 9 0 1 1-18 0M12 8v5l4 2M9 2h6',
        crop:'M12 22V9M12 16Q2 16 3 7q9 0 9 9ZM12 11Q12 2 21 2q0 9-9 9Z',
        basket:'M2 11h20l-3 10H5ZM6 11l4-8m8 8-4-8m-5 12 1 3m5-3-1 3',
        yield:'M3 20V4m0 16h18M7 15l5-6 3 3 6-8m-5 0h5v5',
        field:'M2 20h20M2 10q10-4 20 0M5 20l5-11m2 11V9m7 11L14 9M2 6q5-6 10 0',
        grain:'M5 21 19 7m-5 4Q10 8 13 4q3 3 1 7Zm-4 4Q5 12 8 8q3 3 2 7Zm7-7q-1-5 5-6 0 6-5 6Zm-4 5q3-3 8 0-4 4-8 0Zm-4 4q3-3 8 0-4 4-8 0Z',
    };
    function icon(key) {
        return `<svg class="fd-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[key] || glyphs.crop}"/></svg>`;
    }

    function lifecycle(id) {
        const grain = ['paddy','maize','ragi','millet','wheat'].includes(id);
        const pulse = ['pea','peas','green','black','horse','gram','cowpea','arhar','lentil'].includes(id);
        const leaf = '<path fill="#77a64a" d="M0 0Q-18 2-24-14Q-5-14 0 0"/><path fill="#377942" d="M0 0Q4-18 22-16Q18 0 0 0"/>';
        const seed = '<ellipse rx="7" ry="4" fill="#f5b647" stroke="#a96824" transform="rotate(-32)"/>';
        const plant = '<path d="M48 60V20" stroke="#376c34" stroke-width="3"/><g transform="translate(48 49)">'+leaf+'</g><g transform="translate(48 33) scale(.72)">'+leaf+'</g>';
        const fruit = grain ? '<path fill="#dc9422" d="M48 27Q30 22 35 11l10 7Q38 7 48 2q10 6 3 16l10-7q5 11-13 16"/>'
            : pulse ? '<path fill="#629633" d="M48 17q27-7 29 19-24 1-29-19"/><path stroke="#cbe275" stroke-width="6" stroke-dasharray="1 7" stroke-linecap="round" d="M56 21l15 10"/>'
            : '<circle fill="#d86929" cx="48" cy="17" r="10"/><path fill="#367342" d="M48 12 38 6l8 1 2-5 3 6 8-1Z"/>';
        const soil = '<path fill="#bd7841" d="M10 62q35-17 76 0l-9 8H19Z"/><path fill="#82512c" d="M10 62q35 7 76 0l-9 8H19Z"/>';
        const drawings = [
            '<g transform="translate(36 37)">'+seed+'</g><g transform="translate(57 49)">'+seed+'</g><g transform="translate(55 22)">'+seed+'</g>',
            '<path stroke="#367342" stroke-width="3" fill="none" d="M48 58q-7-10 0-19"/><g transform="translate(48 40) scale(.75)">'+leaf+'</g>',
            plant, plant+fruit,
            '<path d="M22 41q25-58 52 0" stroke="#935823" fill="none" stroke-width="4"/><g transform="translate(-12 18)">'+fruit+'</g><g transform="translate(9 16)">'+fruit+'</g><path fill="#e4a03d" stroke="#995125" stroke-width="2" d="M17 38h62L69 66H27Z"/><path stroke="#a86326" stroke-width="3" d="M21 46h54M25 55h46M38 38l3 28m17-28-3 28"/>'
        ];
        const names = tr(['Sowing','Germination','Growth','Maturity','Harvest'],['ବୁଣା','ଅଙ୍କୁରୋଦ୍ଗମ','ବୃଦ୍ଧି','ପରିପକ୍ୱତା','ଅମଳ']);
        return '<div class="fd-life">' + drawings.map((drawing,i) =>
            `<div><svg viewBox="0 0 96 76" aria-hidden="true"><circle cx="48" cy="38" r="34" fill="#edf2df"/>${i<4 ? soil : ''}${drawing}</svg>${names[i]}</div>`
        ).join('') + '</div><small class="fd-center">' + tr('Illustrative Crop Stages • See Verified Windows Below','ଫସଲର ସାଧାରଣ ଅବସ୍ଥା • ଯାଞ୍ଚ ହୋଇଥିବା ସମୟ ତଳେ ଦେଖନ୍ତୁ ।') + '</small>';
    }

    function options(key, values, selected, label) {
        el(key).replaceChildren(...values.map(v => new Option(label(v), v, false, v === selected)));
    }
    function metric(title, content, period = '', symbol) {
        const auto = {net:'field',gross:'land',intensity:'yield',area:'field',production:'basket',yield:'yield',annual:'kharif',monthly:'water',geo:'land',cult:'field',grain:'grain'};
        const key = Object.keys(auto).find(k => label(k) === title);
        return `<div class="fd-metric">${icon(symbol || auto[key])}<small>${title}</small><strong>${content}</strong><small>${period}</small></div>`;
    }
    const grid = html => '<div class="fd-grid">' + html + '</div>';
    const note = html => '<div class="fd-note">' + html + '</div>';
    const calendarNA = () => tr('Data Not Available','ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ');
    const unique = arr => [...new Set(arr)];
    const label = key => ({
        net:tr('Net Sown Area','ନିଟ୍ ବୁଣା ଅଞ୍ଚଳ'), gross:tr('Gross Cropped Area','ମୋଟ ଫସଲ ଅଞ୍ଚଳ'),
        intensity:tr('Cropping Intensity','ଫସଲ ସଘନତା'), geo:tr('Geographical Area','ଭୌଗୋଳିକ କ୍ଷେତ୍ରଫଳ'),
        cult:tr('Cultivated Area','ଚାଷ ହୋଇଥିବା ଜମି'), grain:tr('Foodgrain Production','ଖାଦ୍ୟଶସ୍ୟ ଉତ୍ପାଦନ'),
        area:tr('Cultivated Area','ଚାଷ ଅଞ୍ଚଳ'), yield:tr('Productivity','ଉତ୍ପାଦକତା'), production:tr('Production','ଉତ୍ପାଦନ'),
        annual:tr('Annual Rainfall','ବାର୍ଷିକ ବର୍ଷା'), monthly:tr('Latest Monthly Rainfall','ଶେଷ ଉପଲବ୍ଧ ମାସିକ ବର୍ଷା'),
    })[key];

    function dateText(s) {
        if (!odia) return s;
        const terms = {week:'ସପ୍ତାହ',fortnight:'ପକ୍ଷ',end:'ଶେଷ',last:'ଶେଷ',of:'',to:'ରୁ'};
        return s.replace(/\d+(?:st|nd|rd|th)|[a-z]+/gi, token => {
            if (/^\d/.test(token)) return ['','ପ୍ରଥମ','ଦ୍ୱିତୀୟ','ତୃତୀୟ','ଚତୁର୍ଥ'][parseInt(token)] || num(parseInt(token));
            const key = token.toLowerCase();
            const idx = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(key.slice(0,3));
            return idx < 0 ? terms[key] ?? token : 'ଜାନୁଆରୀ ଫେବ୍ରୁଆରୀ ମାର୍ଚ୍ଚ ଏପ୍ରିଲ ମେ ଜୁନ୍ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର'.split(' ')[idx];
        });
    }

    function cropWindows(row) {
        const sow = tr('Sowing Window','ବୁଣା ସମୟ'), harvest = tr('Harvesting Window','ଅମଳ ସମୟ');
        const cross = row[4][1] < row[3][0] ? tr(' ↗ Following Year',' ↗ ପରବର୍ତ୍ତୀ ବର୍ଷ') : '';
        return '<h4>' + crop(row[2]) + (row[5] ? ' · ' + method(row[5]) : '') + '</h4>' +
            grid(metric(sow,dateText(row[7]),district(row[0]),'sow') + metric(harvest,dateText(row[8]),cross || district(row[0]),'basket') +
                metric(tr('Crop Duration','ଫସଲ ଅବଧି'),row[10] ? value(row[10],tr('Days','ଦିନ')) : calendarNA(),tr('See Individual Varieties','କିସମ ଅନୁସାରେ ଦେଖନ୍ତୁ'),'time'));
    }

    function preferLocalCrop() {
        const rows = calendar.rows.filter(r => r[0] === plan.place && r[1] === plan.season);
        if (rows.length && !rows.some(r => r[2] === plan.plant)) plan.plant = rows[0][2];
    }

    function renderPlan() {
        cards.forEach(card => card.setAttribute('aria-pressed',card.dataset.season === plan.season));
        el('season').value = plan.season;
        el('place').value = plan.place;
        const rows = calendar.rows.filter(r => r[0] === plan.place && r[1] === plan.season);
        const keys = unique([...rows.map(r => r[2]), ...calendar.rows.filter(r => r[1] === plan.season).map(r => r[2])]);
        if (!keys.includes(plan.plant)) plan.plant = keys[0];
        options('plant',keys,plan.plant,k => crop(k) + (rows.some(r => r[2] === k) ? '' : tr(' • General',' • ସାଧାରଣ')));
        const selected = rows.filter(r => r[2] === plan.plant);
        const conflict = selected.length > 1 && selected.every(r => !r[5]);
        el('life').innerHTML = lifecycle(plan.plant);
        el('windows').innerHTML = conflict ? note(tr('Different Windows Listed Under Til And Sesamum. Confirm Locally Before Sowing.',
            'ରାଶି ପାଇଁ ଦୁଇଟି ଭିନ୍ନ ସମୟ ଦିଆଯାଇଛି । ବୁଣିବା ପୂର୍ବରୁ ସ୍ଥାନୀୟ ଭାବେ ଯାଞ୍ଚ କରନ୍ତୁ ।')) : selected.map(cropWindows).join('') || note(district(plan.place) + ' · ' + crop(plan.plant) + ' — ' + calendarNA());
    }

    function renderState() {
        el('state').innerHTML = '<h3>' + tr('Odisha At A Glance','ଏକ ନଜରରେ ଓଡ଼ିଶା') + '</h3>' +
            grid(state.indicators.map(([k,n,u,y]) => metric(label(k),stateValue(n,u),y)).join(''));
    }

    function stateValue(n, unit) {
        if (n == null) return na();
        return `<span class="fd-count"><span class="fd-total">${num(n)}</span><span aria-hidden="true" data-count="${n}"></span></span> ${unit}`;
    }

    function revealOnce() {
        if (motion.matches || !window.IntersectionObserver) return;
        const observer = new IntersectionObserver(entries => {
            for (const {target,isIntersecting} of entries) {
                if (!isIntersecting) continue;
                observer.unobserve(target);
                if (motion.matches) continue;
                target.classList.add('fd-seen');
                if (target !== el('state')) continue;
                const nodes = target.querySelectorAll('[data-count]');
                const start = performance.now();
                function tick(now) {
                    const t = Math.min(1,Math.max(0,(now-start)/700));
                    for (const node of nodes) {
                        if (!node.isConnected || motion.matches || t === 1) {
                            node.parentElement?.classList.remove('fd-counting');
                            continue;
                        }
                        node.textContent = num(Math.round(Number(node.dataset.count)*(1-(1-t)**3)));
                        node.parentElement.classList.add('fd-counting');
                    }
                    if (t < 1 && !motion.matches) requestAnimationFrame(tick);
                }
                requestAnimationFrame(tick);
            }
        });
        for (const key of ['state','plan']) observer.observe(el(key));
    }

    const amount = (n, unit) => n == null ? tr('Data Not Available','ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ') : value(n, unit);

    function renderCropSelection() {
        const result = el('crop-result');
        result.innerHTML = '';
        // Keep the crop catalogue selectable. Only the matching edition supplies crop figures.
        const catalogue = filter.district ? stats.districts[filter.district].crops :
            Object.values(stats.districts).flatMap(d => d.crops);
        const cycles = unique(catalogue.map(x => x[1]));
        if (!cycles.includes(filter.cycle)) filter.cycle = cycles[0];
        options('cycle',cycles,filter.cycle,season);
        const rows = catalogue.filter(x => x[1] === filter.cycle);
        if (!rows.some(row => row[0] === filter.crop)) filter.crop = 'all';
        options('crop',['all',...unique(rows.map(x => x[0]))],filter.crop,k => k === 'all' ? tr('All Crops','ସବୁ ଫସଲ') : crop(k));
        if (!filter.district || filter.crop === 'all') return;
        const current = filter.year === stats.year ? rows.find(row => row[0] === filter.crop) : null;
        if (!current) {
            const message = document.createElement('small');
            message.textContent = tr('Crop Breakdown Available For ', 'ଫସଲ ଅନୁସାରେ ତଥ୍ୟ କେବଳ ') +
                stats.year + tr(' Only', ' ପାଇଁ ଉପଲବ୍ଧ');
            result.append(message);
            return;
        }
        const period = season(filter.cycle) + ' ' + filter.year;
        result.innerHTML = '<h3>' + district(filter.district) + ' · ' + crop(filter.crop) + '</h3>' +
            grid(metric(label('area'),amount(current[2],'ha'),period) +
                metric(label('production'),amount(current[4],'t'),period) +
                metric(label('yield'),amount(current[3],'kg/ha'),period));
    }

    const acres = ha => {
        const converted = ha * 2.47105;
        return converted >= 100000
            ? '≈ ' + num(+(converted / 100000).toFixed(2)) + tr(' Lakh Acres',' ଲକ୍ଷ ଏକର')
            : '≈ ' + num(Math.round(converted)) + tr(' Acres',' ଏକର');
    };

    function axis(maximum) {
        const step = 10 ** Math.floor(Math.log10(Math.max(1, maximum / 4)));
        return Math.max(1, Math.ceil(maximum / step)) * step;
    }

    function ticks(limit) {
        return '<div class="fd-ticks" aria-hidden="true">' +
            [4,3,2,1,0].map(n => '<span>' + num(limit*n/4) + '</span>').join('') + '</div>';
    }

    function rainfallGraph(id, year, total, december) {
        const series = rain.year === year ? rain.districts[id]?.months : monthly.years[year]?.districts[id];
        const observations = Array.from({length:12}, (_,i) => series?.[i] ?? (i === 11 ? december : null));
        const peak = Math.max(0, ...observations.filter(Number.isFinite));
        const peakX = (observations.indexOf(peak) + .5) * 100 / 12;
        const limit = axis(peak);
        let last = observations.length - 1;
        while (last >= 0 && !Number.isFinite(observations[last])) last--;
        const names = months();
        const latest = last < 0 ? null : observations[last];
        const monthLabel = last < 0 ? '' : names[last] + ' ' + year;
        const annual = label('annual');
        const bars = observations.map((n,i) => {
            const caption = names[i] + ' ' + year + ' · ' + amount(n,'mm');
            const mark = n == null ? '' : `<i style="--height:${n*100/limit}%;--tone:hsl(212 83% ${67-24*n/limit}%)"></i>`;
            return `<button type="button" class="fd-column" data-hint="${caption}" aria-label="${caption}">
                ${mark}<span>${names[i]}</span></button>`;
        }).join('');
        const scale = Math.max(2000, Math.ceil(total/500)*500);
        const level = n => 169 - n*144/scale;
        const marks = Array.from({length:9}, (_,i) => {
            const y = level(i*scale/8);
            return `<path d="M50 ${y}h${i%2?7:13}" stroke="#385f72"/>` +
                (i%2 ? '' : `<text x="43" y="${y+4}" text-anchor="end">${num(i*scale/8)}</text>`);
        }).join('');
        return `<article class="fd-graph fd-rainfall">
            <div class="fd-rain-bars">
                <h4>${annual} · ${year}</h4>
                <strong class="fd-big">${value(total,'mm')}</strong>
                <small>${tr('Monthly Rainfall','ମାସିକ ବର୍ଷା')} (mm)</small>
                <div class="fd-plot-area">
                    ${ticks(limit)}
                    <div class="fd-bars">
                        ${peak > 0 ? '<svg class="fd-cloud" style="left:clamp(24px,'+peakX+'%,100% - 24px)" viewBox="0 0 60 48" aria-hidden="true"><path d="M13 29a10 10 0 1 1 4-19 15 15 0 0 1 28 3 8 8 0 1 1 2 16Z" fill="#a7d4f9" stroke="#3b82f6" stroke-width="1.5"/><path class="fd-drops" d="M18 32l-3 6m13-4-3 6m13-8-3 6m12-5-3 6" stroke="#3b82f6" stroke-width="3" stroke-linecap="round"/></svg>' : ''}
                        ${bars}
                    </div>
                </div>
            </div>
            <div class="fd-cylinder">
                <svg viewBox="0 0 142 194" aria-hidden="true">
                    <defs>
                        <linearGradient id="fd-glass"><stop stop-color="#a0cbed" stop-opacity=".55"/>
                        <stop offset=".4" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#77b7ed" stop-opacity=".55"/></linearGradient>
                    </defs>
                    <text x="43" y="12" text-anchor="end">mm</text>
                    <rect x="49" y="17" width="60" height="158" rx="7" fill="#eef8ff" stroke="#86b2d0"/>
                    <g class="fd-liquid">
                        <rect x="51" y="${level(total)}" width="56" height="${169-level(total)}" fill="#60a5fa"/>
                        <ellipse cx="79" cy="${level(total)}" rx="28" ry="4" fill="#3b82f6"/>
                    </g>
                    <rect x="49" y="17" width="60" height="158" rx="7" fill="url(#fd-glass)"/>
                    <ellipse cx="79" cy="17" rx="31" ry="5" fill="#f7fcff" stroke="#86b2d0"/>
                    <path d="M68 30V161" stroke="white" opacity=".7" stroke-width="5" stroke-linecap="round"/>
                    <rect x="40" y="175" width="78" height="6" rx="3" fill="#aacfe3"/>
                    ${marks}
                    <path d="M91 ${level(total)}H116L128 45H142" stroke="#2465bc" fill="none"/>
                    ${last < 0 ? '' : '<path d="M91 '+level(latest)+'H116L128 148H142" stroke="#1f3623" fill="none"/>'}
                </svg>
                <div><div><small>${annual}</small><b>${value(total,'mm')}</b><small>${year}</small></div>
                <div><small>${label('monthly')}</small><b>${amount(latest,'mm')}</b><small>${monthLabel}</small></div></div>
            </div>
        </article>`;
    }

    function irrigationGraph(net, irrigated) {
        const percent = 100 * irrigated / net;
        const rounded = num(Math.round(percent));
        return `<article class="fd-graph fd-irrigation">
            <h4>${icon('water')}${tr('Irrigated Farmland','ଜଳସେଚିତ ଚାଷଜମି')}</h4>
            <div class="fd-dial">
                <svg viewBox="0 0 220 122" aria-hidden="true">
                    <defs><clipPath id="fd-bowl"><path d="M26 110a84 84 0 0 1 168 0Z"/></clipPath></defs>
                    <g clip-path="url(#fd-bowl)">
                        <path class="fd-wave" fill="#d9efff" d="M-60 91q25-12 50 0t50 0t50 0t50 0t50 0t50 0t50 0v30H-60Z"/>
                    </g>
                    <path d="M12 110a98 98 0 0 1 196 0" stroke="#e0edf5" stroke-width="14" fill="none" stroke-linecap="round"/>
                    <path class="fd-arc" d="M12 110a98 98 0 0 1 196 0" pathLength="100" stroke="#3b82f6" stroke-width="14" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="${100-percent}" fill="none"/>
                </svg>
                <strong>${num(+percent.toFixed(1))}%</strong>
            </div>
            <b>${value(irrigated,'ha')}</b><small>${acres(irrigated)}</small>
            <p>${tr('About '+rounded+' Out Of Every 100 Hectares Of Net Sown Land Are Irrigated.',
                'ପ୍ରତି ୧୦୦ ହେକ୍ଟର ନିଟ୍ ବୁଣା ଜମିରୁ ପ୍ରାୟ '+rounded+' ହେକ୍ଟର ଜଳସେଚିତ ।')}</p>
        </article>`;
    }

    function areaGraph(net, gross, intensity) {
        const limit = axis(Math.max(net,gross));
        const names = [label('net'),label('gross')];
        const ratio = num(+(intensity/100).toFixed(2));
        return `<article class="fd-graph fd-area">
            <h4>${icon('grain')}${tr('Cultivated Area','ଚାଷ ହୋଇଥିବା ଜମି')} (ha)</h4>
            <div class="fd-plot-area">${ticks(limit)}
                <div class="fd-bars">${[net,gross].map((n,i) => {
                    const caption = names[i] + ' · ' + value(n,'ha') + ' · ' + acres(n);
                    return `<button type="button" class="fd-column" data-hint="${caption}" aria-label="${caption}">
                        <i style="--height:${100*n/limit}%;--tone:var(${i?'--rust':'--forest'})">${icon('crop')}</i></button>`;
                }).join('')}</div>
            </div>
            <div class="fd-area-labels">${[net,gross].map((n,i) => `<div><small>${names[i]}</small><b>${value(n,'ha')}</b><small>${acres(n)}</small></div>`).join('')}</div>
            <div class="fd-intensity">${label('intensity')} · ${num(intensity)}%</div>
            <p>${tr('Across Seasons, Total Cropped Area Is About '+ratio+' Times The Net Sown Area.',
                'ସବୁ ଋତୁର ମୋଟ ଚାଷ କ୍ଷେତ୍ରଫଳ ନିଟ୍ ବୁଣା ଜମିର ପ୍ରାୟ '+ratio+' ଗୁଣ ।')}</p>
        </article>`;
    }

    function renderDistrict() {
        dismiss();
        const {district: id, year} = filter;
        el('year').value = year;
        el('district').value = id;
        const name = id ? district(id) : '';
        el('selected').textContent = name;
        paths.forEach(path => {
            path.setAttribute('aria-label',district(path.dataset.districtId));
            path.setAttribute('aria-pressed',String(path.dataset.districtId === id));
        });
        renderCropSelection();
        const dashboard = el('dashboard');
        dashboard.classList.toggle('fd-ready', Boolean(id));
        dashboard.querySelector('.fd-empty').setAttribute('aria-hidden',String(Boolean(id)));
        const summary = el('summary');
        if (!id) {
            summary.replaceChildren();
            return;
        }
        const report = districtHistory.years[year];
        const row = report.districts[id];
        const data = Object.fromEntries(districtHistory.columns.map((key,i) => [key,row[i]]));
        summary.innerHTML = '<h3>' + tr('District Overview','ଜିଲ୍ଲା ସାରାଂଶ') + ' · ' + name + '</h3>' +
            '<small>' + tr('Historical Data · Agricultural Year','ପୂର୍ବ ତଥ୍ୟ · କୃଷି ବର୍ଷ') + ' ' + year +
            tr(' · Rainfall Calendar Year ',' · ବର୍ଷାର କ୍ୟାଲେଣ୍ଡର ବର୍ଷ ') + report.rainYear + '</small>' +
            '<div class="fd-graphs">' + rainfallGraph(id,report.rainYear,data.annualMm,data.decemberMm) +
            irrigationGraph(data.netHa,data.netIrrigatedHa) +
            areaGraph(data.netHa,data.grossHa,data.intensityPercent) + '</div>';
    }

    function translate() {
        dismiss();
        odia = document.documentElement.lang === 'or';
        formatter = new Intl.NumberFormat(odia ? 'or-IN-u-nu-orya' : 'en-IN',{maximumFractionDigits:3});
        cards.forEach(card => {
            const caption = card.querySelector('.fd-caption > span');
            const crops = caption.dataset[odia ? 'or' : 'en'].split(/, | And | ଓ /);
            caption.innerHTML = crops.map((name,i) => '<span>' + (i === 0 ? icon('grain') : '') + name + '</span>').join(' ');
        });
        const ids = districts.map(d => d.id);
        options('place',ids,plan.place,district);
        options('district',['',...ids],filter.district,id => id ? district(id) :
            tr('Select Your District','ଆପଣଙ୍କ ଜିଲ୍ଲା ବାଛନ୍ତୁ'));
        options('season',cards.map(c => c.dataset.season),plan.season,season);
        el('map').setAttribute('aria-label',tr('Choose An Odisha District','ଓଡ଼ିଶାର ଜିଲ୍ଲା ବାଛନ୍ତୁ'));
        renderPlan();
        renderState();
        renderDistrict();
    }

    const hint = el('tip');
    let highlighted = null;
    function dismiss() {
        highlighted?.classList.remove('fd-preview');
        highlighted = null;
        hint.hidden = true;
    }

    function preview(target) {
        dismiss();
        const id = target.dataset.districtId;
        hint.textContent = id ? district(id) : target.dataset.hint;
        if (id) {
            highlighted = target;
            target.classList.add('fd-preview');
        }
        const rect = target.getBoundingClientRect();
        hint.hidden = false;
        const left = rect.left + (rect.width - hint.offsetWidth)/2;
        const above = rect.top - hint.offsetHeight - 8;
        hint.style.left = Math.max(8,Math.min(innerWidth - hint.offsetWidth - 8,left)) + 'px';
        hint.style.top = (above < 8 ? rect.bottom + 8 : above) + 'px';
    }

    function selectDistrict(path) {
        const id = path.dataset.districtId;
        if (id !== filter.district) {
            filter.district = id;
            renderDistrict();
        } else dismiss();
    }

    function bind() {
        const map = el('map');
        cards.forEach(card => {
            card.querySelector('.fd-caption').insertAdjacentHTML('afterbegin',icon(card.dataset.season));
        });
        const dashboard = el('dashboard');
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                dashboard.classList.toggle('fd-paused', !entry.isIntersecting);
            }).observe(dashboard);
            const landscape = dashboard.querySelector('.fd-empty svg');
            new IntersectionObserver(([entry]) => {
                landscape.classList.toggle('fd-offscreen', !entry.isIntersecting);
            }).observe(landscape);
        }
        const targetFor = e => e.target.closest('[data-district-id],.fd-column');
        root.addEventListener('pointerover',e => {
            const target = targetFor(e);
            if (e.pointerType === 'mouse' && target && !target.contains(e.relatedTarget)) preview(target);
        });
        root.addEventListener('pointerout',e => {
            const target = targetFor(e);
            if (e.pointerType === 'mouse' && target && !target.contains(e.relatedTarget)) dismiss();
        });
        root.addEventListener('focusin',e => {
            const target = targetFor(e);
            if (target && target.matches(':focus-visible')) preview(target);
        });
        root.addEventListener('focusout',dismiss);
        document.addEventListener('click',dismiss,{passive:true,capture:true});
        document.addEventListener('keydown',event => { if (event.key === 'Escape') dismiss(); });
        window.addEventListener('scroll',dismiss,{passive:true,capture:true});
        window.addEventListener('resize',dismiss);
        map.addEventListener('keydown',event => {
            const i = paths.indexOf(event.target);
            if (i < 0) return;
            const step = {ArrowRight:1,ArrowLeft:-1,ArrowUp:-1,ArrowDown:1}[event.key];
            if (step) {
                event.preventDefault();
                dismiss();
                paths[(i+step+paths.length)%paths.length].focus();
            } else if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (!event.repeat) selectDistrict(event.target);
            }
        });
        root.addEventListener('click',event => {
            const column = event.target.closest('.fd-column');
            if (column) return preview(column);
            if (event.target.closest('#fd-locate')) {
                filter.district = '';
                renderDistrict();
                return;
            }
            const button = event.target.closest('[data-season],[data-district-id],#fd-reset');
            if (!button) {
                dismiss();
                return;
            }
            if (button.dataset.season) {
                plan.season = button.dataset.season;
                preferLocalCrop();
                renderPlan();
            } else if (button === el('reset')) {
                Object.assign(filter,defaults);
                dismiss();
                renderDistrict();
            } else selectDistrict(button);
        });
        root.addEventListener('change',event => {
            const key = event.target.id.slice(3);
            if (Object.hasOwn(plan,key)) {
                plan[key] = event.target.value;
                if (key !== 'plant') preferLocalCrop();
                renderPlan();
            } else if (Object.hasOwn(filter,key)) {
                dismiss();
                filter[key] = event.target.value;
                if (key === 'cycle' || key === 'crop') renderCropSelection();
                else renderDistrict();
            }
        });
        new MutationObserver(translate).observe(document.documentElement,{attributeFilter:['lang']});
    }

    async function init() {
        const files = ['odisha-crop-calendar',
            'odisha-state-agriculture','odisha-district-statistics','odisha-district-history'];
        const readData = async name => {
            const response = await fetch('assets/data/' + name + '.json');
            if (!response.ok) throw new Error(name);
            return response.json();
        };
        // Annual and December observations remain available if a monthly file fails.
        const readRain = name => readData(name).catch(error => {
            console.warn('Monthly rainfall unavailable', error);
            return {years:{}};
        });
        try {
            [calendar,state,stats,districtHistory,rain,monthly] = await Promise.all([
                ...files.map(readData), readRain('odisha-rainfall'), readRain('odisha-district-monthly-rainfall')
            ]);
            const years = Object.keys(districtHistory.years).sort();
            defaults.year = filter.year = years[years.length - 1];
            options('year', years, filter.year, year => year);
            bind();
            translate();
            el('status').hidden = true;
            revealOnce();
        } catch (error) {
            console.error('Farming Data',error);
            const status = el('status');
            status.dataset.en = 'Agricultural Records Could Not Be Loaded. Please Reload The Page.';
            status.dataset.or = 'କୃଷି ତଥ୍ୟ ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ । ପୃଷ୍ଠା ପୁନଃ ଲୋଡ୍ କରନ୍ତୁ ।';
            status.textContent = status.dataset[document.documentElement.lang];
            el('plan').hidden = true;
            root.querySelector('.fd-statistics').hidden = true;
            cards.forEach(card => { card.disabled = true; });
        }
    }
    init();
})();
