(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.KrushiShatiEngine = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const DISTRICT_ALIASES = {
        angul: ['angul', 'anugul', 'anugola', 'ଅନୁଗୋଳ', 'ଅନୁଗୁଳ'],
        balangir: ['balangir', 'bolangir', 'ବଲାଙ୍ଗୀର', 'ବଲାଙ୍ଗିର'],
        balasore: ['balasore', 'baleswar', 'balesore', 'ବାଲେଶ୍ୱର', 'ବାଲେଶ୍ଵର'],
        bargarh: ['bargarh', 'baragarh', 'ବରଗଡ଼', 'ବରଗଡ'],
        bhadrak: ['bhadrak', 'ଭଦ୍ରକ'],
        boudh: ['boudh', 'baudh', 'baud', 'ବୌଦ୍ଧ'],
        cuttack: ['cuttack', 'katak', 'kataka', 'କଟକ'],
        deogarh: ['deogarh', 'debagarh', 'devgarh', 'ଦେବଗଡ଼', 'ଦେବଗଡ'],
        dhenkanal: ['dhenkanal', 'ଢେଙ୍କାନାଳ'],
        gajapati: ['gajapati', 'ଗଜପତି'],
        ganjam: ['ganjam', 'ଗଞ୍ଜାମ'],
        jagatsinghpur: ['jagatsinghpur', 'jagatsingpur', 'ଜଗତସିଂହପୁର'],
        jajpur: ['jajpur', 'ଯାଜପୁର'],
        jharsuguda: ['jharsuguda', 'ଝାରସୁଗୁଡ଼ା', 'ଝାରସୁଗୁଡା'],
        kalahandi: ['kalahandi', 'କଳାହାଣ୍ଡି'],
        kandhamal: ['kandhamal', 'phulbani', 'କନ୍ଧମାଳ'],
        kendrapara: ['kendrapara', 'kendrapada', 'କେନ୍ଦ୍ରାପଡ଼ା', 'କେନ୍ଦ୍ରାପଡା'],
        kendujhar: ['kendujhar', 'keonjhar', 'କେନ୍ଦୁଝର'],
        khordha: ['khordha', 'khurda', 'ଖୋର୍ଦ୍ଧା', 'ଖୋର୍ଧା'],
        koraput: ['koraput', 'jayapur', 'jeypore', 'କୋରାପୁଟ', 'ଜୟପୁର'],
        malkangiri: ['malkangiri', 'ମାଲକାନଗିରି'],
        mayurbhanj: ['mayurbhanj', 'mayurbhanja', 'ମୟୂରଭଞ୍ଜ'],
        nabarangpur: ['nabarangpur', 'nawarangpur', 'nawrangpur', 'nowrangpur', 'ନବରଙ୍ଗପୁର'],
        nayagarh: ['nayagarh', 'ନୟାଗଡ଼', 'ନୟାଗଡ'],
        nuapada: ['nuapada', 'nuapara', 'ନୂଆପଡ଼ା', 'ନୂଆପଡା'],
        puri: ['puri', 'ପୁରୀ', 'ପୁରି'],
        rayagada: ['rayagada', 'rayagadha', 'ରାୟଗଡ଼ା', 'ରାୟଗଡା'],
        sambalpur: ['sambalpur', 'ସମ୍ବଲପୁର'],
        subarnapur: ['subarnapur', 'sonepur', 'sonpur', 'ସୁବର୍ଣ୍ଣପୁର'],
        sundargarh: ['sundargarh', 'sundergarh', 'ସୁନ୍ଦରଗଡ଼', 'ସୁନ୍ଦରଗଡ']
    };

    const CROP_LABELS = {
        paddy: { en: 'Paddy', or: 'ଧାନ' },
        green: { en: 'Green Gram', or: 'ମୁଗ' },
        ground: { en: 'Groundnut', or: 'ଚିନାବାଦାମ' },
        sugarcane: { en: 'Sugarcane', or: 'ଆଖୁ' },
        tomato: { en: 'Tomato', or: 'ବିଲାତି ବାଇଗଣ' },
        cotton: { en: 'Cotton', or: 'କପା' },
        maize: { en: 'Maize', or: 'ମକା' }
    };

    const STOP_WORDS = new Set([
        'want','know','get','buy','provide','use','more','it','this','that','kemiti','kana','karibi','mo','pain','bhala','ମୁଁ','ପାଇଁ','ବିଷୟରେ',
        'the', 'is', 'are', 'am', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or',
        'do', 'does', 'did', 'can', 'i', 'me', 'my', 'you', 'your', 'we', 'our', 'what', 'which',
        'how', 'where', 'when', 'who', 'why', 'tell', 'about', 'please', 'hi', 'hello', 'hey',
        'କଣ', 'କି', 'କିପରି', 'କେଉଁ', 'କେତେ', 'ଅଛି', 'ଏବଂ', 'ଓ', 'ମୋ', 'ଆମ'
    ]);

    // Accept the previous name in searches and refresh saved assistant copy.
    function currentBrand(text) {
        return typeof text === 'string' ? text
            .replace(/\bama[\s-]+krushi\b/gi, 'Mo Krushi')
            .replace(/ଆମ\s*କୃଷି/g, 'ମୋ କୃଷି') : text;
    }

    function normalizeText(text) {
        if (!text || typeof text !== 'string') return '';
        return currentBrand(text)
            .normalize('NFC').replace(/[\u200b-\u200d\ufeff]/g, '')
            .replace(/[୦-୯]/g, c => String(c.charCodeAt(0)-0xB66))
            .toLowerCase()
            .replace(/\b(advisry|advisori|advisoryy|adivsory)\b/g, 'advisory')
            .replace(/\b(scheems|schems)\b/g, 'schemes')
            .replace(/\b(soill|siol|soiil)\b/g, 'soil')
            .replace(/\b(weathr|wether|wheather)\b/g, 'weather')
            .replace(/\b(parikhya|pariksha|parikhsha)\b/g, 'parikshya')
            .replace(/\b(kemti|kemiti)\b/g, 'kemiti')
            .replace(/\b(kouthi|kouthire|kothi)\b/g, 'kouthi')
            .replace(/\b(statistcs|statstics|statisics|stastics)\b/g, 'statistics')
            .replace(/\b(membrs?|mebers?|membes?)\b/g, 'members')
            .replace(/\b(bloks?|blcks?)\b/g, 'blocks')
            .replace(/\b(korapoot|korput)\b/g, 'koraput')
            .replace(/\b(ganjm)\b/g, 'ganjam')
            .replace(/\b(raygada|rayagadha)\b/g, 'rayagada')
            .replace(/\b(mayurbhanjh)\b/g, 'mayurbhanj')
            .replace(/[^\p{L}\p{M}\p{N}\s+-]/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function tokenize(text) {
        const norm = normalizeText(text);
        if (!norm) return [];
        return norm.split(' ').filter(t => t.length > 1 && !STOP_WORDS.has(t));
    }

    function hasOdiaScript(text) {
        return /[\u0B00-\u0B7F]/.test(text || '');
    }

    function levenshtein(a, b) {
        if (a === b) return 0;
        if (!a.length) return b.length;
        if (!b.length) return a.length;
        if (Math.abs(a.length - b.length) > 2) return 99;
        const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
        for (let j = 0; j <= b.length; j++) dp[0][j] = j;
        for (let i = 1; i <= a.length; i++) {
            for (let j = 1; j <= b.length; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                dp[i][j] = Math.min(
                    dp[i - 1][j] + 1,
                    dp[i][j - 1] + 1,
                    dp[i - 1][j - 1] + cost
                );
            }
        }
        return dp[a.length][b.length];
    }

    function fuzzyTokenMatch(a, b) {
        if (a === b) return 1;
        if (a.length < 5 || b.length < 5) return 0;
        const dist = levenshtein(a, b);
        const maxLen = Math.max(a.length, b.length);
        if (dist === 1 && maxLen >= 7) return 0.75;
        if (dist === 1) return 0.55;
        if (maxLen >= 8 && dist === 2) return 0.55;
        return 0;
    }

    function formatTitleCaseDistrict(id) {
        if (id === 'kendujhar') return 'Kendujhar (Keonjhar)';
        return id.charAt(0).toUpperCase() + id.slice(1);
    }

    const routes = new Set([
        'product.html','drone-product.html','soil-product.html',
        'drone-product.html#explore-title','soil-product.html#soil-explore-title',
        'home.html','home.html#odisha-map','about.html','features.html','contact.html','farming-data.html','news.html',
        'weather-updates.html','government-schemes.html','crop-advisory.html','soil-health-tips.html',
        'equipment-rental.html','pesticide-marketplace.html','crop-advisory.html#analysis',
        'crop-advisory.html#smart-picks','soil-health-tips.html#soil-test',
        'assets/documents/privacy-policy.pdf','assets/documents/terms-and-conditions.pdf',
        'https://wa.me/919438754108','https://www.google.com/maps/place/Software+Technology+Park+of+India+(STPI),+Jeypore/@18.8837177,82.5626579,17z/data=!3m1!4b1!4m6!3m5!1s0x3a3aed005235860b:0x3226c86b491de4!8m2!3d18.8837177!4d82.5626579!16s%2Fg%2F11x6fbp4sr'
    ]);
    const safeRoute = url => routes.has(url);
    function languagePrompt(site) {
        return site === 'or' ? {
            text:'ନମସ୍କାର! ମୁଁ କୃଷି ସାଥୀ । ଦୟାକରି ଆପଣଙ୍କ ପସନ୍ଦର ଭାଷା ବାଛନ୍ତୁ ।',
            options:['or','en']
        } : {
            text:'Namaskar! I Am Krushi-Shati. Please Select Your Preferred Language.',
            options:['en','or']
        };
    }

    function actionsFor(reply, lang) {
        const id = reply.matchedId || '';
        const action = (link,en,or) => ({link,linkLabel:lang==='or'?or:en});
        if (id.includes('soil-')) return [
            action('soil-health-tips.html','Explore Soil Health Tips','ମାଟି ସ୍ୱାସ୍ଥ୍ୟ ପରାମର୍ଶ'),
            action('soil-health-tips.html#soil-test','Book A Soil Test','ମାଟି ପରୀକ୍ଷା ପାଇଁ ବୁକ୍ କରନ୍ତୁ')
        ];
        if (reply.link==='crop-advisory.html' && id!=='ks-market-prices') return [
            action('crop-advisory.html#smart-picks','Open Smart Picks','ସ୍ମାର୍ଟ ପିକ୍ସ ଖୋଲନ୍ତୁ'),
            action('crop-advisory.html#analysis','Open Crop Analysis','ଫସଲ ବିଶ୍ଳେଷଣ ଖୋଲନ୍ତୁ')
        ];
        if (reply.link==='contact.html' && id) return [
            action('contact.html','Contact Our Team','ଯୋଗାଯୋଗ କରନ୍ତୁ'),
            action('https://wa.me/919438754108','Chat On WhatsApp','ହ୍ୱାଟ୍ସଆପ୍‌ରେ କଥା ହୁଅନ୍ତୁ'),
            action('https://www.google.com/maps/place/Software+Technology+Park+of+India+(STPI),+Jeypore/@18.8837177,82.5626579,17z/data=!3m1!4b1!4m6!3m5!1s0x3a3aed005235860b:0x3226c86b491de4!8m2!3d18.8837177!4d82.5626579!16s%2Fg%2F11x6fbp4sr','Get Directions','ରାସ୍ତା ଦେଖନ୍ତୁ')
        ];
        if (reply.link==='farming-data.html') return [action(reply.link,'View District Information','ଜିଲ୍ଲାର ତଥ୍ୟ ଦେଖନ୍ତୁ')];
        if (reply.link==='home.html#odisha-map') return [action(reply.link,'View Odisha District Map','ଓଡ଼ିଶା ଜିଲ୍ଲା ମାନଚିତ୍ର ଦେଖନ୍ତୁ')];
        if (reply.link==='weather-updates.html') return [action(reply.link,'Check Weather','ପାଣିପାଗ ଦେଖନ୍ତୁ')];
        if (reply.link==='government-schemes.html') return [action(reply.link,'Explore Schemes','ଯୋଜନା ଦେଖନ୍ତୁ')];
        if (id==='ks-legal-privacy-terms') return [
            action('assets/documents/privacy-policy.pdf','Privacy Policy','ଗୋପନୀୟତା ନୀତି'),
            action('assets/documents/terms-and-conditions.pdf','Terms And Conditions','ନିୟମ ଓ ସର୍ତ୍ତାବଳୀ')
        ];
        return safeRoute(reply.link) ? [action(reply.link,reply.linkLabel,reply.linkLabel)] : [];
    }

    const cropAliases = {
        paddy:'paddy|rice|dhana|dhan|ଧାନ', green:'green gram|moong|mung|muga|ମୁଗ',
        ground:'groundnut|peanut|chinabadam|ଚିନାବାଦାମ', cotton:'cotton|kapa|କପା',
        sugarcane:'sugarcane|akhu|ଆଖୁ', tomato:'tomato|bilati baigana|ବିଲାତି ବାଇଗଣ',
        maize:'maize|corn|maka|ମକା', ragi:'ragi|mandia|ମାଣ୍ଡିଆ'
    };
    const seasonAliases = {kharif:'kharif|khariph|monsoon|ଖରିଫ',rabi:'rabi|winter|ରବି',zaid:'zaid|summer|ଗ୍ରୀଷ୍ମ'};
    const entity = (norm, aliases) => Object.keys(aliases).find(key =>
        aliases[key].split('|').some(word => (' '+norm+' ').includes(' '+word+' ')));
    const monthNames = 'January February March April May June July August September October November December'.split(' ');
    const monthOr = 'ଜାନୁଆରୀ ଫେବୃଆରୀ ମାର୍ଚ୍ଚ ଏପ୍ରିଲ ମେ ଜୁନ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର'.split(' ');

    // Stable choice IDs keep the conversation independent of translated button text.
    const topics = {
        about:['About Mo Krushi','ମୋ କୃଷି ବିଷୟରେ',[
            ['platform-overview','What Is Mo Krushi?','ମୋ କୃଷି କଣ?'],
            ['mission-vision','Mission And Vision','ଲକ୍ଷ୍ୟ ଓ ଦୃଷ୍ଟିକୋଣ'],
            ['navigation-language','Change Language','ଭାଷା ବଦଳାନ୍ତୁ']]],
        products:['Our Products','ଆମ ଉତ୍ପାଦ',[
            ['drone','Mo Krushi Drone','ମୋ କୃଷି ଡ୍ରୋନ୍'],
            ['device','IoT Based Mo Krushi Soil Testing Device','IoT ଆଧାରିତ ମୋ କୃଷି ମାଟି ପରୀକ୍ଷା ଯନ୍ତ୍ର'],
            ['compare','Compare Our Products','ଉତ୍ପାଦ ଦୁଇଟିର ତୁଳନା']]],
        booking:['Book A Soil Test','ମାଟି ପରୀକ୍ଷା ବୁକ୍ କରନ୍ତୁ',[
            ['soil-testing','How To Request A Test','ପରୀକ୍ଷା ଅନୁରୋଧ କିପରି କରିବି?'],
            ['soil-booking-status','Is My Booking Confirmed?','ବୁକିଂ ନିଶ୍ଚିତ ହୋଇଛି କି?'],
            ['soil-health-tips','Explore Soil Health Tips','ମାଟି ସ୍ୱାସ୍ଥ୍ୟ ଟିପ୍ସ']]],
        crop:['🌾 Crop Advisory','🌾 ଫସଲ ପରାମର୍ଶ',[
            ['smart-picks','Recommend Suitable Crops','ଉପଯୁକ୍ତ ଫସଲ ବାଛନ୍ତୁ'],
            ['crop-analysis','Analyze A Specific Crop','ନିର୍ଦ୍ଦିଷ୍ଟ ଫସଲ ବିଶ୍ଳେଷଣ'],
            ['estimate','Expected Crop Yield','ଆନୁମାନିକ ଅମଳ'],
            ['budget','Cultivation Cost & Profit','ଚାଷ ଖର୍ଚ୍ଚ ଓ ଲାଭ'],
            ['crop-advisory','Explore Crop Advisory','ଫସଲ ପରାମର୍ଶ ଦେଖନ୍ତୁ']]],
        weather:['🌦️ Weather Updates','🌦️ ପାଣିପାଗ ସୂଚନା',[
            ['weather-updates','Check District Weather','ଜିଲ୍ଲାର ପାଣିପାଗ ଦେଖନ୍ତୁ'],
            ['rain','Rainfall Information','ବର୍ଷା ତଥ୍ୟ'],
            ['forecast','Weather Forecast','ପାଣିପାଗ ପୂର୍ବାନୁମାନ'],
            ['alerts','Farming Weather Advice','ଚାଷ ପାଇଁ ପାଣିପାଗ ପରାମର୍ଶ']]],
        soil:['🌱 Soil Health Tips','🌱 ମାଟି ସ୍ୱାସ୍ଥ୍ୟ ଟିପ୍ସ',[
            ['soil-inputs','Understand My Soil','ମୋ ମାଟି ବିଷୟରେ ଜାଣିବି'],
            ['soil-fit','Suitable Crops For My Soil','ମୋ ମାଟି ପାଇଁ ଉପଯୁକ୍ତ ଫସଲ'],
            ['soil-improve','Improve Soil Health','ମାଟିର ଗୁଣ ସୁଧାରନ୍ତୁ'],
            ['soil-testing','Book A Soil Test','ମାଟି ପରୀକ୍ଷା ପାଇଁ ବୁକ୍ କରନ୍ତୁ'],
            ['soil-health-tips','Explore Soil Health Tips','ମାଟି ସ୍ୱାସ୍ଥ୍ୟ ପରାମର୍ଶ']]],
        schemes:['📋 Government Schemes','📋 ସରକାରୀ ଯୋଜନା',[
            ['finance','Financial Assistance','ଆର୍ଥିକ ସହାୟତା'],
            ['pmfby','Crop Insurance','ଫସଲ ବୀମା'],
            ['odisha-farm-mechanization','Agricultural Equipment Assistance','କୃଷି ଯନ୍ତ୍ରପାତି ସହାୟତା'],
            ['mission-shakti','Women Farmer Support','ମହିଳା ଚାଷୀ ସହାୟତା'],
            ['government-schemes','Explore All Schemes','ସମସ୍ତ ଯୋଜନା ଦେଖନ୍ତୁ']]],
        data:['📊 Farming Data','📊 ଚାଷ ତଥ୍ୟ',[
            ['district','District Farming Information','ଜିଲ୍ଲାର ଚାଷ ତଥ୍ୟ'],
            ['history','Historical Rainfall','ପୂର୍ବ ବର୍ଷର ବର୍ଷା'],
            ['irrigation','Irrigation Information','ଜଳସେଚନ ତଥ୍ୟ'],
            ['calendar','Seasonal Crop Calendar','ଋତୁଭିତ୍ତିକ ଫସଲ ପଞ୍ଜିକା'],
            ['area','Agricultural Land Information','ଚାଷ ଜମି ତଥ୍ୟ']]],
        'agri-stats':['📊 Agricultural Statistics','📊 କୃଷି ପରିସଂଖ୍ୟାନ',[
            ['stats-overall','Odisha Overall Statistics','ଓଡ଼ିଶାର ସମୁଦାୟ ପରିସଂଖ୍ୟାନ'],
            ['stats-district','District-Wise Statistics','ଜିଲ୍ଲାଭିତ୍ତିକ ପରିସଂଖ୍ୟାନ'],
            ['stats-members','Farmer Membership','ଚାଷୀ ସଦସ୍ୟ ସଂଖ୍ୟା'],
            ['stats-blocks','Block Coverage','ଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍ ସଂଖ୍ୟା'],
            ['stats-compare','District Comparison','ଜିଲ୍ଲା ତୁଳନା']]],
        news:['📰 AgroToday News','📰 AgroToday ସମ୍ବାଦ',[
            ['agrotoday-news','About AgroToday','AgroToday ବିଷୟରେ'],
            ['article','Agricultural News','କୃଷି ସମ୍ବାଦ'],
            ['read','Explore News','ସମ୍ବାଦ ଦେଖନ୍ତୁ']]],
        upcoming:['🚜 Upcoming Services','🚜 ଆଗାମୀ ସେବା',[
            ['pesticide-marketplace','Pesticide Marketplace','କୀଟନାଶକ ବଜାର'],
            ['equipment-rental','Equipment Rental','କୃଷି ଯନ୍ତ୍ର ଭଡ଼ା'],
            ['tools','Service Availability','ସେବା ଉପଲବ୍ଧତା']]],
        contact:['📞 Contact Our Team','📞 ଯୋଗାଯୋଗ ଓ ସହାୟତା',[
            ['contact-team','Contact Mo Krushi','ମୋ କୃଷି ସହ ଯୋଗାଯୋଗ'],
            ['whatsapp-support','WhatsApp Support','ହ୍ୱାଟ୍ସଆପ୍ ସହାୟତା'],
            ['office-address','Office Location','କାର୍ଯ୍ୟାଳୟ ଠିକଣା'],
            ['company-swiftrise','About Our Company','ଆମ କମ୍ପାନୀ ବିଷୟରେ'],
            ['lab','Visit Our Farming Lab','ଆମର କୃଷି ଲ୍ୟାବ୍ ଦେଖନ୍ତୁ']]]
    };
    const cropChoices = [
        ['growing','Suitable Growing Season','ଉପଯୁକ୍ତ ଚାଷ ଋତୁ'],
        ['soil-range','Soil Requirements','ମାଟି ଆବଶ୍ୟକତା'],
        ['estimate','Expected Yield','ଆନୁମାନିକ ଅମଳ'],
        ['expense','Cultivation Cost','ଚାଷ ଖର୍ଚ୍ଚ'],
        ['profit','Estimated Profit','ଆନୁମାନିକ ଲାଭ']
    ];
    function menu(id,lang) {
        const or = lang==='or';
        if (id==='main') return {
            text:or?'ନିଶ୍ଚୟ! ତଳୁ ଏକ ବିଷୟ ବାଛନ୍ତୁ କିମ୍ବା ନିଜ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ । ମୁଁ ଆପଣଙ୍କୁ ସାହାଯ୍ୟ କରିବାକୁ ଏଠାରେ ଅଛି ।':
                'Of Course! Please Select A Topic Below Or Type Your Own Question. I Am Here To Help You.',
            choices:Object.entries(topics).map(([key,v])=>[key,v[or?1:0]])
        };
        if (!Object.hasOwn(topics,id)) return null;
        const result={text:topics[id][or?1:0],choices:topics[id][2].map(([key,en,od])=>[key,or?od:en])};
        if (id==='products') {
            result.text=or?'ମୋ କୃଷିର କୃଷି ପ୍ରଯୁକ୍ତି ବିଷୟରେ ଜାଣନ୍ତୁ । କେଉଁ ଉତ୍ପାଦ ବିଷୟରେ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି?':
                "Explore Mo Krushi's Agricultural Technology. Which Product Would You Like To Know About?";
            result.actions=[{link:'product.html',linkLabel:or?'ସବୁ ଉତ୍ପାଦ ଦେଖନ୍ତୁ':'Explore All Products'},
                {link:'contact.html',linkLabel:or?'ଆମ ଦଳ ସହ ଯୋଗାଯୋଗ କରନ୍ତୁ':'Contact Our Team'}];
        }
        if (id==='booking') {
            result.text=or?'ଏହା କେବଳ ପୂର୍ବାବଲୋକନ । ବୁକିଂ ନିଶ୍ଚିତ ହୁଏନାହିଁ ।':'This request form is a preview. It does not confirm a booking.';
            result.actions=actionsFor({matchedId:'ks-soil-testing'},lang).slice(1);
        }
        return result;
    }
    function finishChat(history,lang,text) {
        if (history.at(-1)?.ended) return;
        history.push({role:'bot',lang,text,ended:true});
    }

    function createEngine(data) {
        const knowledge = data?.knowledge || { records: [] };
        const records = Array.isArray(knowledge.records) ? knowledge.records.filter(r => r?.id && r.answerEn && r.answerOr) : [];
        const districtStats = data?.districtStats || null;
        const agriStats = data?.agriStats && typeof data.agriStats === 'object' ? data.agriStats : null;
        const rainfallData = data?.rainfallData || null;
        const schemesData = data?.schemesData || null;

        const state = {
            crop: null, season: null, year: null, month: -1, intent: null, agriMetric: null, lastTopicId: null,
            lastCategory: null,
            lastDistrict: null,
            lastPageLink: null,
            lastPageLabelEn: null,
            lastPageLabelOr: null
        };

        function resetContext() {
            desk = {};
            chosen = null;
            state.crop = state.season = state.intent = state.year = state.agriMetric = null;
            state.month = -1;
            state.lastTopicId = null;
            state.lastCategory = null;
            state.lastDistrict = null;
            state.lastPageLink = null;
            state.lastPageLabelEn = null;
            state.lastPageLabelOr = null;
        }

        function resolveLang(query, uiLang) {
            if (chosen) return chosen;
            if (hasOdiaScript(query)) return 'or';
            return uiLang === 'or' ? 'or' : 'en';
        }

        function isGreeting(norm) {
            return /^(hi|hello|hey|namaskar|namaste|johar|good morning|good afternoon|good evening|ନମସ୍କାର|ଜୁହାର|ହାଏ|ହେଲୋ)$/.test(norm);
        }

        function isThanks(norm) {
            return /^(thanks|thank you|thankyou|dhanyabad|dhanyawad|ok thanks|bye|goodbye|ଧନ୍ୟବାଦ)$/.test(norm);
        }

        function isFollowUp(norm) {
            return /^(more|tell me more|details|more info|link|open link|where|how|why|and|next|yes|what about online|ଅଧିକ|ଅଧିକ କୁହନ୍ତୁ|ବିସ୍ତୃତ|ଲିଙ୍କ|ଲିଙ୍କ୍|କେଉଁଠି|କିପରି)$/.test(norm) ||
                norm.startsWith('tell me more') ||
                norm.startsWith('more about') ||
                norm.startsWith('how do i use it') ||
                norm.startsWith('can i book') ||
                norm.startsWith('ଏହାର ଲିଙ୍କ');
        }

        function detectDistricts(norm) {
            const hits = [];
            for (const [id, aliases] of Object.entries(DISTRICT_ALIASES)) {
                let best = -1;
                for (const alias of aliases) {
                    const na = normalizeText(alias);
                    if (!na) continue;
                    if (hasOdiaScript(alias)) {
                        const idx = norm.indexOf(na);
                        if (idx >= 0 && (best < 0 || idx < best)) best = idx;
                    } else {
                        const re = new RegExp('(?:^|\\s)(' + na.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=\\s|$)', 'i');
                        const m = re.exec(norm);
                        if (m && (best < 0 || m.index < best)) best = m.index;
                    }
                }
                if (best >= 0) hits.push({ id, index: best });
            }
            return hits.sort((a, b) => a.index - b.index).map(h => h.id);
        }

        function detectDistrict(norm) {
            return detectDistricts(norm)[0] || null;
        }

        const toOdiaDigits = str => String(str).replace(/\d/g, d => String.fromCharCode(0x0B66 + Number(d)));
        const formatStatNum = (n, lang) => {
            const grouped = Math.round(n).toLocaleString('en-IN');
            return lang === 'or' ? toOdiaDigits(grouped) : grouped;
        };
        const isValidStat = n => Number.isInteger(n) && n >= 0;
        const statDistrictName = (id, lang) => {
            const rec = agriStats?.districts?.[id];
            if (lang === 'or') return rec?.nameOr || DISTRICT_ALIASES[id]?.find(hasOdiaScript) || formatTitleCaseDistrict(id);
            return rec?.nameEn || formatTitleCaseDistrict(id);
        };
        const membershipNote = lang => lang === 'or'
            ? 'ସୂଚନା: ଏହି ସଂଖ୍ୟା ଚାଷୀ ସଦସ୍ୟ ପରିସଂଖ୍ୟାନକୁ ଦର୍ଶାଏ, ଏହା ମୋଟ ଚାଷୀ ଜନସଂଖ୍ୟା କିମ୍ବା ମୋ କୃଷିର ପଞ୍ଜୀକୃତ ବ୍ୟବହାରକାରୀଙ୍କ ସଂଖ୍ୟା ନୁହେଁ ।'
            : 'Note: These figures represent farmer membership statistics, not the total farmer population or Mo Krushi registered users.';
        const statsUnavailable = lang => lang === 'or'
            ? 'କୃଷି ପରିସଂଖ୍ୟାନ ବର୍ତ୍ତମାନ ଉପଲବ୍ଧ ନାହିଁ । ଦୟାକରି ପରେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ ।'
            : 'Agricultural statistics are currently unavailable. Please try again later.';

        function makeAgriReply(matchedId, text, lang, districtId = null, metric = 'overview') {
            state.intent = 'agri-stats';
            state.agriMetric = metric;
            if (districtId !== undefined) state.lastDistrict = districtId;
            state.lastTopicId = matchedId;
            state.lastCategory = 'agri-stats';
            state.lastPageLink = 'home.html#odisha-map';
            state.lastPageLabelEn = 'View Odisha District Map';
            state.lastPageLabelOr = 'ଓଡ଼ିଶା ଜିଲ୍ଲା ମାନଚିତ୍ର ଦେଖନ୍ତୁ';
            desk.topic = 'agri-stats';
            if (districtId) desk.district = districtId;
            return {
                type: 'answer',
                matchedId,
                confidence: 0.96,
                text,
                link: 'home.html#odisha-map',
                linkLabel: lang === 'or' ? state.lastPageLabelOr : state.lastPageLabelEn
            };
        }

        function agriStatsStatewide(lang, metric = 'overview') {
            const sw = agriStats?.statewide;
            if (!sw) return makeAgriReply('dataset-agri-stats-odisha', statsUnavailable(lang), lang, null, metric);
            const or = lang === 'or';
            const unavail = or ? 'ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ' : 'Data Unavailable';
            const val = v => (isValidStat(v) ? formatStatNum(v, lang) : unavail);
            let body;
            if (metric === 'members') {
                body = or
                    ? `ଓଡ଼ିଶାରେ ମୋଟ ଚାଷୀ ସଦସ୍ୟ\n\nମୋଟ ଚାଷୀ ସଦସ୍ୟ: ${val(sw.members)}\nଅନ୍ତର୍ଭୁକ୍ତ ଜିଲ୍ଲା: ${val(sw.districts)}\n\n${membershipNote(lang)}`
                    : `Odisha Farmer Membership\n\nTotal Farmer Members: ${val(sw.members)}\nDistricts Covered: ${val(sw.districts)}\n\n${membershipNote(lang)}`;
            } else if (metric === 'blocks') {
                body = or
                    ? `ଓଡ଼ିଶାରେ ଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍\n\nଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍: ${val(sw.blocks)}\nଅନ୍ତର୍ଭୁକ୍ତ ଜିଲ୍ଲା: ${val(sw.districts)}\n\n${membershipNote(lang)}`
                    : `Odisha Block Coverage\n\nBlocks Covered: ${val(sw.blocks)}\nDistricts Covered: ${val(sw.districts)}\n\n${membershipNote(lang)}`;
            } else {
                body = or
                    ? `ଓଡ଼ିଶାର କୃଷି ପରିସଂଖ୍ୟାନ\n\nମୋଟ ଚାଷୀ ସଦସ୍ୟ: ${val(sw.members)}\nଅନ୍ତର୍ଭୁକ୍ତ ଜିଲ୍ଲା: ${val(sw.districts)}\nଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍: ${val(sw.blocks)}\n\n${membershipNote(lang)}`
                    : `Odisha Agricultural Statistics\n\nTotal Farmer Members: ${val(sw.members)}\nDistricts Covered: ${val(sw.districts)}\nBlocks Covered: ${val(sw.blocks)}\n\n${membershipNote(lang)}`;
            }
            return makeAgriReply('dataset-agri-stats-odisha', body, lang, null, metric);
        }

        function agriStatsDistrict(id, lang, metric = 'overview') {
            const rec = agriStats?.districts?.[id];
            const name = statDistrictName(id, lang);
            if (!rec) return makeAgriReply('dataset-agri-stats-' + id, statsUnavailable(lang), lang, id, metric);
            const or = lang === 'or';
            const unavail = or ? 'ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ' : 'Data Unavailable';
            const val = v => (isValidStat(v) ? formatStatNum(v, lang) : unavail);
            let body;
            if (metric === 'members') {
                body = or
                    ? `${name} ଜିଲ୍ଲାର ଚାଷୀ ସଦସ୍ୟ\n\nଚାଷୀ ସଦସ୍ୟ: ${val(rec.members)}\n\n${membershipNote(lang)}`
                    : `${name} District Farmer Membership\n\nFarmer Members: ${val(rec.members)}\n\n${membershipNote(lang)}`;
            } else if (metric === 'blocks') {
                body = or
                    ? `${name} ଜିଲ୍ଲାର ବ୍ଲକ୍ କଭରେଜ୍\n\nଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍: ${val(rec.blocks)}\n\n${membershipNote(lang)}`
                    : `${name} District Block Coverage\n\nBlocks Covered: ${val(rec.blocks)}\n\n${membershipNote(lang)}`;
            } else if (metric === 'coverage') {
                body = or
                    ? `ହଁ, ${name} ଜିଲ୍ଲା ଅନ୍ତର୍ଭୁକ୍ତ ଅଛି ।\n\nଚାଷୀ ସଦସ୍ୟ: ${val(rec.members)}\nଅନ୍ତର୍ଭୁକ୍ତ ଜିଲ୍ଲା: ୧\nଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍: ${val(rec.blocks)}\n\n${membershipNote(lang)}`
                    : `Yes, ${name} district is covered.\n\nFarmer Members: ${val(rec.members)}\nDistricts Covered: 1\nBlocks Covered: ${val(rec.blocks)}\n\n${membershipNote(lang)}`;
            } else {
                body = or
                    ? `${name} ଜିଲ୍ଲାର କୃଷି ପରିସଂଖ୍ୟାନ\n\nଚାଷୀ ସଦସ୍ୟ: ${val(rec.members)}\nଅନ୍ତର୍ଭୁକ୍ତ ଜିଲ୍ଲା: ୧\nଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍: ${val(rec.blocks)}\n\n${membershipNote(lang)}`
                    : `${name} District Agricultural Statistics\n\nFarmer Members: ${val(rec.members)}\nDistricts Covered: 1\nBlocks Covered: ${val(rec.blocks)}\n\n${membershipNote(lang)}`;
            }
            return makeAgriReply('dataset-agri-stats-' + id, body, lang, id, metric);
        }

        function agriStatsCompare(idA, idB, lang) {
            const or = lang === 'or';
            if (idA === idB) return agriStatsDistrict(idA, lang, 'overview');
            const a = agriStats?.districts?.[idA];
            const b = agriStats?.districts?.[idB];
            if (!a || !b) return makeAgriReply('dataset-agri-stats-compare', statsUnavailable(lang), lang, undefined, 'compare');
            const nameA = statDistrictName(idA, lang);
            const nameB = statDistrictName(idB, lang);
            const unavail = or ? 'ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ' : 'Data Unavailable';
            const val = v => (isValidStat(v) ? formatStatNum(v, lang) : unavail);
            const lines = or
                ? [
                    `${nameA} ଏବଂ ${nameB} ଜିଲ୍ଲା ତୁଳନା`,
                    '',
                    `${nameA}: ଚାଷୀ ସଦସ୍ୟ ${val(a.members)} | ବ୍ଲକ୍ ${val(a.blocks)}`,
                    `${nameB}: ଚାଷୀ ସଦସ୍ୟ ${val(b.members)} | ବ୍ଲକ୍ ${val(b.blocks)}`
                ]
                : [
                    `${nameA} vs ${nameB} Agricultural Statistics`,
                    '',
                    `${nameA}: Farmer Members ${val(a.members)} | Blocks Covered ${val(a.blocks)}`,
                    `${nameB}: Farmer Members ${val(b.members)} | Blocks Covered ${val(b.blocks)}`
                ];
            if (isValidStat(a.members) && isValidStat(b.members)) {
                if (a.members === b.members) {
                    lines.push(or ? 'ଦୁଇଟି ଜିଲ୍ଲାରେ ଚାଷୀ ସଦସ୍ୟ ସଂଖ୍ୟା ସମାନ ଅଛି ।' : 'Both districts have the same farmer membership.');
                } else {
                    const higher = a.members > b.members ? nameA : nameB;
                    const diff = formatStatNum(Math.abs(a.members - b.members), lang);
                    lines.push(or
                        ? `${higher} ଜିଲ୍ଲାରେ ${diff} ଜଣ ଅଧିକ ଚାଷୀ ସଦସ୍ୟ ଅଛନ୍ତି ।`
                        : `${higher} has ${diff} more farmer members.`);
                }
            }
            if (isValidStat(a.blocks) && isValidStat(b.blocks)) {
                if (a.blocks === b.blocks) {
                    lines.push(or ? 'ଦୁଇଟି ଜିଲ୍ଲାରେ ଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍ ସଂଖ୍ୟା ସମାନ ଅଛି ।' : 'Both districts have the same number of blocks covered.');
                } else {
                    const higher = a.blocks > b.blocks ? nameA : nameB;
                    const diff = formatStatNum(Math.abs(a.blocks - b.blocks), lang);
                    lines.push(or
                        ? `${higher} ଜିଲ୍ଲାରେ ${diff}ଟି ଅଧିକ ବ୍ଲକ୍ ଅନ୍ତର୍ଭୁକ୍ତ ଅଛି ।`
                        : `${higher} covers ${diff} more blocks.`);
                }
            }
            lines.push('', membershipNote(lang));
            return makeAgriReply(`dataset-agri-stats-compare-${idA}-${idB}`, lines.join('\n'), lang, idA, 'compare');
        }

        function agriStatsRank(field, direction, lang) {
            const or = lang === 'or';
            const entries = Object.entries(agriStats?.districts || {}).filter(([, rec]) => isValidStat(rec?.[field]));
            if (!entries.length) return makeAgriReply('dataset-agri-stats-rank', statsUnavailable(lang), lang, undefined, field);
            const target = direction === 'max'
                ? Math.max(...entries.map(([, rec]) => rec[field]))
                : Math.min(...entries.map(([, rec]) => rec[field]));
            const winners = entries.filter(([, rec]) => rec[field] === target);
            const winnerNames = winners.map(([id]) => statDistrictName(id, lang)).join(or ? ' ଏବଂ ' : ' and ');
            const num = formatStatNum(target, lang);
            const text = field === 'blocks'
                ? (or
                    ? `${direction === 'max' ? 'ସର୍ବାଧିକ' : 'ସର୍ବନିମ୍ନ'} ଅନ୍ତର୍ଭୁକ୍ତ ବ୍ଲକ୍ ଥିବା ଜିଲ୍ଲା: ${winnerNames} (${num}ଟି ବ୍ଲକ୍) ।\n\n${membershipNote(lang)}`
                    : `District${winners.length > 1 ? 's' : ''} with the ${direction === 'max' ? 'most' : 'fewest'} blocks covered: ${winnerNames} (${num} blocks).\n\n${membershipNote(lang)}`)
                : (or
                    ? `${direction === 'max' ? 'ସର୍ବାଧିକ' : 'ସର୍ବନିମ୍ନ'} ଚାଷୀ ସଦସ୍ୟ ଥିବା ଜିଲ୍ଲା: ${winnerNames} (${num} ଜଣ ଚାଷୀ ସଦସ୍ୟ) ।\n\n${membershipNote(lang)}`
                    : `District${winners.length > 1 ? 's' : ''} with the ${direction === 'max' ? 'highest' : 'lowest'} farmer membership: ${winnerNames} (${num} farmer members).\n\n${membershipNote(lang)}`);
            return makeAgriReply(`dataset-agri-stats-${direction}-${field}`, text, lang, winners[0][0], field);
        }

        function lookupAgriStats(norm, lang) {
            if (!norm) return null;
            // Never intercept contact/office/product/crop/weather/soil/scheme/land-area queries.
            if (/\b(office|address|contact|whatsapp|phone|email|location|stpi|swiftrise|schemes?|pm[\s-]?kisan|cm[\s-]?kisan|kalia|pmfby|mission shakti|weather|forecast|rainfall|rain|barsha|barsa|soil|mati|mrutika|ph|mandi|market prices?|pests?|disease|pesticide|equipment|rental|news|agrotoday|net sown|gross cropped|irrigated area|cropping intensity|irrigation|water requirement|varieties|variety|calendar|sow|harvest|yield|productivity|cost|expense|profit|drone|sensor|probe|device)\b|ଠିକଣା|କାର୍ଯ୍ୟାଳୟ|ଯୋଗାଯୋଗ|ଫୋନ୍|ପାଣିପାଗ|ବର୍ଷା|ମାଟି|ମୃତ୍ତିକା|ଯୋଜନା|ମଣ୍ଡି|ପୋକ|ରୋଗ|କୀଟନାଶକ|ଯନ୍ତ୍ରପାତି|ସମ୍ବାଦ|ଜଳସେଚିତ|ଜଳସେଚନ|ନିଟ ବୁଣା|ମୋଟ ଫସଲ|ଫସଲ ସଘନତା|ଅମଳ|ଖର୍ଚ୍ଚ|ଲାଭ|କିସମ|ପଞ୍ଜିକା|ଡ୍ରୋନ|ପ୍ରୋବ/.test(norm)) {
                return null;
            }
            if (entity(norm, cropAliases) || entity(norm, seasonAliases)) return null;

            const found = detectDistricts(norm);
            const hasOdisha = /\b(odisha|odisa|state|statewide|overall|total)\b|ଓଡ଼ିଶା|ଓଡିଶା|ସମୁଦାୟ|ମୋଟ/.test(norm);
            const asksMembers = /\b(farmer members?|farmers? membership|members?|membership|how many farmers?)\b|ଚାଷୀ ସଦସ୍ୟ|କୃଷକ ସଦସ୍ୟ|ସଦସ୍ୟ|chasi sadasya|sadasya|kete chasi|kete sadasya/.test(norm);
            const asksBlocks = /\b(blocks?|block coverage|bloks?)\b|ବ୍ଲକ|ବ୍ଲକ୍|kete blok|kete block/.test(norm);
            const asksCoverage = /\b(covered|coverage|districts? covered)\b|ଅନ୍ତର୍ଭୁକ୍ତ|antarbhukta/.test(norm);
            const asksStats = /\b(agricultural statistics|agri stats|statistics|stats|overall|statewide|summary|parisankhyana|samudaya)\b|ପରିସଂଖ୍ୟାନ|ସମୁଦାୟ/.test(norm);
            const asksCompare = /\b(compare|comparison|versus|vs|difference|tulana|pharaka|parthakya)\b|ତୁଳନା|ପାର୍ଥକ୍ୟ/.test(norm);
            const asksHighest = /\b(highest|maximum|max|most|largest|biggest|top|sarbadhika)\b|ସର୍ବାଧିକ|ସବୁଠୁ ଅଧିକ|ସବୁଠାରୁ ଅଧିକ|ଅଧିକତମ|sabuthu adhika/.test(norm);
            const asksLowest = /\b(lowest|minimum|min|fewest|smallest|least|bottom|sarbanimna)\b|ସର୍ବନିମ୍ନ|ସବୁଠୁ କମ|ସବୁଠୁ କମ୍|ସବୁଠାରୁ କମ|ସବୁଠାରୁ କମ୍|ନ୍ୟୁନତମ|sabuthu kam/.test(norm);
            const asksAbout = /\b(tell me about|show me|about|details?|info|information|bisayare|tathya|dekha|dekhao|kuhantu)\b|ବିଷୟରେ|ତଥ୍ୟ|ଦେଖାନ୍ତୁ|କୁହନ୍ତୁ/.test(norm);

            // Comparisons between two districts (e.g., "Compare Koraput and Rayagada").
            if (found.length >= 2) {
                return agriStatsCompare(found[0], found[1], lang);
            }
            if (asksCompare && found.length === 1) {
                const other = state.lastDistrict && state.lastDistrict !== found[0] ? state.lastDistrict : null;
                if (other) return agriStatsCompare(found[0], other, lang);
            }

            // Highest / lowest rankings (members or blocks).
            if (asksHighest || asksLowest) {
                if (asksBlocks || asksMembers || hasOdisha || /\bdistricts?\b|ଜିଲ୍ଲା|jilla/.test(norm) || state.intent === 'agri-stats') {
                    const field = asksBlocks && !asksMembers ? 'blocks' : 'members';
                    return agriStatsRank(field, asksHighest ? 'max' : 'min', lang);
                }
            }

            const explicitMetric = asksBlocks && !asksMembers ? 'blocks'
                : asksMembers && !asksBlocks ? 'members'
                : asksCoverage && !asksMembers && !asksBlocks && !asksStats ? 'coverage'
                : (asksStats || (asksMembers && asksBlocks) || asksAbout) ? 'overview'
                : null;

            // Specific district query (never hijack bare crop-calendar queries like "Which crops in Koraput?").
            if (found.length === 1 && !/\b(crops?|fasala?)\b|ଫସଲ/.test(norm)) {
                if (explicitMetric) {
                    return agriStatsDistrict(found[0], lang, explicitMetric);
                }
                if (state.intent === 'agri-stats' && norm.split(' ').length <= 4) {
                    return agriStatsDistrict(found[0], lang, state.agriMetric || 'overview');
                }
            }

            // Follow-up in retained district context (e.g., "Tell me about Koraput." -> "How many blocks?").
            if (!found.length && state.intent === 'agri-stats' && state.lastDistrict && !hasOdisha) {
                if (asksBlocks || asksMembers || asksCoverage || asksStats) {
                    return agriStatsDistrict(state.lastDistrict, lang, explicitMetric || 'overview');
                }
            }

            // Statewide queries (e.g., "How many farmer members are there in Odisha?", "How many blocks are covered?").
            if (!found.length && (asksMembers || asksBlocks || (hasOdisha && (asksStats || asksCoverage)))) {
                if (asksMembers && asksBlocks) return agriStatsStatewide(lang, 'overview');
                if (asksMembers && !asksStats) return agriStatsStatewide(lang, 'members');
                if (asksBlocks && !asksStats) return agriStatsStatewide(lang, 'blocks');
                return agriStatsStatewide(lang, 'overview');
            }

            return null;
        }

        function detectScheme(norm) {
            if (!Array.isArray(schemesData?.schemes)) return null;
            if (/\b(pm[\s-]?kisan|pmkisan)\b|ପିଏମ୍[\s-]?କିଷାନ/.test(norm)) return 'pm-kisan';
            if (/\b(cm[\s-]?kisan|cmkisan|kalia)\b|ସିଏମ୍[\s-]?କିଷାନ|କାଳିଆ/.test(norm)) return 'cm-kisan-odisha';
            if (/\b(pmfby|fasal bima|crop insurance)\b|ଫସଲ ବୀମା/.test(norm)) return 'pmfby';
            if (/\b(fm[\s-]?dbt|mechanization|farm machinery subsidy)\b|ଯାନ୍ତ୍ରିକୀକରଣ/.test(norm)) return 'odisha-farm-mechanization';
            if (/\b(mission shakti|shg|women shg)\b|ମିଶନ ଶକ୍ତି/.test(norm)) return 'mission-shakti';
            return null;
        }

        function handleSchemeDetail(schemeId, lang) {
            const scheme = schemesData?.schemes?.find(s => s?.id === schemeId);
            if (!scheme) return null;
            state.intent = null;
            state.lastTopicId = 'dataset-scheme-'+scheme.id;
            state.lastCategory = 'schemes';
            state.lastPageLink = 'government-schemes.html';
            state.lastPageLabelEn = 'Open Government Schemes';
            state.lastPageLabelOr = 'ସରକାରୀ ଯୋଜନା ଦେଖନ୍ତୁ';
            const name = lang === 'or' ? scheme.nameOr : scheme.nameEn;
            const desc = lang === 'or' ? scheme.descriptionOr : scheme.descriptionEn;
            const benefits = lang === 'or' ? scheme.benefitsOr : scheme.benefitsEn;
            if (!name || !desc || !Array.isArray(benefits)) return null;
            const note = lang === 'or'
                ? 'ସୂଚନା: ମୋ କୃଷି କେବଳ ସୂଚନା ଓ ଅଫିସିଆଲ୍ ୱେବସାଇଟ୍ ଲିଙ୍କ୍ ପ୍ରଦାନ କରେ ।'
                : 'Note: Mo Krushi provides scheme details and official portal links for information only.';
            return {
                type: 'answer',
                matchedId: 'dataset-scheme-' + scheme.id,
                confidence: 0.95,
                text: `${name}: ${desc} ${benefits.join(' · ')} ${note}`,
                link: 'government-schemes.html',
                linkLabel: lang === 'or' ? state.lastPageLabelOr : state.lastPageLabelEn,
                quickReplies: lang === 'or'
                    ? ['ସମସ୍ତ ସରକାରୀ ଯୋଜନା', 'ଫସଲ ପରାମର୍ଶ', 'ଯୋଗାଯୋଗ']
                    : ['All Government Schemes', 'Crop Advisory', 'Contact Us']
            };
        }

        const questions = new Map();
        for (const record of records) {
            for (const q of [...(record.variations||[]),...(record.romanOdia||[])]) {
                if (!questions.has(normalizeText(q))) questions.set(normalizeText(q),record);
            }
        }
        for (const r of records) {
            for (const q of [r.questionEn,r.questionOr]) if (q) questions.set(normalizeText(q),r);
        }
        let chosen = null;
        function selectLanguage(lang) {
            if (lang !== 'or' && lang !== 'en') return false;
            chosen = lang;
            return true;
        }
        const rows = table => Array.isArray(table?.rows) ? table.rows.filter(Array.isArray) : [];
        function lookup(norm, lang, raw) {
            const or = lang === 'or';
            const t = (en,od) => or ? od : en;
            const field = or ? 'Or' : 'En';
            const reply = (matchedId,text,link='farming-data.html') => {
                state.lastTopicId = matchedId;
                state.lastCategory = link.split('.')[0];
                state.lastPageLink = link;
                const linkLabel = link==='weather-updates.html' ? t('Check Weather','ପାଣିପାଗ ଦେଖନ୍ତୁ') :
                    link==='crop-advisory.html' ? t('Open Crop Advisory','ଫସଲ ପରାମର୍ଶ') :
                    t('View District Information','ଜିଲ୍ଲାର ତଥ୍ୟ ଦେଖନ୍ତୁ');
                return {matchedId, text, link, linkLabel, confidence:0.94, type:'answer'};
            };
            const known = id => {
                const r = records.find(r=>r.id==='ks-'+id);
                return r && formatRecordResponse(r,lang,1);
            };
            const district = detectDistrict(norm);
            const acreage = raw.replace(/[୦-୯]/g,c=>String(c.charCodeAt(0)-0xB66))
                .match(/(?:^|\s)(\d+(?:\.\d+)?)\s*(?:acres?\b|ଏକର)/i);
            const acres = Number(acreage?.[1]);
            const hasArea = Number.isFinite(acres) && acres>0;
            const number = n => n.toLocaleString(or?'or-IN-u-nu-orya':'en-IN',{maximumFractionDigits:2});
            const crop = entity(norm,cropAliases);
            const season = entity(norm,seasonAliases);
            if (district) state.lastDistrict = district;
            if (crop) state.crop = crop;
            if (season) state.season = season;
            if (/office|address|contact|whatsapp|ଠିକଣା|କାର୍ଯ୍ୟାଳୟ|ଯୋଗାଯୋଗ/.test(norm)) return null;
            if (/dosage|pesticide dose|how much (pesticide|fertili[sz]er)|କୀଟନାଶକ ମାତ୍ରା/.test(norm)) return known('safety');
            if (/how.*(calculate|estimate)|formula|ହିସାବ/.test(norm) && !crop && !district) {
                if (/profit|revenue|ଲାଭ/.test(norm)) return known('profit');
                if (/yield|ଅମଳ/.test(norm)) return known('yield');
                if (/cost|ଖର୍ଚ୍ଚ/.test(norm)) return known('expenses');
            }
            if (/mandi|ମଣ୍ଡି|ମାଣ୍ଡି|market prices?/.test(norm)) return known('market-prices');
            if (/pest and disease|pest disease|plant diseases?|pest help|crop diseases?|poka o roga|ରୋଗ ପୋକ/.test(norm)) return known('pest-disease-help');
            const soil = /\b(soil|mati|ph|mrutika)\b|ମାଟି|ମୃତ୍ତିକା/.test(norm);
            if (soil || (state.lastCategory?.startsWith('soil-health') && /book|ବୁକ୍|parikshya|ପରୀକ୍ଷା/.test(norm))) {
                state.intent = null;
                if (/test|book|parikshya|ପରୀକ୍ଷା|ବୁକ୍/.test(norm)) return known('soil-testing');
                if (/ph/.test(norm) && /compulsory|required|mandatory|optional|darkar|ବାଧ୍ୟ|ଜରୁରୀ/.test(norm)) return known('soil-ph-optional');
                const guide = data?.soil;
                const info = guide?.crops?.[crop];
                const type = Object.entries(guide?.soilTypes || {}).find(([id,s]) => id!=='not_sure' &&
                    ((' '+norm+' ').includes(' '+id.replace('_',' ')+' ') || (s?.nameOr && norm.includes(normalizeText(s.nameOr)))))?.[1];
                const result = msg => reply('dataset-soil-info',msg+' '+t('Explore Soil Testing For A Field Check.','ଜମି ଯାଞ୍ଚ ପାଇଁ ମାଟି ପରୀକ୍ଷା ବିଷୟରେ ଜାଣନ୍ତୁ ।'),'soil-health-tips.html');
                if (type && Array.isArray(type.supportedCrops)) {
                    const names = type.supportedCrops.map(k=>guide.crops?.[k]?.['name'+field]).filter(Boolean);
                    return result(type['summary'+field]+'. '+t('Examples','ଉଦାହରଣ')+' · '+names.join(', '));
                }
                if (info && [info.phMin,info.phMax].every(Number.isFinite)) return result(info['name'+field]+' · pH '+info.phMin+'–'+info.phMax+'.');
                const ph = norm.match(/\bph (\d{1,2})(?: (\d+))?\b/);
                if (ph && Array.isArray(guide?.phBands)) {
                    const value = Number(ph[1]+'.'+(ph[2]||'0'));
                    const band = guide.phBands.find(b=>value>=b.min && value<=b.max);
                    if (band) return result(band['label'+field]+' · '+band['note'+field]);
                    return known('soil-ph-optional');
                }
                if (/improv|quality|bhala|ଉନ୍ନତ|ଗୁଣବତ୍ତା/.test(norm)) {
                    const tip = guide?.tips?.organic_compost?.['body'+field];
                    return tip ? result(tip) : known('soil-improve');
                }
                return known(norm.includes('ph')?'soil-ph-optional':'soil-health-tips');
            }
            if (/weather|forecast|panipaga|ପାଣିପାଗ|today.*rain|rain.*today|ଆଜି.*ବର୍ଷା/.test(norm)) return known('weather-updates');
            if (!crop && !district && !season && /\b(crop advisory|smart picks|crop analysis)\b/.test(norm)) return null;
            if (district && /crop|fasal|ଫସଲ/.test(norm)) {
                state.crop=crop;
                state.season=season;
                state.intent=null;
            }
            let year = norm.match(/\b(20\d\d)\b/)?.[1];
            const id = state.lastDistrict;
            const key = state.crop;
            const period = state.season;
            let month = monthNames.findIndex((m,i)=>(' '+norm+' ').includes(' '+m.toLowerCase()+' ') || norm.includes(monthOr[i]));
            let intent = /rainfall|\brain\b|barsa|barsha|ବର୍ଷା/.test(norm) ? 'rain' :
                /net sown|gross cropped|irrigated area|intensity|statistics|ପରିସଂଖ୍ୟାନ|ଜଳସେଚିତ/.test(norm) ? 'land' :
                /productivity|yield|ଅମଳ|utpadan/.test(norm) ? 'yield' :
                /cost|expense|kharcha|ଖର୍ଚ୍ଚ/.test(norm) ? 'cost' :
                /variet|kisam|କିସମ/.test(norm) ? 'variety' :
                /water requirement|irrigation stages|pani darkar|ଜଳ ଆବଶ୍ୟକ|କେତେ ପାଣି/.test(norm) ? 'water' :
                /calendar|sow|harvest|buna|ବୁଣ|ପଞ୍ଜିକା|supported crops in|crops are supported in/.test(norm) ? 'calendar' : null;
            if (!intent && (district || crop || season || year || month>=0) && norm.split(' ').length<=5) intent = state.intent;
            if (!intent && district && /crop|fasal|ଫସଲ/.test(norm)) intent='calendar';
            if (!intent && crop && (season || district)) intent='calendar';
            if (!intent && crop && /chasa|grow|ଚାଷ/.test(norm)) return known('smart-picks');
            if (!intent && district && (norm.split(' ').length<4 || /farm data|show info|farming data/.test(norm) || /district|ଜିଲ୍ଲା/.test(norm))) intent='district';
            if (!intent) return null;
            // A short follow-up such as “And Puri?” keeps the requested reporting period.
            if (intent === state.intent && !/rainfall|annual|ବର୍ଷା|productivity|yield|cost|statistics/.test(norm)) {
                year ??= state.year;
                if (month < 0) month = state.month;
            }
            state.month = month;
            state.year = year;
            state.intent = intent;
            const unavailable = t('No Verified Record For That Selection.','ଏହି ଚୟନ ପାଇଁ ଯାଞ୍ଚ ହୋଇଥିବା ତଥ୍ୟ ନାହିଁ ।');
            const askFor = text => ({type:'clarify',confidence:0.6,text});
            if (!key && ['water','variety','cost','yield'].includes(intent)) return askFor(t('Which Crop?','କେଉଁ ଫସଲ?'));
            const label = k => data?.calendar?.crops?.[k]?.[or?1:0] || CROP_LABELS[k]?.[lang] || (k==='ragi'?t('Ragi','ମାଣ୍ଡିଆ'):null);
            const districtName = id && (or ? DISTRICT_ALIASES[id].find(hasOdiaScript) : formatTitleCaseDistrict(id));
            if (intent==='variety' || intent==='water') {
                const table = intent==='water'?data?.water:data?.varieties;
                if (year && !String(table?.edition).startsWith(year)) return reply('dataset-'+intent,unavailable);
                const list = rows(table).filter(r=>r[0]===key);
                let summary = intent==='variety' ? list.map(r=>r[1]).filter(Boolean).slice(0,6).join(', ') :
                    list.map(r=>Number.isFinite(r[2]) ? r[2]+' mm' : '').find(Boolean);
                if (!summary && intent==='water') {
                    const stages = list.filter(r=>Array.isArray(r[3]) && r[3].length).map(r=>{
                        const ranges = r[3].filter(a=>Array.isArray(a) && Number.isFinite(a[1]) && Number.isFinite(a[2]))
                            .map(a=>a[1]+'–'+a[2]).join(', ');
                        return (r[1]==='trans'?t('Days After Transplanting','ରୋଇବା ପରେ ଦିନ'):t('Days After Sowing','ବୁଣା ପରେ ଦିନ'))+' '+ranges;
                    });
                    if (stages.length) summary = t('Critical Water Stages, No Verified Seasonal Total','ଜଳର ମୁଖ୍ୟ ପର୍ଯ୍ୟାୟ, ଋତୁର ମୋଟ ପରିମାଣ ନାହିଁ')+' · '+stages.join(' · ');
                }
                const msg = summary || (intent==='water' && list.length ? t('Critical Stages Listed, No Verified Seasonal Water Total.','ଜଳସେଚନର ମୁଖ୍ୟ ପର୍ଯ୍ୟାୟ ଅଛି । ଋତୁ ପାଇଁ ମୋଟ ଜଳ ପରିମାଣ ମିଳିନାହିଁ ।') : unavailable);
                return reply('dataset-'+intent,label(key)+' · '+(table?.edition||'')+' · '+msg,'crop-advisory.html');
            }
            if (!id) return askFor(t('Which Odisha District?','ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା?'));
            const describe = text => districtName+' · '+text;
            if (intent==='rain' || intent==='land') {
                const years = data?.history?.years || {};
                const periodKey = Object.keys(years).sort().reverse().find(k=>!year || k.startsWith(year));
                const entry = years[periodKey];
                const values = entry?.districts?.[id];
                const legacy = rainfallData?.districts?.[id];
                const y = entry?.rainYear ?? (year || rainfallData?.year);
                const same = String(y)===String(rainfallData?.year);
                const series = data?.monthly?.years?.[y]?.districts?.[id] ?? (same ? legacy?.months ?? legacy?.monthly : null);
                const value = month>=0 ? series?.[month] : values?.[4] ?? (same ? legacy?.annual ?? legacy?.actual : null);
                const historical = t('Historical','ଐତିହାସିକ')+' ';
                if (intent==='rain') return reply('dataset-rainfall-'+id,describe(Number.isFinite(value) && y ?
                    historical+t('Rainfall','ବର୍ଷା')+' · '+(month>=0?(or?monthOr:monthNames)[month]+' ':'')+y+' · '+value+' mm' : unavailable));
                const labels = or ? ['ନିଟ ବୁଣା ଅଞ୍ଚଳ','ମୋଟ ଫସଲ ଅଞ୍ଚଳ','ଫସଲ ସଘନତା','ନିଟ ଜଳସେଚିତ ଅଞ୍ଚଳ'] :
                    ['Net Sown','Gross Cropped','Cropping Intensity','Net Irrigated'];
                const facts = labels.map((l,i)=>Number.isFinite(values?.[i]) ? l+' '+values[i]+(i===2?'%':' ha') : '').filter(Boolean);
                return reply('dataset-district-'+id,describe(facts.length ? periodKey+' · '+facts.join(', ') : unavailable));
            }
            if (intent==='cost') {
                const cost = data?.costs;
                const rate = cost?.inrPerAcre?.[id]?.[key];
                return reply('dataset-cost',describe(label(key)+' · '+(Number.isFinite(rate) && cost.unit==='INR/acre' && (!year||cost.year.startsWith(year)) ?
                    cost.year+' · '+(hasArea ? t('Estimate','ଆକଳନ')+' ₹'+number(rate*acres)+' · ' : '')+'₹'+number(rate)+t(' Per Acre · Financing Benchmark, Not Actual Expenses.',' ପ୍ରତି ଏକର · ଋଣ ମାନଦଣ୍ଡ, ପ୍ରକୃତ ଖର୍ଚ୍ଚ ନୁହେଁ ।') : unavailable)),'crop-advisory.html');
            }
            const stats = districtStats?.districts?.[id];
            const entries = Array.isArray(stats?.crops) ? stats.crops.filter(Array.isArray) : [];
            if (intent==='yield') {
                const rates = entries.filter(r=>r[0]===key && (!period || r[1]===(period==='zaid'?'summer':period)) && Number.isFinite(r[3]))
                    .map(r=>({kharif:t('Kharif','ଖରିଫ'),rabi:t('Rabi','ରବି'),summer:t('Summer','ଗ୍ରୀଷ୍ମ')}[r[1]]||r[1])+' '+r[3]+' kg/ha'+
                        (hasArea ? ' · '+t('Estimated Yield','ଆନୁମାନିକ ଅମଳ')+' '+number(r[3]*acres*0.40468564224)+' kg' : ''));
                const extra = data?.advisory;
                const harvest = rate => rate+' kg/ha'+(hasArea ? ' · '+t('Estimated Yield','ଆନୁମାନିକ ଅମଳ')+' '+number(rate*acres*0.40468564224)+' kg' : '');
                if (extra && extra.year===districtStats?.year) {
                    const cotton = extra.cottonKharifKgHa?.[id];
                    const cane = extra.sugarcaneKgHa?.[id];
                    if (key==='cotton' && (!period || period==='kharif') && Number.isFinite(cotton)) rates.push(t('Kharif Lint','ଖରିଫ ତନ୍ତୁ')+' '+harvest(cotton));
                    if (key==='sugarcane' && !period && Number.isFinite(cane)) rates.push(t('Annual','ବାର୍ଷିକ')+' '+harvest(cane));
                }
                return reply('dataset-yield',describe(label(key)+' · '+(rates.length && districtStats?.year && (!year||districtStats.year.startsWith(year)) ?
                    districtStats.year+' · '+rates.join(', ') : unavailable)));
            }
            if (intent==='calendar' && year && String(data?.calendar?.edition)!==year) {
                return reply('dataset-district-'+id,describe(unavailable));
            }
            const matches = rows(data?.calendar).filter(r=>r[0]===id && (!period || r[1]===period) && (!key || r[2]===key));
            const names = [...new Set((intent==='calendar' && data?.calendar ? matches.map(r=>label(r[2])) : entries.map(r=>label(r[0]))).filter(Boolean))];
            let summary = names.length ? (intent==='calendar' && data?.calendar ? t('Crop Calendar','ଫସଲ ପଞ୍ଜିକା')+' '+data.calendar.edition :
                t('Recorded Crops','ରେକର୍ଡ ହୋଇଥିବା ଫସଲ')+' '+districtStats.year)+' · '+names.join(', ') : unavailable;
            if (intent==='calendar' && key && matches.length) {
                const range = pair => Array.isArray(pair) && pair.every(n=>n>=1&&n<=12) ?
                    [...new Set(pair.map(n=>(or?monthOr:monthNames)[n-1]))].join('–') : '—';
                summary+='\n'+matches.map(r=>[({kharif:t('Kharif','ଖରିଫ'),rabi:t('Rabi','ରବି'),zaid:t('Zaid','ଗ୍ରୀଷ୍ମ')})[r[1]],
                    r[5]==='direct'?t('Direct','ସିଧା ବୁଣା'):r[5]==='trans'?t('Transplanted','ରୁଆ'):null,
                    t('Sowing','ବୁଣା')+' '+range(r[3]),t('Harvest','ଅମଳ')+' '+range(r[4])].filter(Boolean).join(' · ')).join('\n');
            }
            return reply('dataset-district-'+id,describe(summary));
        }

        function scoreRecord(record, norm, tokens) {
            let score = 0;
            const qEn = normalizeText(record.questionEn);
            const qOr = normalizeText(record.questionOr);
            const allVariations = [
                qEn,
                qOr,
                ...(record.variations || []).map(normalizeText),
                ...(record.romanOdia || []).map(normalizeText)
            ].filter(Boolean);

            for (const v of allVariations) {
                if (v === norm) return 1000;
                if (tokens.length && norm.length >= 6 && ((' '+v+' ').includes(' '+norm+' ') || (' '+norm+' ').includes(' '+v+' '))) {
                    score = Math.max(score, 80);
                }
            }

            const keywords = (record.keywords || []).map(normalizeText);
            for (const kw of keywords) {
                if (!kw) continue;
                if ((' '+norm+' ').includes(' '+kw+' ')) {
                    score += kw.includes(' ') ? 32 : 22;
                } else if (!kw.includes(' ')) {
                    for (const t of tokens) {
                        const sim = fuzzyTokenMatch(t, kw);
                        if (sim > 0) score += 16 * sim;
                    }
                }
            }

            const varTokens = new Set(allVariations.flatMap(tokenize));
            for (const t of tokens) {
                if (varTokens.has(t)) {
                    score += 12;
                } else {
                    for (const vt of varTokens) {
                        const sim = fuzzyTokenMatch(t, vt);
                        if (sim >= 0.75) {
                            score += 9 * sim;
                            break;
                        }
                    }
                }
            }

            return score;
        }

        function formatRecordResponse(record, lang, confidence) {
            state.intent = null;
            state.crop = state.season = null;
            state.lastTopicId = record.id;
            state.lastCategory = record.category;
            state.lastPageLink = record.pageLink || null;
            state.lastPageLabelEn = record.pageLabelEn || null;
            state.lastPageLabelOr = record.pageLabelOr || null;

            return {
                type: 'answer',
                matchedId: record.id,
                confidence: Math.min(1, confidence),
                text: lang === 'or' ? record.answerOr : record.answerEn,
                link: record.pageLink || null,
                linkLabel: lang === 'or' ? record.pageLabelOr : record.pageLabelEn
            };
        }

        const products = new Map(records.filter(r=>r.category==='products').map(r=>[r.intent,r]));

        // Keep hardware terms separate from the soil guidance and booking workflows.
        const droneName = /\b(drones?|dron|drons|drne|dronee|dorne|droon|uav|quadcopter)\b|ଡ୍ରୋନ|ଡ୍ରୋନ/;
        const deviceName = /\b(iot|devices?|devce|devise|sensors?|sensar|soil testing product|probes?|tester|(soil|mati) (testing |checking |test |parikshya )?(machine|meter|kit|yantra|jantra))\b|ମାଟି.*(ଯନ୍ତ୍ର|ମେସିନ)|ସେନ୍ସର|ପ୍ରୋବ|ଡିଭାଇସ/;
        const components = {
            'drone-propeller':/propell?e?r|rotor|pankha|ପଙ୍ଖା|ପ୍ରପେଲ/,
            'drone-motor':/\bmotors?\b|ମୋଟର/,
            'drone-frame':/\b(frame|arms?|main body|dhanca)\b|ଢାଞ୍ଚା|ମୁଖ୍ୟ ଅଂଶ/,
            'drone-tank':/\b(tank|tanki)\b|ଟାଙ୍କି/,
            'drone-spray':/nozzle|spray(ing)? (assembly|system)|ନୋଜଲ|ସିଞ୍ଚନ ବ୍ୟବସ୍ଥା/,
            'drone-gear':/landing gear|skids|landing legs|ଅବତରଣ ଗୋଡ଼/,
            'device-probes':/probe|ପ୍ରୋବ/,
            'device-antenna':/antenna|ଆଣ୍ଟେନା/,
            'device-case':/enclosure|casing|housing|ଆବରଣ/,
            'device-display':/digital display|cyan|status led|ପରଦା/
        };
        function subject(norm) {
            if (droneName.test(norm)) return 'drone';
            if (deviceName.test(norm)) return 'device';
            const part=Object.keys(components).find(key=>components[key].test(norm));
            if (part) return products.get(part)?.product;
            if (/\bproducts\b|ସବୁ ଉତ୍ପାଦ/.test(norm)) return null;
            if (desk.topic==='products' && desk.product) return desk.product;
            if (/battery|flight time|spray rate|ବ୍ୟାଟେରୀ/.test(norm)) return 'drone';
            return null;
        }

        function productIntent(norm) {
            const exact = questions.get(norm);
            if (exact) return exact.category==='products' ? exact.intent : null;
            if (!droneName.test(norm) && !deviceName.test(norm) && !/\b(products?|produts?|prodcts?)\b|ଉତ୍ପାଦ(?!ନ)/.test(norm) && detectDistricts(norm).length >= 2) return null;
            if (/dosage|pesticide dose|how much (pesticide|fertili[sz]er)|କୀଟନାଶକ ମାତ୍ରା/.test(norm)) return null;
            if (/home ?page.*(slide|hero|button|banner|drone|product)|hero slide|first (hero )?slide|ପ୍ରଥମ ସ୍ଲାଇଡ|ମୁଖ୍ୟ ପୃଷ୍ଠା.*(ସ୍ଲାଇଡ|ବଟନ)/.test(norm)) return 'slides';
            if (/product.*(video|showcase|carousel)|ଉତ୍ପାଦ.*ଭିଡିଓ/.test(norm)) return 'showcase';
            if (/useful links|footer.*(product|links)|product.*(card|menu|navigation)|back to products|ଉତ୍ପାଦ.*(କାର୍ଡ|ମେନୁ)|ଉପଯୋଗୀ ଲିଙ୍କ/.test(norm)) return 'catalog';
            const drone=droneName.test(norm);
            const device=deviceName.test(norm);
            const general=/\b(products?|produts?|prodcts?|utpad[a]?)\b|ଉତ୍ପାଦ(?!ନ)/.test(norm);
            const prior=desk.topic==='products' && desk.product;
            if (/^compare (both|them)$/.test(norm) || (drone && device && /soil|mati|ମାଟି/.test(norm)) ||
                ((general || prior || drone || device) && /compare|versus|\bvs\b|difference|ତୁଳନା|ପାର୍ଥକ୍ୟ|pharaka/.test(norm))) return 'compare';
            if (!drone && !device && !general && /book|test my soil|soil test|mati parikshya|ମାଟି ପରୀକ୍ଷା|ବୁକ୍|fertili|ପାଣିପାଗ|weather|scheme|mandi|cultivation|office|soil health|soil type|improve|contact|ଯୋଗାଯୋଗ/.test(norm)) return null;
            if (!drone && !device && !general && (entity(norm,cropAliases) || /crop (cost|price|yield)|district|rainfall|ଫସଲର ଦାମ/.test(norm))) return null;

            const product=subject(norm);
            const specs=/\b(accuracy|accurate|precision level|capacity|battery|specs?|specifications?|weight|speed|litres?|liters?|range|distance|duration|flight time|how long|how far|how many acres|payload|voltage|gps|wifi|wi fi|bluetooth|network|protocol|connectivity|waterproof|camera|autonomous|spray rate|sathik|khyamata)\b|କ୍ଷମତା|ବ୍ୟାଟେରୀ|ସଠିକତା|କେତେ ସଠିକ|ଉଡ଼ାଣ ସମୟ/.test(norm);
            const enquiry=/\b(price|prices|pricing|costs?|how much|buy|purchase|order|delivery|deliver|stock|availability|available|warranty|guarantee|training|certified|certification|dam|dama|mulya|kete tanka|kinibi|kiniba|miliba)\b|ଦାମ|ମୂଲ୍ୟ|କିଣ|ଉପଲବ୍ଧ|ମିଳିବ|ପ୍ରଶିକ୍ଷଣ|ସାର୍ଟିଫିକେଟ|ସଠିକତା|ୱାରେଣ୍ଟି|ୱାରଣ୍ଟି|ଡେଲିଭରି/.test(norm);
            if (specs && (product || general)) return 'specs';
            if ((product || general) && /\b(enquir|inquir)|ସମ୍ପର୍କ|ଯୋଗାଯୋଗ|ବିଷୟରେ କାହାକୁ/.test(norm)) return 'enquiry';
            if (enquiry && (product || general || desk.topic==='products' || /warranty|delivery|training|ଡେଲିଭରି|ୱାରେଣ୍ଟି/.test(norm))) return 'enquiry';
            if (prior && !drone && !device && /^(show me (the |this |that )?product( page)?|open (the |this )?product( page)?|product page|product dekha)$/.test(norm)) return prior;
            if (general && !drone && !device && /\bproducts\b|ସବୁ ଉତ୍ପାଦ/.test(norm)) return 'products';
            if (product==='device' && /insertion|insert|extract|power|ready|ପଶେ|ବାହାର|ଚାଲୁ/.test(norm)) return 'device-demo';
            const part=Object.keys(components).find(key=>key.startsWith(product+'-') && components[key].test(norm));
            if (part) return part;
            if (product && /parts?|components?|hotspots?|annotations?|highlight|ଯନ୍ତ୍ରାଂଶ|ଅଂଶ/.test(norm)) return product+'-parts';
            if (/\bmist\b|spray(ing)? (demo|animation|scene)|how.*spray(ing)?.*work|ସିଞ୍ଚନ (ଦୃଶ୍ୟ|ପ୍ରଦର୍ଶନ)/.test(norm) ||
                (product==='drone' && /spray|ସିଞ୍ଚନ|ଛିଞ୍ଚ/.test(norm) && /show|watch|demo|see|field|dekha|ଦେଖ/.test(norm))) return 'spray-demo';
            if (/agricultural spraying|precision agriculture|precision farming|field operations/.test(norm)) return 'drone-apps';
            if (product==='drone') {
                if (/spray|applications?|field operations|precision|uses?|କାମରେ|ସିଞ୍ଚନ|ବ୍ୟବହାର/.test(norm)) return 'drone-apps';
                if (/3d|demo|rotat|zoom|flight|fly|scroll|land|how.*work|ghur|ଘୁରା|ଉଡ଼ାଣ|ପ୍ରଦର୍ଶନ|ଅବତରଣ/.test(norm)) return 'drone-demo';
            }
            if (product==='device') {
                if (/ph\b/.test(norm)) return 'device-ph';
                if (/moisture|ଆର୍ଦ୍ରତା/.test(norm)) return 'device-moisture';
                if (/temperature|ତାପମାତ୍ରା/.test(norm)) return 'device-temperature';
                if (/reading|live|measure|what sensors|ମାପ|ରିଡିଂ/.test(norm)) return 'device-readings';
                if (/display|screen/.test(norm)) return 'device-display';
                if (/3d|rotat|ଘୁରା|ghur/.test(norm)) return 'device-parts';
                if (/work|demo|stage|analysis|scroll|kemiti|କିପରି|ପର୍ଯ୍ୟାୟ|ପ୍ରଦର୍ଶନ/.test(norm)) return 'device-demo';
            }
            if (drone || device) return product;
            if (general || /\b3d (demos?|demonstrations?|models?)\b|^3d$/.test(norm)) return 'products';
            if (prior && /its page|show me|open it|view it|link|ପୃଷ୍ଠା|ଦେଖା|dekha/.test(norm)) return prior;
            return null;
        }

        function productChoices(keys,lang) {
            return keys.filter(key=>products.has(key)).map(key=>{
                const item=products.get(key);
                return [key,lang==='or'?item.labelOr:item.labelEn];
            });
        }

        function productReply(id,lang,query) {
            const r=products.get(id);
            if (!r) return null;
            const t=(en,od)=>lang==='or'?od:en;
            const res=formatRecordResponse(r,lang,1);
            const enquiry=id==='enquiry' || id==='specs';
            const product=enquiry ? subject(normalizeText(query)) : r.product;
            const selected=products.get(product);
            const action=record=>({link:record.pageLink,linkLabel:t(record.pageLabelEn,record.pageLabelOr)});
            const contact=actionsFor({matchedId:'ks-contact-team',link:'contact.html'},lang);
            res.actions=[action(r)];
            let related=r.related;
            if (id==='compare') {
                res.actions=['drone','device'].filter(key=>products.has(key)).map(key=>{
                    const item=products.get(key);
                    return {...action(item),choices:productChoices(item.related,lang)};
                });
            }
            if (id==='products') res.actions=menu('products',lang).actions;
            if (enquiry) {
                const target=selected || r;
                res.actions=[...contact.slice(0,2),action(target)];
                res.link=target.pageLink;
                res.linkLabel=action(target).linkLabel;
                if (selected) {
                    res.text=t(selected.labelEn,selected.labelOr)+'\n'+res.text;
                    related=[product+'-parts',product+'-demo','compare'];
                }
            } else if (product==='drone') {
                res.actions.push(contact[0]);
            } else if (product==='device') {
                res.actions.push(actionsFor({matchedId:'ks-soil-testing'},lang)[1]);
            }
            res.choices=productChoices(related || [],lang);
            Object.assign(desk,{topic:'products',product:product||null,productTopic:id,
                component:r.component?id:(enquiry && desk.product===product?desk.component:null),
                enquiry,previousQuestion:query,waiting:null});
            res.context={...desk};
            return res;
        }

        function answer(rawQuery, options = {}) {
            const query = rawQuery.trim();
            const lang = resolveLang(query, options.lang);
            const norm = normalizeText(query);

            if (!norm) {
                return {
                    type: 'prompt',
                    confidence: 0,
                    text: lang === 'or'
                        ? 'ଦୟାକରି ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ । ମୁଁ ମୋ କୃଷିର ସେବା, ଫସଲ ପରାମର୍ଶ, ମାଟି ପରୀକ୍ଷା, ପାଣିପାଗ କିମ୍ବା ସରକାରୀ ଯୋଜନା ବିଷୟରେ ସାହାଯ୍ୟ କରିପାରିବି ।'
                        : 'Please type a question. I can help you with Mo Krushi features, Crop Advisory, Soil Health Tips, Weather Updates, Government Schemes, and contact details.'
                };
            }

            if (isGreeting(norm)) {
                return {
                    type: 'greeting',
                    confidence: 1,
                    text: lang === 'or'
                        ? 'ନମସ୍କାର! ମୁଁ କୃଷି ସାଥୀ, ମୋ କୃଷିର ଡିଜିଟାଲ୍ ସହାୟକ । ଆଜି ଆପଣଙ୍କୁ କେଉଁ ବିଷୟରେ ସାହାଯ୍ୟ କରିପାରିବି?'
                        : 'Hello! I am Krushi-Shati, the Mo Krushi digital assistant. How can I help you today?',
                    quickReplies: lang === 'or'
                        ? ['ମୋ କୃଷି କଣ?', 'ଫସଲ ପରାମର୍ଶ', 'ମାଟି ପରୀକ୍ଷା', 'ସରକାରୀ ଯୋଜନା']
                        : ['What Is Mo Krushi?', 'How Do I Use Smart Picks?', 'How Do I Test My Soil?', 'Where Is Your Office?']
                };
            }

            if (isThanks(norm)) {
                return {
                    type: 'thanks',
                    confidence: 1,
                    text: lang === 'or'
                        ? 'ଆପଣଙ୍କୁ ଧନ୍ୟବାଦ! ଆବଶ୍ୟକ ହେଲେ ଯେକୌଣସି ସମୟରେ ପଚାରନ୍ତୁ କିମ୍ବା +91 9438754108 ରେ ଯୋଗାଯୋଗ କରନ୍ତୁ ।'
                        : 'You are welcome! Feel free to ask anytime or reach our team at +91 9438754108.'
                };
            }

            const id=productIntent(norm);
            if (id && products.has(id)) return productReply(id,lang,query);
            if (desk.topic==='products') {
                Object.assign(desk,{topic:null,product:null,productTopic:null,component:null,enquiry:false});
            }
            const exact = questions.get(norm);
            if (exact) return formatRecordResponse(exact,lang,1);
            const agriFact = lookupAgriStats(norm, lang);
            if (agriFact) return agriFact;
            const schemeId = detectScheme(norm) || (state.lastTopicId?.startsWith('dataset-scheme-') &&
                /eligib|documents|apply|ଯୋଗ୍ୟତା|ଦସ୍ତାବିଜ|ଆବେଦନ/.test(norm) ? state.lastTopicId.slice(15) : null);
            if (schemeId) {
                const res = handleSchemeDetail(schemeId, lang);
                if (res) {
                    const section = /eligib|ଯୋଗ୍ୟତା/.test(norm)?'eligibility':/documents|ଦସ୍ତାବିଜ/.test(norm)?'documents':
                        /apply|ଆବେଦନ/.test(norm)?'howToApply':null;
                    const scheme = schemesData.schemes.find(s=>s?.id===schemeId);
                    const suffix = lang==='or'?'Or':'En';
                    const lines = scheme[section+suffix];
                    if (section && Array.isArray(lines)) res.text = scheme['name'+suffix]+'\n'+lines.join('\n');
                    return res;
                }
            }
            const fact = lookup(norm,lang,query);
            if (fact) return fact;
            if (isFollowUp(norm) && state.lastTopicId) {
                const prev = records.find(r=>r.id===state.lastTopicId);
                if (prev) return formatRecordResponse(prev,lang,.9);
                if (state.lastPageLink) return {type:'followup', matchedId:state.lastTopicId, confidence:.9,
                    link:state.lastPageLink,linkLabel:lang==='or'?'ପୃଷ୍ଠା ଖୋଲନ୍ତୁ':'Open Page',
                    text:lang==='or'?'ଅଧିକ ତଥ୍ୟ ପାଇଁ ଏହି ପୃଷ୍ଠା ଦେଖନ୍ତୁ ।':'Open This Page For More Details.'};
            }

            // Weighted knowledge search
            const tokens = tokenize(query);
            const scored = records.filter(r=>r.category!=='products')
                .map(rec => ({ rec, score: scoreRecord(rec, norm, tokens) }))
                .filter(item => item.score > 0)
                .sort((a, b) => b.score - a.score);

            if (scored.length > 0 && scored[0].score >= 28 && (tokens.length < 4 || scored[0].score >= 42)) {
                const top = scored[0];
                const second = scored[1];

                // Clarification if two different categories tie closely and top isn't an exact match
                if (
                    second &&
                    top.score < 70 &&
                    second.score >= top.score - 4 &&
                    second.rec.category !== top.rec.category
                ) {
                    return {
                        type: 'clarify',
                        confidence: 0.55,
                        text: lang === 'or'
                            ? 'ଆପଣ କେଉଁ ବିଷୟରେ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି? ଦୟାକରି ଗୋଟିଏ ବାଛନ୍ତୁ:'
                            : 'I found two possible topics. Which one would you like to know about?',
                        quickReplies: [
                            lang === 'or' ? top.rec.questionOr : top.rec.questionEn,
                            lang === 'or' ? second.rec.questionOr : second.rec.questionEn
                        ]
                    };
                }

                return formatRecordResponse(top.rec, lang, top.score / 100);
            }

            // Low-confidence fallback
            return {
                type: 'fallback',
                confidence: 0.1,
                text: lang === 'or'
                    ? 'ମୁଁ ଏହାର ସଠିକ୍ ଉତ୍ତର ମୋର ଜ୍ଞାନ ଭଣ୍ଡାରରେ ପାଇଲି ନାହିଁ । ଦୟାକରି ଆମର ସମସ୍ତ ସୁବିଧା ପୃଷ୍ଠା ଦେଖନ୍ତୁ କିମ୍ବା ସହାୟତା ପାଇଁ +91 9438754108 ରେ ଯୋଗାଯୋଗ କରନ୍ତୁ ।'
                    : 'I could not find verified information for that question in Mo Krushi’s knowledge base. Please explore our Features page or contact our support team at +91 9438754108.',
                link: 'contact.html',
                linkLabel: lang === 'or' ? 'ଯୋଗାଯୋଗ ପୃଷ୍ଠା ଦେଖନ୍ତୁ' : 'Contact Our Team',
                quickReplies: lang === 'or'
                    ? ['ମୋ କୃଷି କଣ?', 'ଫସଲ ପରାମର୍ଶ', 'ମାଟି ପରୀକ୍ଷା', 'ଯୋଗାଯୋଗ']
                    : ['What Is Mo Krushi?', 'Which Crops Are Supported?', 'How Do I Test My Soil?', 'How Do I Contact Your Team?']
            };
        }

        // Guided questions use the same knowledge, district lookup and units as typed answers.
        let desk = {};
        function restoreDesk(saved) {
            desk = saved && typeof saved==='object' ? {...saved} : {};
            if (!Object.hasOwn(cropAliases,desk.crop)) delete desk.crop;
            if (!Object.hasOwn(DISTRICT_ALIASES,desk.district)) delete desk.district;
            if (!Object.hasOwn(seasonAliases,desk.season)) delete desk.season;
            if (!Object.hasOwn(topics,desk.topic)) delete desk.topic;
            if (desk.topic!=='products' || !['device','drone'].includes(desk.product)) delete desk.product;
            if (!Number.isFinite(desk.acres) || desk.acres<=0) delete desk.acres;
        }
        function help(query,choice) {
            const lang = chosen || 'en';
            const or = lang==='or';
            const t = (a,b)=>or?b:a;
            const norm = normalizeText(query);
            if (choice && products.has(choice)) return productReply(choice,lang,query);
            if (!choice && productIntent(norm) && products.size) {
                const response=this.ask(query,{lang});
                return response.replies ? {...response,choices:response.replies.at(-1).choices||[],context:{...desk}} : response;
            }
            const direct = Object.entries(topics).find(([id])=>menu(id,lang).choices.some(([key])=>key===choice));
            if (direct && !topics[desk.topic]?.[2].some(([id])=>id===choice)) desk.topic=direct[0];
            if (choice==='profit') desk.topic='crop';
            if (choice?.startsWith('crop:')) {
                desk.crop=choice.slice(5);
                choice=desk.waiting;
            }
            if (choice?.startsWith('season:')) {
                desk.season=choice.slice(7);
                choice=desk.waiting;
            }
            if (choice?.startsWith('soil:')) {
                desk.soil=choice.slice(5);
                choice='soil-fit';
            }
            const crop = entity(norm,cropAliases);
            const season = entity(norm,seasonAliases);
            const foundDistricts = detectDistricts(norm);
            const district = foundDistricts[0] || null;
            const area = query.replace(/[୦-୯]/g,c=>String(c.charCodeAt(0)-0xB66))
                .match(/^(?:\s*)(\d+(?:\.\d+)?)(?:\s*(?:acres?|ଏକର))?\s*$/i) ||
                query.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*acres?\b/i);
            if (crop) desk.crop=crop;
            if (season) desk.season=season;
            if (district) desk.district=district;
            if (area && !/^20\d\d$/.test(query.trim())) desk.acres=Number.isFinite(+area[1]) && +area[1]>0 ? +area[1] : null;
            const soilTypes = Object.entries(data?.soil?.soilTypes||{}).filter(([id])=>id!=='not_sure');
            const soil = soilTypes.find(([id,s])=>norm===id || norm.includes(normalizeText(s.nameEn)) || norm.includes(normalizeText(s.nameOr)));
            if (soil) desk.soil=soil[0];
            const explicitYear = norm.match(/\b20\d\d\b/)?.[0];
            const year = explicitYear || (desk.waiting ? desk.requestYear : null);
            if (!choice) {
                const typed = desk.topic && topics[desk.topic][2].find(([,en,od])=>
                    normalizeText(en)===norm || normalizeText(od)===norm);
                if (typed) choice=typed[0];
                else if (/^(expected (crop )?yield|yield|ଅମଳ|ଆନୁମାନିକ ଅମଳ|amala|amala kete|how much will i harvest)$/.test(norm)) choice='estimate';
                else if (/^(cultivation cost|cost|kharcha|ଚାଷ ଖର୍ଚ୍ଚ)$/.test(norm)) choice='expense';
                else if (/^(soil requirements|ମାଟି ଆବଶ୍ୟକତା)$/.test(norm)) choice='soil-range';
                else if (/^(estimated profit|profit|labha|ଲାଭ)$/.test(norm)) choice='profit';
                else if (/^(suitable growing season|growing season|keun rutu|ଉପଯୁକ୍ତ ଚାଷ ଋତୁ)$/.test(norm)) choice='growing';
                else if (/^(?:how much |what is |what is the )?(?:expected )?(?:paddy |maize |cotton |groundnut |green gram |tomato |sugarcane )?yield(?: for .+)?$/.test(norm) && !year) choice='estimate';
                else if (desk.waiting==='estimate' && /^[-+]?\d+(?:\.\d+)?(?:\s*(?:acres?|ଏକର))?$/i.test(query.trim())) choice='estimate';
                else if (desk.waiting && (district || crop || season || area || soil || explicitYear) &&
                    !/weather|contact|office|scheme|advisory|news|forecast|test|ପାଣିପାଗ|ଯୋଜନା|ଠିକଣା|ପରୀକ୍ଷା|yield|cost|rainfall|profit|varieties|productivity/.test(norm)) choice=desk.waiting;
                else if (crop && !questions.has(norm) && /^(?:i want to know about |tell me about |about |mu )?(?:paddy|rice|dhana|dhan|ଧାନ|green gram|moong|groundnut|sugarcane|tomato|cotton|maize|ragi|ମୁଗ|ଚିନାବାଦାମ|ଆଖୁ|କପା|ମକା|ମାଣ୍ଡିଆ)(?: bisayare| bisayare janibaku chahen| ବିଷୟରେ.*)?$/.test(norm)) choice='crop-info';
            }
            desk.previousQuestion=query;
            desk.waiting=null;
            const name = data?.calendar?.crops?.[desk.crop]?.[or?1:0] || CROP_LABELS[desk.crop]?.[lang];
            const askFor = (text,choices=[])=>{
                desk.waiting=choice;
                desk.requestYear=year;
                return {type:'clarify',text,choices,context:{...desk}};
            };
            const byId = id=>records.find(r=>r.id==='ks-'+id);
            const known = id=> {
                const r=byId(id);
                return r && formatRecordResponse(r,lang,1);
            };
            let res;
            if (choice==='estimate' && desk.crop && desk.district && (desk.season || desk.crop==='sugarcane') &&
                /^[-+]?\d/.test(norm) && !explicitYear && !desk.acres) {
                return askFor(t('Please Enter A Positive Area In Acres.','ଦୟାକରି ଶୂନରୁ ଅଧିକ ଏକର ଲେଖନ୍ତୁ ।'));
            }
            if (choice==='crop-info') {
                desk.topic='crop';
                choice=null;
                return askFor(t('Certainly! What Would You Like To Know About '+name+'?', 'ନିଶ୍ଚୟ! '+name+' ବିଷୟରେ କଣ ଜାଣିବାକୁ ଚାହାନ୍ତି?'),
                    cropChoices.map(([id,en,od])=>[id,t(en,od)]));
            }
            if (['estimate','expense','growing','soil-range'].includes(choice)) {
                desk.topic='crop';
                if (!name) return askFor(t('Which Crop?','କେଉଁ ଫସଲ?'),Object.entries(CROP_LABELS).map(([id,v])=>['crop:'+id,v[lang]]));
                if (choice==='soil-range') {
                    res=lookup(cropAliases[desk.crop].split('|')[0]+' soil ph',lang,query);
                } else {
                    if (!desk.district) return askFor(t('Which Odisha District For ','କେଉଁ ଜିଲ୍ଲାରେ ଚାଷ କରିବେ — ')+name+'?');
                    const annual=desk.crop==='sugarcane';
                    if (choice==='estimate' && !annual && !desk.season) return askFor(t('Which Growing Season?','କେଉଁ ଚାଷ ଋତୁ?'),
                        [['season:kharif',t('Kharif','ଖରିଫ')],['season:rabi',t('Rabi','ରବି')],['season:zaid',t('Zaid','ଗ୍ରୀଷ୍ମ')]]);
                    state.crop=desk.crop;
                    state.season=choice==='estimate' && !annual ? desk.season : null;
                    state.lastDistrict=desk.district;
                    state.intent=null;
                    const intent={estimate:'yield',expense:'cost',growing:'calendar'}[choice];
                    const raw=desk.acres ? desk.acres+' acres' : '';
                    res=lookup(intent+(year?' '+year:''),lang,raw);
                    if (choice==='estimate' && !desk.acres && res?.text.includes('kg/ha')) {
                        return askFor(res.text+'\n'+t('How Many Acres Are You Planting?','କେତେ ଏକରରେ ଚାଷ କରିବେ?'));
                    }
                }
            } else if (choice==='soil-fit') {
                const current=soilTypes.find(([key])=>key===desk.soil);
                if (!current) return askFor(t('Which Soil Type Do You Have?','ଆପଣଙ୍କ ମାଟିର ପ୍ରକାର କଣ?'),
                    soilTypes.map(([id,v])=>['soil:'+id,t(v.nameEn,v.nameOr)]));
                res=lookup(normalizeText(current[1].nameEn),lang,query);
            } else if (choice==='stats-overall') {
                desk.topic='agri-stats';
                res=agriStatsStatewide(lang,'overview');
            } else if (choice==='stats-members') {
                desk.topic='agri-stats';
                res=agriStatsStatewide(lang,'members');
            } else if (choice==='stats-blocks') {
                desk.topic='agri-stats';
                res=agriStatsStatewide(lang,'blocks');
            } else if (choice==='stats-district') {
                desk.topic='agri-stats';
                if (!district) return askFor(t('Which Odisha District?','ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା?'));
                res=agriStatsDistrict(district,lang,'overview');
            } else if (choice==='stats-compare') {
                desk.topic='agri-stats';
                if (foundDistricts.length>=2) {
                    desk.compareFirst=null;
                    res=agriStatsCompare(foundDistricts[0],foundDistricts[1],lang);
                } else if (foundDistricts.length===1 && desk.compareFirst && desk.compareFirst!==foundDistricts[0]) {
                    const first=desk.compareFirst;
                    desk.compareFirst=null;
                    res=agriStatsCompare(first,foundDistricts[0],lang);
                } else if (foundDistricts.length===1) {
                    desk.compareFirst=foundDistricts[0];
                    return askFor(t(`Which second Odisha district would you like to compare with ${statDistrictName(foundDistricts[0],lang)}?`,`${statDistrictName(foundDistricts[0],lang)} ସହିତ କେଉଁ ଦ୍ୱିତୀୟ ଓଡ଼ିଶା ଜିଲ୍ଲା ତୁଳନା କରିବେ?`));
                } else {
                    desk.compareFirst=null;
                    return askFor(t('Which two Odisha districts would you like to compare? (e.g. Koraput and Rayagada)','କେଉଁ ଦୁଇଟି ଓଡ଼ିଶା ଜିଲ୍ଲା ତୁଳନା କରିବେ? (ଉଦାହରଣ: କୋରାପୁଟ ଏବଂ ରାୟଗଡ଼ା)'));
                }
            } else if (['rain','history','area','district','irrigation'].includes(choice)) {
                if (!desk.district) return askFor(t('Which Odisha District?','ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲା?'));
                state.lastDistrict=desk.district;
                state.intent=null;
                const metric = choice==='district' ? 'crop calendar' : ['rain','history'].includes(choice)?'rainfall':'statistics';
                res=lookup(metric+(year?' '+year:''),lang,query);
            } else if (choice==='budget') {
                res=known('expenses');
                if (res) res.text+='\n'+t('Profit Is Estimated Revenue Minus Costs. Returns Are Not Guaranteed.','ଆୟରୁ ଖର୍ଚ୍ଚ କାଟିଲେ ଲାଭ ମିଳେ । ଲାଭ ନିଶ୍ଚିତ ନୁହେଁ ।');
            } else if (choice==='finance') {
                res=known('government-schemes');
                if (res) res.text=t('Explore PM-KISAN Or CM-KISAN For Financial Support. Check Eligibility Before Applying.','ଆର୍ଥିକ ସହାୟତା ପାଇଁ PM-KISAN ବା CM-KISAN ଦେଖନ୍ତୁ । ଆବେଦନ ପୂର୍ବରୁ ଯୋଗ୍ୟତା ଯାଞ୍ଚ କରନ୍ତୁ ।');
            } else if (choice==='lab') {
                res=known('office-address');
                if (res) res.text=t('Agri-Tech & Digital Farming Lab','କୃଷି ପ୍ରଯୁକ୍ତି ଓ ଡିଜିଟାଲ୍ ଚାଷ ପ୍ରୟୋଗଶାଳା')+' · '+res.text;
            } else if (choice) {
                const id=({forecast:'weather-updates',article:'agrotoday-news',read:'agrotoday-news'})[choice] || choice;
                res=known(id) || handleSchemeDetail(id,lang);
                if (res && choice==='article') res.text=t('The Featured Kharif Checklist Covers Field Preparation, Moisture And Nutrient Care For Paddy And Mandia.','ଧାନ ଓ ମାଣ୍ଡିଆ ପାଇଁ ଖରିଫ ତାଲିକାରେ ଜମି ପ୍ରସ୍ତୁତି, ଆର୍ଦ୍ରତା ଓ ପୋଷଣ ବିଷୟରେ ପଢ଼ନ୍ତୁ ।');
                if (res && choice==='read') res.text=t('Choose News In The Navigation Bar To Browse AgroToday Articles On Crops, Soil And Weather.','ଫସଲ, ମାଟି ଓ ପାଣିପାଗ ସମ୍ପର୍କିତ AgroToday ଲେଖା ପଢ଼ିବାକୁ ସମ୍ବାଦ ବାଛନ୍ତୁ ।');
                if (res && choice==='forecast') res.text=t('Select Your District To View The Five-Day Forecast For Its Headquarters When Weather Data Is Available.','ତଥ୍ୟ ଉପଲବ୍ଧ ଥିଲେ ଜିଲ୍ଲା ମୁଖ୍ୟାଳୟର ପାଞ୍ଚ ଦିନର ପୂର୍ବାନୁମାନ ଦେଖିବାକୁ ଜିଲ୍ଲା ବାଛନ୍ତୁ ।');
            }
            if (!res) {
                res=this.ask(query,{lang});
                const answer=res.replies?.at(-1)||res;
                if (answer.context?.topic==='products') return {...res,choices:answer.choices,context:answer.context};
                const category=records.find(r=>r.id===answer.matchedId)?.category;
                const page=answer.link?.split('.')[0];
                desk.topic=({'crop-advisory':'crop','soil-health-tips':'soil','weather-updates':'weather',
                    'government-schemes':'schemes','farming-data':'data',news:'news',contact:'contact',
                    'pesticide-marketplace':'upcoming','equipment-rental':'upcoming',about:'contact'})[page] || null;
                if (answer.link==='home.html#odisha-map') desk.topic='agri-stats';
                if (category==='upcoming-services') desk.topic='upcoming';
                if (answer.type==='clarify' && state.intent==='yield') {
                    desk.waiting='estimate';
                    desk.requestYear=explicitYear;
                }
            } else {
                res.actions=actionsFor(res,lang);
            }
            const last=res.replies?.at(-1)||res;
            if (!['clarify','prompt'].includes(last.type)) {
                const group=desk.topic;
                const options=group ? menu(group,lang).choices : [
                    ['tools',t('Which Services Are Available?','କେଉଁ ସେବା ଅଛି?')],
                    ['contact-team',t('How Can I Contact You?','କିପରି ଯୋଗାଯୋଗ କରିବି?')]
                ];
                if (group==='soil') options.splice(0,options.length,
                    ['soil-fit',t('Which Crops Are Suitable For My Soil?','ମୋ ମାଟି ପାଇଁ କେଉଁ ଫସଲ ଉପଯୁକ୍ତ?')],
                    ['soil-improve',t('How Do I Improve My Soil?','ମାଟିର ଗୁଣ କିପରି ସୁଧାରିବି?')],
                    ['soil-testing',t('How Do I Book A Soil Test?','ମାଟି ପରୀକ୍ଷା କିପରି ବୁକ୍ କରିବି?')]);
                if (group==='crop' && name) options.unshift(...cropChoices.map(([id,en,od])=>[id,t(en,od)]));

                if (choice==='finance') options.unshift(['pm-kisan','PM-KISAN'],['cm-kisan-odisha','CM-KISAN']);
                const prompts = {
                    growing:['When Can I Grow This Crop?','ଏହି ଫସଲ କେବେ ଚାଷ କରିବି?'],
                    'soil-range':['Which Soil pH Suits This Crop?','ଏହି ଫସଲ ପାଇଁ କେଉଁ pH ଉପଯୁକ୍ତ?'],
                    estimate:['What Yield Can I Expect?','କେତେ ଅମଳ ହୋଇପାରେ?'],
                    expense:['What Is The Cost Reference?','ଖର୍ଚ୍ଚର ଆଧାର କଣ?'],
                    'smart-picks':['How Do I Choose A Crop?','ଫସଲ କିପରି ବାଛିବି?'],
                    'crop-analysis':['How Can I Analyze One Crop?','ଗୋଟିଏ ଫସଲର ବିଶ୍ଳେଷଣ କିପରି କରିବି?'],
                    rain:['How Much Rain Fell?','କେତେ ବର୍ଷା ହୋଇଥିଲା?'],
                    forecast:['Where Is The Forecast?','ପୂର୍ବାନୁମାନ କେଉଁଠି ଅଛି?'],
                    alerts:['Are Farming Alerts Official?','ଚାଷ ସତର୍କତା ସରକାରୀ କି?'],
                    'weather-updates':['How Do I Check Local Weather?','ସ୍ଥାନୀୟ ପାଣିପାଗ କିପରି ଦେଖିବି?'],
                    finance:['Which Schemes Offer Financial Help?','କେଉଁ ଯୋଜନାରେ ଆର୍ଥିକ ସହାୟତା ମିଳେ?'],
                    pmfby:['How Does Crop Insurance Work?','ଫସଲ ବୀମା କିପରି କାମ କରେ?'],
                    'odisha-farm-mechanization':['Is Equipment Support Available?','ଯନ୍ତ୍ରପାତି ସହାୟତା ଅଛି କି?'],
                    district:['What Does My District Grow?','ମୋ ଜିଲ୍ଲାରେ କଣ ଚାଷ ହୁଏ?'],
                    history:['What Was The Annual Rainfall?','ବାର୍ଷିକ ବର୍ଷା କେତେ ଥିଲା?'],
                    irrigation:['How Much Land Is Irrigated?','କେତେ ଜମି ଜଳସେଚିତ?'],
                    'agrotoday-news':['What Is AgroToday?','AgroToday କଣ?'],
                    article:['What Can I Read About Crops?','ଫସଲ ବିଷୟରେ କଣ ପଢ଼ିବି?'],
                    read:['Where Can I Read The News?','ସମ୍ବାଦ କେଉଁଠି ପଢ଼ିବି?'],
                    'pesticide-marketplace':['Can I Order Pesticides?','କୀଟନାଶକ କିଣିପାରିବି କି?'],
                    'equipment-rental':['Can I Rent Equipment?','ଯନ୍ତ୍ର ଭଡ଼ାରେ ମିଳିବ କି?'],
                    tools:['Which Services Are Available?','କେଉଁ ସେବା ଉପଲବ୍ଧ?'],
                    'contact-team':['How Do I Contact Your Team?','କିପରି ଯୋଗାଯୋଗ କରିବି?'],
                    'office-address':['Where Is Your Office?','କାର୍ଯ୍ୟାଳୟ କେଉଁଠି?'],
                    'whatsapp-support':['Can I Use WhatsApp?','ହ୍ୱାଟ୍ସଆପ୍ ବ୍ୟବହାର କରିପାରିବି କି?'],
                    'stats-overall':['Show Overall Odisha Statistics','ଓଡ଼ିଶାର ସମୁଦାୟ ପରିସଂଖ୍ୟାନ ଦେଖାନ୍ତୁ'],
                    'stats-district':['Check District Statistics','ଜିଲ୍ଲାଭିତ୍ତିକ ପରିସଂଖ୍ୟାନ ଦେଖନ୍ତୁ'],
                    'stats-members':['Total Farmer Members In Odisha','ଓଡ଼ିଶାରେ ମୋଟ ଚାଷୀ ସଦସ୍ୟ କେତେ?'],
                    'stats-blocks':['How Many Blocks Are Covered?','କେତେ ବ୍ଲକ୍ ଅନ୍ତର୍ଭୁକ୍ତ ଅଛି?'],
                    'stats-compare':['Compare Two Districts','ଦୁଇଟି ଜିଲ୍ଲା ତୁଳନା କରନ୍ତୁ']
                };
                res.choices=options.filter(([id])=>id!==choice && (choice || 'ks-'+id!==last.matchedId) &&
                    'dataset-scheme-'+id!==last.matchedId).slice(0,3)
                    .map(([id,label])=>[id,prompts[id]?t(...prompts[id]):label]);
                res.quickReplies=null;
            }
            res.context={...desk};
            return res;
        }

        return {
            help, restoreDesk, selectLanguage,
            getLanguage: () => chosen,
            ask(raw, options={}) {
                const query = typeof raw==='string' ? raw.trim().slice(0,300) : '';
                const lang = resolveLang(query,options.lang);
                const parts = questions.has(normalizeText(query)) || (!/[?？।;].+/.test(query) && productIntent(normalizeText(query))==='compare') ? [query] : query.split(/[?？।;]+\s*|\s+(?:and|also|ଏବଂ|au)\s+(?=how |where |what |which |can |do |check weather|weather|contact|soil|crop advisory|government schemes|କିପରି|କେଉଁ|ମାଟି|ପାଣିପାଗ)/i)
                    .map(s=>s.trim()).filter(Boolean).slice(0,4);
                const replies = (parts.length?parts:['']).map(q=>{
                    const res=answer(q,options);
                    if (!safeRoute(res.link)) res.link=null;
                    res.actions ??= actionsFor(res,lang);
                    return res;
                });
                if (replies.length===1) return replies[0];
                const actions = new Map(replies.flatMap(r=>r.actions.map(a=>[a.link,a])));
                return {type:'multi',text:replies.map(r=>r.text).join('\n\n'),actions:[...actions.values()],replies};
            },
            resetContext,
            getContext: () => ({ ...state }),
            _internals: { normalizeText, tokenize, levenshtein, detectDistrict, detectDistricts }
        };
    }

    return { menu, currentBrand, finishChat, languagePrompt, safeRoute, createEngine, normalizeText, tokenize, levenshtein };
});
