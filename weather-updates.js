(() => {
    'use strict';

    // Open-Meteo's free service is for evaluation / non-commercial use only.
    // Production: supply a licensed same-origin forecast route with the same API contract.
    // Keep credentials on the server. https://open-meteo.com/en/terms
    const licensedRoute = '';
    const evaluation = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) || location.protocol === 'file:';
    const endpoint = licensedRoute || (evaluation ? 'https://api.open-meteo.com/v1/forecast' : '');
    const zone = 'Asia/Kolkata';
    const interval = 15 * 60 * 1000;
    const weather = document.querySelector('.wx');
    const node = id => document.getElementById('wx-' + id);
    const picker = node('district');
    const refresh = node('refresh');
    const status = node('status');
    const results = node('results');
    const districts = window.ODISHA_DISTRICTS;
    const odia = () => document.documentElement.lang === 'or';
    const tr = (en,or) => odia() ? or : en;
    const districtName = d => tr(d.id === 'kendujhar' ? 'Keonjhar' : d.nameEn, d.nameOr);
    // HQ town centres, not district centroids. GeoNames India (CC BY 4.0), December 2026.
    // [latitude, longitude, GeoNames feature ID, optional town name in English and Odia]
    const towns = {
        angul: [20.84089,85.10192,1278593],
        balangir: [20.70419,83.49029,1277643],
        balasore: [21.49266,86.93348,1277599],
        bargarh: [21.33348,83.61905,1276988],
        bhadrak: [21.05447,86.51560,1276325],
        boudh: [20.83773,84.32618,1276686],
        cuttack: [20.46497,85.87927,1273780],
        deogarh: [21.53827,84.73337,1273246],
        dhenkanal: [20.65744,85.59693,1272780],
        gajapati: [18.77619,84.09504,1260390,'Paralakhemundi','ପାରଳାଖେମୁଣ୍ଡି'],
        ganjam: [19.35574,84.98359,1274533,'Chhatrapur','ଛତ୍ରପୁର'],
        jagatsinghpur: [20.25570,86.17112,1269581],
        jajpur: [20.84852,86.33729,1269477],
        jharsuguda: [21.85531,84.00698,1268977],
        kalahandi: [19.90717,83.16697,1276023,'Bhawanipatna','ଭବାନୀପାଟଣା'],
        kandhamal: [20.48101,84.23063,1259756,'Phulbani','ଫୁଲବାଣୀ'],
        kendrapara: [20.50166,86.42227,1267283],
        kendujhar: [21.63180,85.59686,1267267],
        khordha: [20.18268,85.61629,1266616],
        koraput: [18.81199,82.71048,1266128],
        malkangiri: [18.36428,81.88800,1264075],
        mayurbhanj: [21.93458,86.72852,1276942,'Baripada','ବାରିପଦା'],
        nabarangpur: [19.23114,82.54826,1261162],
        nayagarh: [20.12882,85.09626,1261580],
        nuapada: [20.80852,82.53403,1261606],
        puri: [19.79825,85.82494,1259184],
        rayagada: [19.17132,83.41428,1258289],
        sambalpur: [21.46527,83.97573,1257542],
        subarnapur: [20.83333,83.91667,1255763,'Sonepur','ସୋନପୁର'],
        sundargarh: [22.11667,84.03333,1255437]
    };
    const icons = {
        thermometer:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 9v8m6-12h2m-2 4h2"/><circle cx="12" cy="18" r="1" fill="currentColor"/>',
        drop:'<path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13ZM9 15q0 2 2 3"/>',
        wind:'<path class="wx-breeze" d="M2 8h10a3 3 0 1 0-3-3M4 12h15a2 2 0 1 0-2-2M2 16h11a3 3 0 1 1-3 3"/>',
        rain:'<path d="M6 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 0 7ZM8 17l-1 3m6-3-1 4m6-4-1 3"/>',
        storm:'<path d="M14 2 4 14h7l-1 8 10-12h-7Z"/>',
        plant:'<path d="M12 21v-7Q11 4 21 4q0 10-9 10Zm0 3Q2 17 2 8q10 0 10 9ZM6 21h12"/>'
    };
    const icon = name => `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

    // Open-Meteo WMO interpretation codes. Daily codes describe the day's most severe condition.
    const conditions = [
        [[0],'clear','Sunny','ଖରା'],
        [[1],'fair','Mainly Clear','ପ୍ରାୟ ନିର୍ମଳ ଆକାଶ'],
        [[2],'part','Partly Cloudy','ଆଂଶିକ ମେଘୁଆ'],
        [[3],'cloud','Cloudy','ମେଘୁଆ'],
        [[45,48],'fog','Fog','କୁହୁଡ଼ି'],
        [[51,53,55],'light','Drizzle','ଝିପିଝିପି ବର୍ଷା'],
        [[56,57],'light','Freezing Drizzle','ବରଫ ଜମାଉଥିବା ଝିପିଝିପି ବର୍ଷା'],
        [[61,80],'light','Light Rain','ହାଲୁକା ବର୍ଷା'],
        [[63,81],'rain','Moderate Rain','ମଧ୍ୟମ ବର୍ଷା'],
        [[65,82],'heavy','Heavy Rain','ପ୍ରବଳ ବର୍ଷା'],
        [[66,67],'rain','Freezing Rain','ବରଫ ଜମାଉଥିବା ବର୍ଷା'],
        [[71,73,75,77,85,86],'snow','Snow','ତୁଷାରପାତ'],
        [[95],'storm','Thunderstorm','ଘଡ଼ଘଡ଼ି ସହ ବର୍ଷା'],
        [[96,99],'storm','Thunderstorm With Hail','ଘଡ଼ଘଡ଼ି ସହ କୁଆପଥର ବର୍ଷା']
    ];
    function condition(code,day) {
        const entry = conditions.find(([values])=>values.includes(code));
        if (!entry) return {kind:'unknown',label:tr('Condition Unavailable','ପାଣିପାଗ ତଥ୍ୟ ମିଳି ନାହିଁ')};
        const [,kind,en,or] = entry;
        return {kind,label:!day && code===0 ? tr('Clear Night','ନିର୍ମଳ ରାତି') : tr(en,or)};
    }

    const sun = `<g class="wx-rays" stroke="#f4a900" stroke-width="6" stroke-linecap="round">
        ${Array.from({length:12},(_,i)=>'<path d="M100 15v10" transform="rotate('+i*30+' 100 80)"/>').join('')}
        </g><circle cx="100" cy="80" r="43" fill="#f4a900"/>
        <circle cx="96" cy="76" r="39" fill="#ffca50"/><path d="M68 74Q71 56 88 51" stroke="#fff0a0" stroke-width="6" stroke-linecap="round"/>`;
    const moon = '<path fill="#efb240" d="M111 26a53 53 0 1 0 43 73Q88 111 111 26Z"/>'+
        '<path fill="#ffe090" d="M111 26a53 53 0 0 0-28 95Q125 134 154 99Q88 111 111 26Z"/>'+
        '<path class="wx-stars" fill="#4271a7" d="M135 26l4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM157 57l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM49 23l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>';
    const cloud = '<path d="M52 109a27 27 0 1 1 6-53 44 44 0 0 1 85 5 24 24 0 1 1 6 48Z" fill="currentColor"/>'+
        '<path d="M51 101a22 22 0 1 1 10-42 40 40 0 0 1 78 8 19 19 0 1 1 8 34Z" fill="#fff" opacity=".48"/>';
    function illustration(kind,day=true) {
        const sky = day ? sun : moon;
        const wet = ['light','rain','heavy','storm'].includes(kind);
        const dark = kind==='heavy' || kind==='storm';
        let body = '';
        if (kind==='clear') body = sky;
        else if (kind==='unknown') body = '<circle cx="100" cy="80" r="42" fill="#e1e9e0"/><path stroke="#536853" stroke-width="6" d="M80 80h40"/>';
        else {
            if (kind==='part' || kind==='fair') body = '<g transform="translate(8 1) scale(.76)">'+sky+'</g>';
            else if (!day) body = '<g transform="translate(8 1) scale(.58)">'+moon+'</g>';
            else if (kind==='cloud') body = '<g transform="translate(3 0) scale(.82)" color="#c6e1f2">'+cloud+'</g>';
            const offset = kind==='fair'?'translate(65 65) scale(.65)':kind==='part'?'translate(28 44) scale(.85)':kind==='cloud'?'translate(20 37) scale(.92)':'translate(0 -6)';
            body += '<g transform="'+offset+'" color="'+(dark?'#547491':'#93bad7')+'"><g class="wx-drift">'+cloud+'</g></g>';
            if (wet) {
                const drops = dark ? 8 : kind==='light' ? 3 : 5;
                body += '<g class="wx-fall" stroke="#3b82f6" stroke-width="'+(dark?6:4)+'" stroke-linecap="round">'+
                    Array.from({length:drops},(_,i)=>'<path d="M'+(55+i*95/(drops-1))+' '+(110+i%2*7)+'l-7 '+(dark?21:13)+'"/>').join('')+'</g>';
            }
            if (kind==='storm') body += '<path class="wx-bolt" d="M97 85L76 122H98L87 154L129 108H109L122 85Z" fill="#f4a900" stroke="#ffed8d" stroke-width="3"/>';
            if (kind==='fog') body += '<path stroke="#799298" stroke-width="7" stroke-linecap="round" d="M27 94H148M50 113H172M32 132H145"/>';
            if (kind==='snow') body += '<path stroke="#4e8fc3" stroke-width="9" stroke-dasharray="1 30" stroke-linecap="round" d="M55 121h100M70 141h70"/>';
        }
        return '<svg class="wx-art" viewBox="0 0 200 164" aria-hidden="true" fill="none">'+body+'</svg>';
    }

    function forecastURL(id) {
        const [latitude,longitude] = towns[id];
        const url = new URL(endpoint,location.href);
        url.search = new URLSearchParams({
            latitude,longitude,timezone:zone,temperature_unit:'celsius',wind_speed_unit:'kmh',
            current:'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
            hourly:'precipitation_probability',
            daily:'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max',
            forecast_days:5
        });
        return url;
    }

    // All provider timestamps are ISO local times in IST, independent of the device's zone.
    const instant = time => Date.parse(time+'+05:30');
    const digits = n => odia() ? String(n).replace(/\d/g,d=>'୦୧୨୩୪୫୬୭୮୯'[d]) : String(n);
    const percent = n => Number.isFinite(n) ? digits(n)+'%' : '—';
    const dateLabel = (iso,year=false) => {
        const [y,m,d] = iso.slice(0,10).split('-');
        const months = tr('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
            'ଜାନୁଆରୀ ଫେବ୍ରୁଆରୀ ମାର୍ଚ୍ଚ ଏପ୍ରିଲ ମେ ଜୁନ୍ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର');
        return digits(+d)+' '+months.split(' ')[+m-1]+(year?' '+digits(y):'');
    };
    function parseForecast(data,id) {
        const {current:c, hourly, daily, current_units:u, daily_units:du} = data;
        const [lat,lon] = towns[id];
        // Forecast grid cells are near the town, not necessarily centred on its exact coordinates.
        const distance = Math.hypot(data.latitude-lat,data.longitude-lon);
        const start = instant(c.time);
        if (!Number.isFinite(distance) || distance>.25 || data.utc_offset_seconds!==19800 ||
            !Number.isFinite(start) || u.temperature_2m!=='°C' || u.apparent_temperature!=='°C' ||
            u.wind_speed_10m!=='km/h' || u.relative_humidity_2m!=='%' ||
            data.hourly_units.precipitation_probability!=='%' || du.precipitation_probability_max!=='%' ||
            du.temperature_2m_max!=='°C' || du.temperature_2m_min!=='°C' ||
            ![c.temperature_2m,c.apparent_temperature,c.relative_humidity_2m,c.wind_speed_10m,c.weather_code].every(Number.isFinite) ||
            ![0,1].includes(c.is_day) || c.relative_humidity_2m<0 || c.relative_humidity_2m>100 || c.wind_speed_10m<0 ||
            daily.time.length!==5 || daily.time[0]!==c.time.slice(0,10)) throw Error('Invalid Forecast');
        const probability = value => Number.isFinite(value) && value>=0 && value<=100 ? value : null;
        // Open-Meteo timestamps the preceding hour's precipitation probability at its END.
        const index = hourly.time.findIndex(time=>instant(time)>start);
        const end = hourly.time[index];
        const hour = end && instant(end)-start<=3600000 ? {
            period:c.time.slice(11,13)+':00–'+end.slice(11,16),
            chance:probability(hourly.precipitation_probability[index])
        } : null;
        const days = daily.time.map((date,i)=>{
            const max = daily.temperature_2m_max[i], min = daily.temperature_2m_min[i];
            const code = daily.weather_code[i];
            const noon = instant(date+'T12:00');
            if (noon !== instant(daily.time[0]+'T12:00')+86400000*i ||
                ![max,min,code].every(Number.isFinite) || max<min) throw Error('Invalid Day');
            return {date,day:new Date(noon).getUTCDay(),max,min,code,chance:probability(daily.precipitation_probability_max[i])};
        });
        return {id,c,hour,days,start,received:Date.now()};
    }

    function suggestions({c,hour}) {
        // Screens for extra caution only. Neither 10 m winds nor HQ temperatures are field measurements.
        // UF/IFAS PI232: avoid spraying above 10 mph. IMD plains heat screening level: 40°C.
        // NWS precipitation wording: likely starts at 60%. IMD Bhubaneswar agromet drainage guidance.
        const tips = [];
        const kind = condition(c.weather_code,c.is_day).kind;
        if (kind==='storm') tips.push(['storm','danger',tr('Thunderstorm','ବଜ୍ରପାତ'),
            tr('Leave Open Fields. Shelter Inside A Solid Building.','ଖୋଲା ବିଲରୁ ବାହାରି ପକ୍କା ଘରେ ଆଶ୍ରୟ ନିଅନ୍ତୁ ।')]);
        if (c.wind_speed_10m>16.09344) tips.push(['wind','caution',tr('Wind Caution','ପବନ ପାଇଁ ସତର୍କତା'),
            tr('Avoid Spraying In Strong Winds. Check Wind At Field Level.','ଜୋର ପବନରେ ସିଞ୍ଚନ କରନ୍ତୁ ନାହିଁ । ବିଲରେ ପବନ ଯାଞ୍ଚ କରନ୍ତୁ ।')]);
        if (c.temperature_2m>=40) tips.push(['thermometer','caution',tr('High Heat','ଅଧିକ ଗରମ'),
            tr('Delay Heavy Work. Rest In Shade And Drink Water.','ଖରା କମିବା ପରେ କଷ୍ଟକର କାମ କରନ୍ତୁ । ଛାଇରେ ବିଶ୍ରାମ ନିଅନ୍ତୁ ଓ ପାଣି ପିଅନ୍ତୁ ।')]);
        const raining = ['light','rain','heavy'].includes(kind);
        if (kind!=='storm' && (raining || hour?.chance>=60)) {
            tips.push(['rain','wet',raining?tr('Rain','ବର୍ଷା'):tr('Rain Likely','ବର୍ଷା ସମ୍ଭାବନା'),
                kind==='heavy' ? tr('Check Drainage When Safe.','ନିରାପଦ ସମୟରେ ଜଳ ନିଷ୍କାସନ ଯାଞ୍ଚ କରନ୍ତୁ ।') :
                tr('Check Soil Moisture Before Irrigating.','ଜଳସେଚନ ପୂର୍ବରୁ ମାଟିର ଆର୍ଦ୍ରତା ଯାଞ୍ଚ କରନ୍ତୁ ।')]);
        }
        if (!tips.length) tips.push(['plant','general',tr('Field Check','କ୍ଷେତ ଯାଞ୍ଚ'),
            tr('Check Local Conditions Before Starting Fieldwork.','ଚାଷ କାମ ଆଗରୁ ସ୍ଥାନୀୟ ପାଣିପାଗ ଯାଞ୍ଚ କରନ୍ତୁ ।')]);
        return tips;
    }

    function currentPanel(report) {
        const {id,c,hour} = report;
        const district = districtName(districts.find(d=>d.id===id));
        const [,,,en,or] = towns[id];
        const locationName = en?tr(en,or):district;
        const sky = condition(c.weather_code,c.is_day);
        const stats = [
            ['thermometer',tr('Feels Like','ଅନୁଭୂତ ତାପମାତ୍ରା'),digits(c.apparent_temperature)+'°C'],
            ['drop',tr('Humidity','ଆର୍ଦ୍ରତା'),percent(c.relative_humidity_2m)],
            ['wind',tr('Wind Speed','ପବନର ବେଗ'),digits(c.wind_speed_10m)+tr(' km/h',' କିମି/ଘଣ୍ଟା')],
            ['rain',tr('Rain Chance','ବର୍ଷା ସମ୍ଭାବନା'),percent(hour?.chance)]
        ];
        return `<article class="wx-current">
            <h3>${district} · ${tr('Current Weather','ବର୍ତ୍ତମାନର ପାଣିପାଗ')}</h3>
            <p>${tr('Estimate For District Headquarters','ଜିଲ୍ଲା ମୁଖ୍ୟାଳୟ ପାଇଁ ଆକଳନ')} · ${locationName}</p>
            <div class="wx-now"><div><strong>${digits(c.temperature_2m)}<span>°C</span></strong>
                <b>${sky.label}</b></div>${illustration(sky.kind,c.is_day)}</div>
            <dl>${stats.map(([name,label,value])=>`<div><dt>${icon(name)}${label}</dt>
                <dd>${value}</dd>${name==='rain'&&hour?'<dd class="wx-period">'+digits(hour.period)+' IST</dd>':''}</div>`).join('')}</dl>
            <p class="wx-time">${tr('Last Updated','ଶେଷ ଅଦ୍ୟତନ')} · <time datetime="${c.time}+05:30">${dateLabel(c.time,true)} · ${digits(c.time.slice(11))} IST</time></p>
        </article>`;
    }

    function alerts(report,stale) {
        const list = stale ? [['plant','caution',tr('Outdated Data','ପୁରୁଣା ତଥ୍ୟ'),
            tr('Refresh To Check Current Conditions.','ବର୍ତ୍ତମାନର ପାଣିପାଗ ପାଇଁ ତଥ୍ୟ ତାଜା କରନ୍ତୁ ।')]] : suggestions(report);
        return `<aside class="wx-alerts"><h3>${tr('Farming Alerts','ଚାଷ ପାଇଁ ସତର୍କତା')}</h3>
            <p>${tr('Automated Suggestions Only','କେବଳ ସ୍ୱୟଂଚାଳିତ ପରାମର୍ଶ')}</p>
            <ul>${list.map(([name,type,title,text])=>`<li class="wx-${type}">${icon(name)}<div><b>${title}</b><p>${text}</p></div></li>`).join('')}</ul>
            <a href="https://mausam.imd.gov.in/bhubaneswar/" target="_blank" rel="noopener noreferrer">${tr('Official IMD Warnings ↗','IMD ର ସରକାରୀ ସତର୍କ ସୂଚନା ↗')}</a>
        </aside>`;
    }

    function forecast(days) {
        const names = tr('Sunday Monday Tuesday Wednesday Thursday Friday Saturday',
            'ରବିବାର ସୋମବାର ମଙ୍ଗଳବାର ବୁଧବାର ଗୁରୁବାର ଶୁକ୍ରବାର ଶନିବାର').split(' ');
        return `<section class="wx-outlook"><h3>${tr('Five-Day Forecast','ପାଞ୍ଚ ଦିନର ପୂର୍ବାନୁମାନ')}</h3>
            <p>${tr('High / Low · Highest Hourly Rain Chance · IST','ସର୍ବାଧିକ / ସର୍ବନିମ୍ନ · ଘଣ୍ଟା ଅନୁସାରେ ସର୍ବାଧିକ ବର୍ଷା ସମ୍ଭାବନା · IST')}</p>
            <ol>${days.map(({date,day,max,min,code,chance})=>{
                const sky = condition(code,true);
                return `<li><b>${names[day]}</b><time datetime="${date}">${dateLabel(date)}</time>
                    <div role="img" aria-label="${sky.label}" title="${sky.label}">${illustration(sky.kind)}</div>
                    <strong>${digits(max)}° <span>/ ${digits(min)}°</span></strong>
                    <small>${icon('rain')} <span class="wx-sr">${tr('Rain Chance','ବର୍ଷା ସମ୍ଭାବନା')}</span>${percent(chance)}</small></li>`;
            }).join('')}</ol></section>`;
    }
    function credits(id) {
        return `<p class="wx-credit">${tr('Weather Data','ପାଣିପାଗ ତଥ୍ୟ')} · <a href="https://open-meteo.com/">Open-Meteo</a>
            · ${tr('Town Coordinates','ସହରର ସ୍ଥାନାଙ୍କ')} · <a href="https://www.geonames.org/${towns[id][2]}/">GeoNames</a>
            · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
            · ${tr('Localised And Illustrated By Mo Krushi','ସ୍ଥାନୀୟ ଭାଷା ଓ ଚିତ୍ର ପ୍ରସ୍ତୁତି ମୋ କୃଷି')}</p>`;
    }

    const cache = new Map();
    let active = '', request = null, timer, failed = false;
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
        for (const entry of entries) entry.target.classList.toggle('wx-away',!entry.isIntersecting);
    }) : null;
    const stale = report => Date.now()-report.start>2*interval;
    function render() {
        const report = cache.get(active);
        const outdated = report && (failed || stale(report));
        observer?.disconnect();
        node('empty').hidden = Boolean(active);
        results.hidden = !report;
        refresh.disabled = !active || Boolean(request) || !endpoint;
        node('reset').disabled = !active;
        results.setAttribute('aria-busy',String(Boolean(request)));
        status.classList.toggle('wx-busy',Boolean(request && report));
        status.replaceChildren();
        if (!active) {
            results.replaceChildren();
        } else if (!endpoint) {
            status.innerHTML = illustration('cloud')+tr('Weather Service Requires Activation.','ପାଣିପାଗ ସେବା ସକ୍ରିୟ କରିବା ଆବଶ୍ୟକ ।');
        } else if (request) {
            status.innerHTML = illustration('cloud')+(outdated ? tr('Outdated · Updating…','ପୁରୁଣା ତଥ୍ୟ · ତାଜା ହେଉଛି…') : tr('Updating Weather…','ପାଣିପାଗ ତଥ୍ୟ ଆସୁଛି…'));
        } else if (failed || outdated) {
            status.innerHTML = (report?'':illustration('cloud'))+
                (report?tr('Outdated Forecast · Check Before Use','ପୁରୁଣା ପୂର୍ବାନୁମାନ · ବ୍ୟବହାର ପୂର୍ବରୁ ଯାଞ୍ଚ କରନ୍ତୁ ।'):
                    tr('Weather Unavailable','ପାଣିପାଗ ତଥ୍ୟ ମିଳିଲା ନାହିଁ ।'))+
                '<button type="button" data-retry>'+tr('Retry','ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ')+'</button>';
        }
        if (report) {
            const key = [active,report.received,odia(),outdated].join('/');
            if (results.dataset.key!==key) {
                results.dataset.key = key;
                results.innerHTML = '<div class="wx-pair">'+currentPanel(report)+alerts(report,outdated)+'</div>'+
                forecast(report.days)+credits(report.id);
            }
        } else {
            delete results.dataset.key;
            results.replaceChildren();
        }
        weather.querySelectorAll('.wx-art,.wx-landscape,.wx-current dl').forEach(el=>observer?.observe(el));
    }
    function schedule(wait) {
        clearTimeout(timer);
        if (active && !document.hidden && endpoint) timer = setTimeout(()=>load(true),wait);
    }
    function stop() {
        clearTimeout(timer);
        request?.abort();
        request = null;
    }
    async function load(force=false) {
        if (request || document.hidden || !active || !endpoint) return render();
        const id = active;
        const cached = cache.get(id);
        const wait = cached && interval-(Date.now()-cached.received);
        if (!force && cached && wait>0 && !failed && !stale(cached)) {
            render();
            schedule(wait);
            return;
        }
        clearTimeout(timer);
        const controller = new AbortController();
        request = controller;
        const timeout = setTimeout(()=>controller.abort(),12000);
        render();
        try {
            const response = await fetch(forecastURL(id),{signal:controller.signal,cache:'no-store',credentials:'omit'});
            if (!response.ok) throw Error('Weather Service');
            const data = await response.json();
            if (request!==controller || active!==id) return;
            const report = parseForecast(data,id);
            if (report.start>Date.now()+interval || stale(report)) throw Error('Weather Timestamp');
            cache.set(id,report);
            failed = false;
        } catch {
            if (request===controller) {
                failed = true;
                if (cached) cached.failed = true;
            }
        } finally {
            clearTimeout(timeout);
            if (request===controller) {
                request = null;
                render();
                schedule(interval);
            }
        }
    }
    function select(id) {
        stop();
        active = picker.value = id;
        failed = Boolean(cache.get(id)?.failed);
        load();
    }
    function translate() {
        picker.replaceChildren(new Option(tr('Select Your District','ଆପଣଙ୍କ ଜିଲ୍ଲା ବାଛନ୍ତୁ'),''),
            ...districts.map(d=>new Option(districtName(d),d.id)));
        picker.value = active;
        render();
    }
    function visibility() {
        weather.classList.toggle('wx-paused',document.hidden);
        if (document.hidden) stop();
        else load();
    }
    picker.addEventListener('change',()=>select(picker.value));
    refresh.addEventListener('click',()=>load(true));
    node('reset').addEventListener('click',()=>select(''));
    status.addEventListener('click',e=>{ if (e.target.closest('[data-retry]')) load(true); });
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',stop);
    window.addEventListener('pageshow',event=>{ if (event.persisted) visibility(); });
    new MutationObserver(translate).observe(document.documentElement,{attributeFilter:['lang']});
    translate();
})();
