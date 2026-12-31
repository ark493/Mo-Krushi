(() => {
    'use strict';
    const byId = name => document.getElementById('ca-' + name);
    const form = byId('form');
    const fields = form.elements;
    const output = byId('results');
    const tabs = [byId('picks'), byId('analysis')];
    const districts = window.ODISHA_DISTRICTS;
    const crops = {
        paddy:['Paddy','ଧାନ'], green:['Green Gram','ମୁଗ'], ground:['Groundnut','ଚିନାବାଦାମ'],
        sugarcane:['Sugarcane','ଆଖୁ'], tomato:['Tomato','ବିଲାତି ବାଇଗଣ'], cotton:['Cotton','କପା'], maize:['Maize','ମକା']
    };
    const seasons = {kharif:['Kharif','ଖରିଫ'], rabi:['Rabi','ରବି'], zaid:['Zaid','ଗ୍ରୀଷ୍ମ']};
    const local = () => document.documentElement.lang === 'or';
    const tr = (en, or) => local() ? or : en;
    const districtName = d => tr(d.id === 'kendujhar' ? 'Keonjhar' : d.nameEn,d.nameOr);
    const svg = body => '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
    const field = '<path fill="#a6c952" d="M4 49Q30 34 60 50L53 57H12Z"/><path stroke="#518334" stroke-width="3" d="M12 54Q22 47 41 45M31 56L46 47M48 56L52 50"/>';
    const seasonsArt = {
        kharif:'<path fill="#76b2cb" d="M14 28a9 9 0 0 1 5-17 13 13 0 0 1 24 3 8 8 0 1 1 3 14Z"/><path stroke="#30789e" stroke-width="3" d="M19 33l-3 6m15-6-3 6m15-6-3 6"/>',
        rabi:'<path stroke="#4283a3" stroke-width="3" d="M32 5V38M17 13L47 31M17 31L47 13M26 8L32 13L38 8M26 35L32 30L38 35M16 20L23 17V10M48 24L41 27V34M16 24L23 27V34M48 20L41 17V10"/>',
        zaid:'<circle cx="32" cy="22" r="11" fill="#f4a900"/><path stroke="#c67018" stroke-width="3" d="M32 3V6M32 38V41M13 22H16M48 22H51M18 8L21 11M43 33L46 36M18 36L21 33M43 11L46 8"/>'
    };
    const stem = '<path d="M32 55V23" stroke="#305b31" stroke-width="3"/><path fill="#629140" d="M31 46Q12 45 8 28Q26 29 31 46M33 41Q37 23 55 24Q50 41 33 41"/>';
    const art = {
        paddy:'<path d="M31 36Q22 3 53 16M31 31Q28 7 10 15" stroke="#8b772b" stroke-width="2"/><path stroke="#e6a12a" stroke-width="6" stroke-dasharray="2 6" d="M10 15Q18 9 24 19M34 19Q47 7 55 22M39 22L50 20"/>',
        green:'<path d="M31 17Q6 13 11 38Q26 38 31 17M32 18Q54 11 53 36Q37 36 32 18" fill="#89b943"/><path stroke="#386532" stroke-width="5" stroke-dasharray="1 6" d="M26 20L14 34M38 21L49 32"/>',
        ground:'<g transform="rotate(35 32 30)"><path d="M19 33C9 5 51 2 43 29C57 55 16 64 19 33Z" fill="#eeb96b" stroke="#a36b27" stroke-width="2"/><path d="M24 18L39 25M25 32L42 40M23 42L35 48M28 15L36 47M36 16L27 48" stroke="#bb803e"/></g>',
        tomato:'<circle cx="32" cy="34" r="20" fill="#df5833"/><path fill="#37662a" d="M32 18L25 6L37 14L47 10L39 19L45 25L32 21L23 26L25 20L15 16Z"/>',
        cotton:'<path fill="white" stroke="#b7956f" stroke-width="2" d="M30 37a12 12 0 1 1-10-22 13 13 0 0 1 24 0 12 12 0 1 1-10 22Z"/>',
        sugarcane:'<path d="M20 52L27 12M31 53L38 15M43 52L48 18" stroke="#98ae40" stroke-width="9"/><path d="M18 36L49 41M21 22L51 27" stroke="#59792d" stroke-width="3"/>',
        maize:'<ellipse fill="#f5b62a" cx="32" cy="27" rx="11" ry="22"/><path d="M30 11V43M36 11V43M22 18H42M22 25H42M22 32H42" stroke="#c4801a" stroke-width="2"/><path fill="#578337" d="M32 55Q14 49 13 24Q34 41 32 55M32 55Q51 47 52 27Z"/>'
    };
    function picture(key) {
        return svg('<circle cx="32" cy="32" r="31" fill="#f2f5df"/>' + (key==='ground' ? '' : stem) + art[key]);
    }
    const sources = {canal:['Canal','କେନାଲ'],pump:['Water Pump','ପାଣି ପମ୍ପ'],other:['Other Resource','ଅନ୍ୟ ଉତ୍ସ']};
    const sourceArt = {
        canal:field+'<path fill="#8dbd54" d="M4 17H60V48H4Z"/><path fill="#479bc7" d="M25 17H39L51 54H13Z"/><path stroke="#edfaff" stroke-width="3" d="M28 25h7m-10 9q6 4 14 0m-18 9q9 5 21 0"/>',
        pump:'<path stroke="#274831" stroke-width="6" d="M6 46H46M35 26H54V35M14 36H6V19"/><rect x="11" y="14" width="31" height="29" rx="5" fill="#b85d19"/><rect x="9" y="9" width="35" height="10" rx="3" fill="#ffb923"/><circle cx="26" cy="31" r="10" fill="#fff3cd"/><circle cx="26" cy="31" r="6" fill="#2b5137"/><path stroke="#388cc3" stroke-width="5" d="M54 40v7q0 5 6 5"/>',
        other:'<path stroke="#81552c" stroke-width="4" d="M15 39V16H49V39M32 17V34"/><path fill="#b85d19" d="M5 20L32 3L59 20Z"/><path d="M9 34H55V53Q32 63 9 53Z" fill="#c79254"/><ellipse cx="32" cy="34" rx="23" ry="7" fill="#449bc2" stroke="#f6cf87" stroke-width="4"/><path d="M10 45Q32 53 54 45M32 42V55" stroke="#895324" stroke-width="2"/>'
    };
    const symbols = {
        yield:'<path d="M12 31Q32-6 52 31M5 28H59L50 53H14ZM23 29L27 53M41 29L37 53M10 41H54"/>',
        cost:'<path d="M17 11H48M17 23H48M17 11H24C46 11 45 35 24 35H18L39 55"/>',
        profit:'<path d="M8 9V55H57M16 40L29 26L38 33L55 13M41 13H55V27"/>'
    };
    const icon = key => svg('<g stroke="currentColor" stroke-width="4">'+symbols[key]+'</g>');
    const hectaresPerAcre = 0.40468564224;
    let analysis = false, records, pending, revision = 0, delay, frame;
    const expenses = new Map();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const format = (n, digits=0) => n.toLocaleString(local()?'or-IN-u-nu-orya':'en-IN',{
        maximumFractionDigits:digits
    });
    const formatValue = (n, unit) => {
        if (n === null) return '—';
        const absolute = Math.abs(n);
        const places = unit==='kg' ? 2 : unit==='q' ? 2 : 0;
        const number = absolute && absolute < 10 ** -places ? absolute.toLocaleString(
            local()?'or-IN-u-nu-orya':'en-IN',{maximumSignificantDigits:2}) : format(absolute,places);
        const suffix = unit==='kg' ? tr(' kg',' କିଗ୍ରା') : tr(' q',' କ୍ୱିଣ୍ଟାଲ');
        return (n<0?'−':'')+(unit==='inr'?'₹'+number:number+suffix);
    };
    const valid = n => Number.isFinite(n) && n>0;
    const readFarm = () => ({
        district:fields.district.value, season:fields.season.value, source:fields.source.value,
        acres:fields.sizeAcres.valueAsNumber,
        crop:analysis ? fields.crop.value : ''
    });
    // Costs default to verified OAS 2023–24 Scale of Finance (INR/acre) financing norms unless overridden by farmer input.
    const rateKey = (farm,key) => JSON.stringify([farm.district,farm.season,key,farm.source,
        farm.source==='other'?fields.otherSource.value.trim():'']);
    function calculate(acres, kgHa, price, perAcre) {
        const kg = kgHa * acres * hectaresPerAcre;
        const cost = perAcre * acres;
        const revenue = kg / 100 * price;
        const usableYield = valid(kgHa) && valid(kg);
        const usableCost = valid(perAcre) && valid(cost);
        const usableRevenue = usableYield && valid(price) && valid(revenue);
        return {
            kg:usableYield ? kg : null, cost:usableCost ? cost : null,
            revenue:usableRevenue ? revenue : null,
            profit:usableRevenue && usableCost ? revenue-cost : null
        };
    }

    // Eligibility means an exact published calendar match. Productivity, SOF costs, and FHP/MSP are verified 2023–24 records.
    function record(farm,key) {
        const {calendar,statistics,market,costs} = records;
        const {district,season} = farm;
        const match = calendar.rows.some(r=>r[0]===district && r[1]===season && r[2]===key);
        // Odisha's summer paddy is a separate season. Do not use Rabi totals for Zaid.
        const row = statistics.districts[district].crops.find(r=>r[0]===key && r[1]===(season==='zaid'?'summer':season));
        const sameYear = market?.year===statistics.year;
        const cotton = key==='cotton' && season==='kharif' && sameYear;
        const sugarcane = key==='sugarcane' && sameYear;
        const kgHa = cotton ? market.cottonKharifKgHa?.[district] : (sugarcane ? market.sugarcaneKgHa?.[district] : row?.[3]);
        const districtPrice = sameYear ? market.inrPerQuintal[district]?.[key] : null;
        const mspFallback = !valid(districtPrice) ? market.msp2023_24?.[key] : null;
        const price = valid(districtPrice) ? districtPrice : (valid(mspFallback) ? mspFallback : null);
        const priceType = valid(districtPrice) ? 'fhp' : (valid(mspFallback) ? 'msp' : null);
        const customRate = expenses.get(rateKey(farm,key));
        const publishedRate = costs?.inrPerAcre?.[district]?.[key];
        const rate = valid(customRate) ? customRate : (valid(publishedRate) ? publishedRate : null);
        const costType = valid(customRate) ? 'custom' : (valid(publishedRate) ? 'sof' : null);
        const page = cotton ? 88 : (sugarcane ? 95 : row?.[5]);
        return {match,kgHa,price,priceType,rate,costType,publishedRate,page,...calculate(farm.acres,kgHa,price,rate)};
    }
    function metric(type,label,n,unit) {
        const unavailable = n === null;
        const tone = unavailable ? 'na' : (type==='profit' && n ? (n>0?'gain':'loss') : '');
        const text = unavailable ? tr('Data Unavailable','ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ') : formatValue(n,unit);
        return `<div class="ca-metric ${tone}"><dt>${icon(type)}${label}</dt>
            <dd aria-label="${text}">
            <span aria-hidden="true" ${unavailable?'':'data-number="'+n+'" data-unit="'+unit+'"'}>${text}</span></dd></div>`;
    }
    function metrics(r) {
        const q = r.kg>=100;
        return metric('yield',tr('Expected Yield','ସମ୍ଭାବ୍ୟ ଅମଳ'),q?r.kg/100:r.kg,q?'q':'kg')+
            metric('cost',tr('Estimated Cultivation Cost','ଆନୁମାନିକ ଚାଷ ଖର୍ଚ୍ଚ'),r.cost,'inr')+
            metric('profit',tr('Estimated Profit','ଆନୁମାନିକ ଲାଭ'),r.profit,'inr');
    }
    function information(farm,key,r) {
        const {calendar,statistics} = records;
        const location = districtName(districts.find(d=>d.id===farm.district));
        const area = (farm.acres*hectaresPerAcre).toLocaleString(local()?'or-IN-u-nu-orya':'en-IN',{maximumSignificantDigits:6});
        const missing = tr('Data Unavailable','ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ');
        const cost = tr('Your Total Cost Per Acre','ଏକର ପିଛା ଆପଣଙ୍କ ମୋଟ ଖର୍ଚ୍ଚ');
        const price = valid(r.price) ? formatValue(r.price,'inr')+tr(' Per Quintal',' ପ୍ରତି କ୍ୱିଣ୍ଟାଲ') : missing;
        const period = statistics.year;
        return `<details>
            <summary><span aria-hidden="true">i</span>${tr('Sources & Cost Reference','ତଥ୍ୟ ଉତ୍ସ ଓ ଖର୍ଚ୍ଚ ସନ୍ଦର୍ଭ')}</summary>
            <div class="ca-facts">
                <label>${cost} (₹)
                    <input type="number" step="any" inputmode="decimal" min="0" data-rate="${key}"
                        aria-describedby="ca-note-${key}" value="${r.rate??''}">
                </label>
                <small id="ca-note-${key}">${tr('Optional · Enter your actual per-acre cost to override the Scale of Finance reference estimate.',
                    'ଇଚ୍ଛାଧୀନ · ସ୍କେଲ୍ ଅଫ୍ ଫାଇନାନ୍ସ ସନ୍ଦର୍ଭ ବଦଳରେ ନିଜର ଏକର ପିଛା ଖର୍ଚ୍ଚ ଲେଖିପାରିବେ ।')}</small>
                <small class="ca-invalid" role="alert"></small>
                <p>${tr('Yield','ଅମଳ')} · ${valid(r.kgHa) ? format(r.kgHa,3)+' kg/ha × '+area+' ha' : missing}
                · ${tr('Odisha Agriculture Statistics','ଓଡ଼ିଶା କୃଷି ପରିସଂଖ୍ୟାନ')} ${period}${valid(r.kgHa)?tr(' · Page ',' · ପୃଷ୍ଠା ')+format(r.page):''}</p>
                <p>${location} · ${tr(...crops[key])} · ${price}
                ${r.priceType==='fhp'?'<br>'+tr('Historical District Farm Harvest Price (Annual Average, Not Live Price) · DES Table 4.21',
                    'ଜିଲ୍ଲାର ପୂର୍ବ ବାର୍ଷିକ ଅମଳ ଦର (ସିଧାସଳଖ ବଜାର ଦର ନୁହେଁ) · ଅର୍ଥନୀତି ଓ ପରିସଂଖ୍ୟାନ ନିର୍ଦ୍ଦେଶାଳୟ, ସାରଣୀ ୪.୨୧')+' · '+period:''}
                ${r.priceType==='msp'?'<br>'+tr('Published GoI MSP / FRP (Statewide Reference, Not Live Price)',
                    'ଭାରତ ସରକାରଙ୍କ ପ୍ରକାଶିତ ସର୍ବନିମ୍ନ ସହାୟକ ମୂଲ୍ୟ (ରାଜ୍ୟସ୍ତରୀୟ ସନ୍ଦର୍ଭ, ସିଧାସଳଖ ବଜାର ଦର ନୁହେଁ)')+' · '+period:''}</p>
                <p>${r.costType==='sof' ? tr('Reference Cost Estimate: OAS '+period+' Scale of Finance (₹/acre) — agricultural financing norm, not actual farm expenses.',
                    'ସନ୍ଦର୍ଭ ଖର୍ଚ୍ଚ ଆକଳନ: ଓଡ଼ିଶା କୃଷି ପରିସଂଖ୍ୟାନ '+period+' ସ୍କେଲ୍ ଅଫ୍ ଫାଇନାନ୍ସ (₹/ଏକର), କୃଷି ଋଣ ମାନଦଣ୍ଡ, ପ୍ରକୃତ ଖର୍ଚ୍ଚ ନୁହେଁ ।') : ''}</p>
                <p>${tr('Profit = Expected Yield × Historical Reference Price − Cultivation Cost. Estimates are not guaranteed.',
                    'ଲାଭ = ସମ୍ଭାବ୍ୟ ଅମଳ × ପୂର୍ବ ସନ୍ଦର୍ଭ ଦର − ଚାଷ ଖର୍ଚ୍ଚ । ଆକଳନ ନିଶ୍ଚିତ ନୁହେଁ ।')}</p>
                <p>${tr('Season Calendar · Odisha Crop Contingency Plan','ଋତୁ ପଞ୍ଜିକା · ଓଡ଼ିଶା ଫସଲ ଆପଦକାଳୀନ ଯୋଜନା')} ${calendar.edition}
                · ${tr('Water Source','ଜଳ ଉତ୍ସ')}: ${tr(...sources[farm.source])}
                · ${tr('Water source alone does not establish irrigation availability or crop risk.',
                    'କେବଳ ଜଳ ଉତ୍ସରୁ ଜଳସେଚନ ଉପଲବ୍ଧତା କିମ୍ବା ଫସଲ ଝୁଙ୍କି ନିଶ୍ଚିତ ହୁଏ ନାହିଁ ।')}</p>
            </div>
        </details>`;
    }
    function card(farm,key,r) {
        const location = districtName(districts.find(d=>d.id===farm.district));
        const acreUnit = farm.acres === 1 ? tr('Acre','ଏକର') : tr('Acres','ଏକର');
        const subtitle = `${location} · ${tr(...seasons[farm.season])} · ${format(farm.acres,2)} ${acreUnit}`;
        return `<article class="ca-card" aria-labelledby="ca-title-${key}">
            <div class="ca-head">${picture(key)}
                <div><h4 id="ca-title-${key}">${tr(...crops[key])}</h4>
                <small class="ca-fit">${subtitle}</small></div>
            </div>
            <dl>${metrics(r)}</dl>
            ${information(farm,key,r)}
        </article>`;
    }
    function results(farm) {
        const keys = farm.crop ? [farm.crop] : Object.keys(crops);
        const cards = keys.map(key=>{
            const r = record(farm,key);
            return farm.crop || r.match ? card(farm,key,r) : '';
        }).join('');
        const title = districtName(districts.find(d=>d.id===farm.district))+' · '+tr(...seasons[farm.season]);
        return `<h3>${title}</h3>` + (cards ?
            `<p class="ca-caption">${tr('Historical 2023–24 Data, Not Live Prices · Scale Of Finance Cost Reference','୨୦୨୩–୨୪ ପୂର୍ବ ତଥ୍ୟ, ସିଧାସଳଖ ବଜାର ଦର ନୁହେଁ · ସ୍କେଲ୍ ଅଫ୍ ଫାଇନାନ୍ସ ସନ୍ଦର୍ଭ ଖର୍ଚ୍ଚ')}<br>
            ${tr('1 q = 100 kg · Estimates Are Not Guaranteed','୧ କ୍ୱିଣ୍ଟାଲ = ୧୦୦ କିଗ୍ରା · ଆକଳନ ନିଶ୍ଚିତ ନୁହେଁ ।')}</p>
            <div class="ca-cards">${cards}</div>` :
            '<p>'+tr('No Local Calendar Match Among These Seven Crops.','ଏହି ସାତଟି ଫସଲ ମଧ୍ୟରୁ କୌଣସିଟି ସ୍ଥାନୀୟ ପଞ୍ଜିକାରେ ମେଳ ଖାଉ ନାହିଁ ।')+'</p>');
    }
    function countUp() {
        const nodes = [...output.querySelectorAll('[data-number]')];
        if (reduced.matches || !nodes.length) return;
        const start = performance.now();
        function tick(now) {
            const t = reduced.matches ? 1 : Math.min(1,Math.max(0,(now-start)/500));
            for (const node of nodes) {
                if (node.isConnected) node.textContent = formatValue(Number(node.dataset.number)*(1-(1-t)**3),node.dataset.unit);
            }
            if (t<1) frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
    }
    async function loadRecords() {
        const read = async name => {
            const response = await fetch('assets/data/'+name+'.json',{signal:window.AbortSignal?.timeout?.(12000)});
            if (!response.ok) throw new Error(name);
            return response.json();
        };
        const [calendar,statistics,market,costs] = await Promise.all([
            read('odisha-crop-calendar'),read('odisha-district-statistics'),read('crop-advisory'),read('crop-cultivation-cost')
        ]);
        return {calendar,statistics,market,costs};
    }
    function idle() {
        output.hidden = true;
        output.replaceChildren();
        output.setAttribute('aria-busy','false');
        byId('intro').hidden = false;
    }
    function update(debounce=false,animate=true) {
        clearTimeout(delay);
        cancelAnimationFrame(frame);
        const token = ++revision;
        const farm = readFarm();
        const input = fields.sizeAcres;
        const badSize = input.validity.badInput || (input.value!=='' && !valid(farm.acres));
        input.setAttribute('aria-invalid',String(badSize));
        byId('error').textContent = badSize ? tr('Enter An Acreage Greater Than Zero.','ଶୂନରୁ ଅଧିକ ଏକର ଲେଖନ୍ତୁ ।') : '';
        byId('weather').innerHTML = svg((seasonsArt[farm.season]||'')+field);
        fields.otherSource.disabled = byId('other').hidden = farm.source!=='other';
        if (!farm.district || !farm.season || !farm.source || badSize || !valid(farm.acres) ||
            (analysis && !farm.crop)) return idle();
        async function draw() {
            byId('intro').hidden = true;
            output.hidden = false;
            if (!records) {
                output.setAttribute('aria-busy','true');
                output.innerHTML = '<div class="ca-loading">'+svg(stem)+tr('Checking Records…','ତଥ୍ୟ ଯାଞ୍ଚ ଚାଲିଛି…')+'</div>';
                try {
                    pending ??= loadRecords().finally(()=>{ pending = null; });
                    records = await pending;
                } catch {
                    if (token !== revision) return;
                    output.setAttribute('aria-busy','false');
                    output.innerHTML = '<button type="button" data-retry>'+tr('Could Not Load Records · Retry','ତଥ୍ୟ ମିଳିଲା ନାହିଁ · ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ')+'</button>';
                    return;
                }
            }
            if (token !== revision) return;
            output.setAttribute('aria-busy','false');
            output.classList.toggle('ca-animate',animate);
            const open = [...output.querySelectorAll('details[open]')].map(node=>node.querySelector('[data-rate]').dataset.rate);
            output.innerHTML = results(farm);
            for (const key of open) {
                const input = output.querySelector('[data-rate="'+key+'"]');
                if (input) input.closest('details').open = true;
            }
            if (animate) countUp();
        }
        if (debounce) delay = setTimeout(draw,240);
        else draw();
    }
    output.addEventListener('click',e=>{
        if (e.target.closest('[data-retry]')) update();
    });
    output.addEventListener('input',e=>{
        const input = e.target;
        const key = input.dataset.rate;
        if (!key) return;
        const article = input.closest('article');
        const farm = readFarm();
        const rate = input.valueAsNumber;
        const id = rateKey(farm,key);
        if (valid(rate)) expenses.set(id,rate);
        else expenses.delete(id);
        const bad = input.validity.badInput || (input.value!=='' && !valid(rate));
        input.setAttribute('aria-invalid',String(bad));
        article.querySelector('.ca-invalid').textContent = bad ? tr('Enter A Positive Cost.','ଶୂନରୁ ଅଧିକ ଖର୍ଚ୍ଚ ଲେଖନ୍ତୁ ।') : '';
        article.querySelector('dl').innerHTML = metrics(record(farm,key));
    });
    function mode(active) {
        analysis = active;
        tabs.forEach((tab,i)=>{
            tab.setAttribute('aria-selected',String(i===Number(active)));
            tab.tabIndex = i===Number(active) ? 0 : -1;
        });
        byId('panel').setAttribute('aria-labelledby',tabs[Number(active)].id);
        byId('choice').hidden = fields.crop.disabled = !active;
        const intro = byId('intro').querySelector('h3');
        intro.textContent = active ? tr('Choose A Crop And Enter Your Farm Details.','ଫସଲ ବାଛନ୍ତୁ ଓ ଜମିର ବିବରଣୀ ଦିଅନ୍ତୁ ।') :
            intro.dataset[local() ? 'or' : 'en'];
    }
    const steppers = form.querySelectorAll('[data-step]');
    function translate() {
        const select = (node,placeholder,entries)=>{
            const previous = node.value;
            node.replaceChildren(new Option(placeholder,''),...entries.map(([id,text])=>new Option(text,id)));
            node.value = previous;
        };
        const choices = obj => Object.entries(obj).map(([k,n])=>[k,tr(...n)]);
        select(fields.district,tr('Select Your District','ଆପଣଙ୍କ ଜିଲ୍ଲା ବାଛନ୍ତୁ'),districts.map(d=>[d.id,districtName(d)]));
        select(fields.crop,tr('Select Your Crop','ଆପଣଙ୍କ ଫସଲ ବାଛନ୍ତୁ'),choices(crops));
        select(fields.season,tr('Select Season','ଋତୁ ବାଛନ୍ତୁ'),choices(seasons));
        const selected = fields.source?.value;
        byId('source').innerHTML = Object.entries(sources).map(([key,n])=>
            '<label><input type="radio" required name="source" value="'+key+'"><span>'+
            svg(sourceArt[key])+tr(...n)+'</span></label>').join('');
        if (selected) fields.source.value = selected;
        steppers.forEach(btn=>btn.setAttribute('aria-label',btn.dataset.step==='1' ?
            tr('Increase By One Acre','ଏକ ଏକର ବଢ଼ାନ୍ତୁ') : tr('Decrease By One Acre','ଏକ ଏକର କମାନ୍ତୁ')));
        mode(analysis);
        update(false,false);
    }
    steppers.forEach(btn=>btn.addEventListener('click',()=>{
        const input = fields.sizeAcres;
        const next = (input.valueAsNumber || 0) + Number(btn.dataset.step);
        if (valid(next)) {
            input.value = Number(next.toPrecision(14));
            update();
        }
    }));
    tabs.forEach((tab,i)=>{
        tab.addEventListener('click',()=>{
            if (analysis !== Boolean(i)) {
                mode(Boolean(i));
                update();
            }
        });
        tab.addEventListener('keydown',e=>{
            const index = {Home:0,End:1,ArrowLeft:1-i,ArrowRight:1-i}[e.key];
            if (index===undefined) return;
            e.preventDefault();
            tabs[index].focus();
            tabs[index].click();
        });
    });
    form.addEventListener('input',e=>{
        const typing = e.target===fields.sizeAcres || e.target===fields.otherSource;
        update(typing,!typing);
    });
    form.addEventListener('submit',e=>{ e.preventDefault(); update(); });
    form.addEventListener('reset',()=>{
        expenses.clear();
        queueMicrotask(()=>{
            mode(false);
            update();
        });
    });
    new MutationObserver(translate).observe(document.documentElement,{attributeFilter:['lang']});
    translate();

    function openAdvisoryLink() {
        if (location.hash === '#analysis' || location.hash === '#smart-picks') {
            mode(location.hash === '#analysis');
            update();
            byId('panel').scrollIntoView({block:'start'});
        }
    }
    window.addEventListener('hashchange', openAdvisoryLink);
    openAdvisoryLink();
})();
