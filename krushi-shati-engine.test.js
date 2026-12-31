'use strict';
// Run with node --test krushi-shati-engine.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('./krushi-shati-engine');
const files = {
    knowledge:'krushi-shati-knowledge', districtStats:'odisha-district-statistics',
    agriStats:'odisha-fpo-statistics',
    rainfallData:'odisha-rainfall', schemesData:'government-schemes',
    history:'odisha-district-history', monthly:'odisha-district-monthly-rainfall',
    soil:'soil-health-guidance', calendar:'odisha-crop-calendar', varieties:'odisha-crop-varieties',
    water:'odisha-crop-water-requirements', costs:'crop-cultivation-cost', advisory:'crop-advisory'
};
const data = Object.fromEntries(Object.entries(files).map(([key,name])=>[key,require('./assets/data/'+name+'.json')]));
const create = () => api.createEngine(data);
for (const r of data.knowledge.records) {
    test(r.id,()=>{
        for (const lang of ['en','or']) {
            const key = lang==='or'?'Or':'En';
            const res = create().ask(r['question'+key],{lang});
            assert.equal(res.matchedId,r.id);
            assert.equal(res.text,r['answer'+key]);
            if (['ks-market-prices','ks-pest-disease-help'].includes(r.id)) assert.deepEqual(res.actions,[]);
            else assert(api.safeRoute(r.pageLink));
        }
    });
}
for (const lang of ['en','or']) test('Language '+lang,()=>{
    const e = create();
    assert.equal(e.getLanguage(),null);
    assert.deepEqual(api.languagePrompt(lang).options,lang==='or'?['or','en']:['en','or']);
    assert.equal(e.selectLanguage(lang),true);
    const r=data.knowledge.records[0];
    assert.equal(e.ask(r.questionOr).text,lang==='or'?r.answerOr:r.answerEn);
    e.selectLanguage('en');
    assert.equal(e.ask(r.questionOr).text,r.answerEn);
    e.resetContext();
    assert.equal(e.getLanguage(),null);
});
for (const [q,id] of Object.entries({
    'Mati parikhya kemiti karibi?':'ks-soil-testing','Mo mati pain kana bhala?':'ks-soil-improve',
    'Dhana chasa kemiti karibi?':'ks-smart-picks','Tumara office kouthi?':'ks-office-address',
    'Soil testing booking kemiti karibi?':'ks-soil-testing','Siol testing':'ks-soil-testing',
    'ପାଣିପାଗ':'ks-weather-updates','ମାଟି ପରୀକ୍ଷା':'ks-soil-testing',
    'Is Soil pH Compulsory?':'ks-soil-ph-optional','What services do you provide?':'ks-platform-overview',
    'Which Crops Are Supported In Koraput?':'dataset-district-koraput',
    'red soil crops':'dataset-soil-info','paddy pH':'dataset-soil-info',
    'paddy varieties':'dataset-variety','maize water requirement':'dataset-water',
    'Koraput paddy cost':'dataset-cost','Kharif maize productivity Koraput':'dataset-yield',
    'PM-KISAN':'dataset-scheme-pm-kisan','mandi prices':'ks-market-prices',
    'Pest & Disease Help':'ks-pest-disease-help'
})) test(q,()=>assert.equal(create().ask(q).matchedId,id));
test('Soil Follow-Up And Topic Change',()=>{
    const e=create();
    for(const q of ['Tell Me About Soil Health','How Do I Book It?']){
        const r=e.ask(q);
        assert.deepEqual(r.actions.map(a=>a.link),['soil-health-tips.html','soil-health-tips.html#soil-test']);
        if(q.includes('Book')) assert.match(r.text,/preview/i);
    }
    assert.equal(e.ask('Where Is Your Office?').matchedId,'ks-office-address');
    assert.equal(e.ask('How do I book it?').matchedId,undefined);
});
test('Multiple Questions',()=>{
    const r=create().ask('Where Is Your Office? How Do I Book A Soil Test?');
    assert.equal(r.replies.length,2);
    assert(r.actions.some(a=>a.link.endsWith('#soil-test')));
});
test('Rain Years And Districts',()=>{
    const e=create();
    for(const y of Object.values(data.history.years)){
        assert.equal(Object.keys(y.districts).length,30);
        for(const [d,row] of Object.entries(y.districts)){
            const r=e.ask(d+' rainfall '+y.rainYear);
            assert(r.text.includes(row[4]+' mm'),r.text);
            assert(e.ask('July rainfall '+d+' '+y.rainYear).text.includes((y.rainYear===data.rainfallData.year?data.rainfallData.districts[d].months:data.monthly.years[y.rainYear].districts[d])[6]+' mm'));
        }
    }
    assert.match(e.ask('Koraput rainfall 2014').text,/No Verified/);
});
test('Legacy Rainfall',()=>assert(api.createEngine({rainfallData:data.rainfallData}).ask('Koraput rainfall').text.includes(data.rainfallData.districts.koraput.annual)));
test('Clarification',()=>{
    const e=create();
    assert.equal(e.ask('maize productivity').type,'clarify');
    assert.match(e.ask('Koraput').text,/kg\/ha/);
});
test('Missing Inputs And Unsafe Routes',()=>{
    const e=api.createEngine({knowledge:{records:[null]},schemesData:{schemes:{}},history:{years:{}}});
    assert.equal(e.ask(null).type,'prompt');
    assert.equal(e.ask('astronomy and satellites').type,'fallback');
    assert.match(e.ask('Koraput rainfall').text,/No Verified/);
    for(const url of ['javascript:alert(1)','//other.site','home.html#bad','data:text/html,','../contact.html']) assert(!api.safeRoute(url));
});
test('Unsupported Request',()=>assert.equal(create().ask('Who won the football world cup?').type,'fallback'));

test('Acreage Conversions',()=>{
    const e=create();
    const rate=data.costs.inrPerAcre.koraput.paddy;
    const kg=data.districtStats.districts.koraput.crops.find(row=>row[0]==='paddy'&&row[1]==='kharif')[3];
    const fmt=n=>n.toLocaleString('en-IN',{maximumFractionDigits:2});
    assert(e.ask('Koraput kharif paddy yield for 1.25 acres').text.includes(fmt(kg*1.25*.40468564224)+' kg'));
    assert(e.ask('Koraput paddy cost 1.25 acres').text.includes(fmt(rate*1.25)));
});
test('No Unrelated Promotion',()=>{
    assert.equal(create().ask('I want to know how to buy a car').type,'fallback');
    assert.equal(create().ask('crop advisry').matchedId,'ks-crop-advisory');
    assert.equal(create().ask('How to book soil test and check weather').replies.length,2);
});
test('Scheme Follow-Up',()=>{
    const e=create();
    e.ask('PM-KISAN');
    assert(e.ask('Which documents?').text.includes(data.schemesData.schemes[0].documentsEn[0]));
});
test('District Follow-Up And Language',()=>{
    const e=create();
    e.selectLanguage('or');
    assert.match(e.ask('Koraput rainfall 2024').text,/କୋରାପୁଟ/);
    e.selectLanguage('en');
    assert.match(e.ask('2022').text,/Koraput.*2022/);
});
test('No District Or Year Substitution',()=>{
    assert.match(create().ask('Koraput paddy productivity 2019').text,/No Verified/);
    assert.match(create().ask('Koraput rainfall 2019').text,/No Verified/);
});
test('Deep Link Targets',()=>{
    const fs=require('node:fs');
    for(const q of ['Soil Health','Crop Advisory','Office','Privacy Policy','Where Is Your Office?']) {
        const reply=create().ask(q);
        for (const action of reply.actions) {
            assert(api.safeRoute(action.link));
            if(!action.link.startsWith('https://'))assert(fs.existsSync(action.link.split('#')[0]));
        }
    }
});

test('All Stored Variations Resolve To Their Own Record',()=>{
    const e=create();
    for(const r of data.knowledge.records) {
        for(const q of [...r.variations,...r.romanOdia]) assert.equal(e.ask(q).matchedId,r.id,q);
    }
});
test('Month And Year Follow The District Comparison',()=>{
    const e=create();
    e.ask('July rainfall for Koraput 2021');
    assert.match(e.ask('And Puri?').text,/Puri.*July 2021/);
});

for (const lang of ['en','or']) {
    test('V3 Menu Coverage '+lang,()=>{
        const main=api.menu('main',lang);
        assert.equal(main.choices.length,12);
        assert.equal(api.menu('unknown',lang),null);
        for (const [topic] of main.choices) {
            const menu=api.menu(topic,lang);
            assert(menu.choices.length>=3);
            for (const [id,label] of menu.choices) {
                const e=create();
                e.selectLanguage(lang);
                e.restoreDesk({topic});
                const res=e.help(label,id);
                assert(res.text && !/undefined|NaN/.test(res.text),id);
                assert.notEqual(res.type,'fallback',id);
                if (res.type!=='clarify') assert([2,3].includes(res.choices.length),id);
                assert.equal(res.context.topic,topic,id);
                for(const a of res.actions||[]) assert(api.safeRoute(a.link));
            }
        }
    });
    test('V3 Typed Interruption And Soil Options '+lang,()=>{
        const e=create();
        e.selectLanguage(lang);
        e.restoreDesk({topic:'weather'});
        const r=e.help(lang==='or'?'ମାଟି ସ୍ୱାସ୍ଥ୍ୟ':'Tell Me About Soil Health');
        assert.equal(r.context.topic,'soil');
        assert.deepEqual(r.choices.map(a=>a[0]),['soil-fit','soil-improve','soil-testing']);
        const next=e.help('Mati parikhya kemiti karibi?');
        assert(next.actions.some(a=>a.link==='soil-health-tips.html#soil-test'));
        assert.equal(e.help('Tumara office kouthi?').context.topic,'contact');
    });
    test('V3 Guided Yield Across Sessions '+lang,()=>{
        const e=create();
        e.selectLanguage(lang);
        const info=e.help(lang==='or'?'ଧାନ':'I Want To Know About Paddy');
        assert.equal(info.choices.length,5);
        const r=e.help(info.choices[2][1],'estimate');
        assert.equal(r.context.waiting,'estimate');
        const district=e.help('Koraput');
        assert.equal(district.choices.length,3);
        const next=create();
        next.selectLanguage(lang);
        next.restoreDesk(JSON.parse(JSON.stringify(district.context)));
        const season=next.help('Kharif','season:kharif');
        assert.equal(season.type,'clarify');
        const result=next.help(lang==='or'?'୨.୫':'2.5');
        assert.equal(result.matchedId,'dataset-yield');
        assert.equal(result.context.district,'koraput');
        assert.equal(result.context.acres,2.5);
        assert.equal(result.context.season,'kharif');
        assert.equal(result.context.crop,'paddy');
        assert(result.text.includes('kg/ha'));
        if(lang==='en') assert(result.text.includes('4,897.71 kg'));
        assert.equal(next.help('Expected Yield','estimate').type,'answer');
        assert.equal(next.help('Cost','expense').matchedId,'dataset-cost');
    });
}
test('V3 Roman Odia Crop And Input Switching',()=>{
    const e=create();
    e.selectLanguage('en');
    assert.equal(e.help('Dhana bisayare').choices.length,5);
    assert.equal(e.help('Expected Yield','estimate').type,'clarify');
    assert.equal(e.help('Weather Updates').context.topic,'weather');
    assert.equal(e.help('Contact Us').context.waiting,null);
});
test('V3 End Once And Restart',()=>{
    const e=create(), history=[];
    e.selectLanguage('or');
    e.help('Koraput');
    api.finishChat(history,'or','ନମସ୍କାର!');
    api.finishChat(history,'or','ନମସ୍କାର!');
    assert.equal(history.length,1);
    assert(JSON.parse(JSON.stringify(history))[0].ended);
    e.resetContext();
    assert.equal(e.getLanguage(),null);
    assert.equal(e.getContext().lastDistrict,null);
    e.selectLanguage('en');
    assert.equal(e.help('Expected Yield','estimate').choices.length,7);
});

function sessionHarness() {
    // Isolate the actual storage functions without a browser or a DOM.
    const source=require('node:fs').readFileSync(require.resolve('./krushi-shati-ui.js'),'utf8');
    const vm=require('node:vm');
    const memory=new Map();
    const env=vm.createContext({api,sessionStorage:{
        getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)
    },messagesEl:{childElementCount:0}});
    vm.runInContext(source.slice(source.indexOf('const STORAGE_KEY'),source.indexOf('async function fetchJsonSafe'))+
        source.slice(source.indexOf('const ended ='),source.indexOf('function showMenu'))+
        source.slice(source.indexOf('function resumeNavigation'),source.indexOf('function renderAllMessages')),env);
    return env;
}

test('V3 Session Storage Round Trip And Single Navigation Resume',()=>{
    const env=sessionHarness();
    for(const lang of ['en','or']){
        env.selected=lang;
        const menu=api.menu('soil',lang);
        env.saveHistory([{role:'bot',menu:'soil',...menu}],lang);
        assert.equal(env.loadHistory().items[0].choices.length,5);
        env.saveHistory([{role:'bot',text:'Help',context:{topic:'soil',district:'koraput'}}],lang,'soil-health-tips.html#soil-test');
        const saved=env.loadHistory();
        env.pending=saved.pending;
        env.history=saved.items;
        env.resumeNavigation();
        env.resumeNavigation();
        const restored=env.loadHistory();
        assert.equal(restored.pending,null);
        assert.equal(restored.lang,lang);
        assert.equal(restored.items.length,1);
        assert.equal(restored.items[0].followUp,'back');
        assert.equal(restored.items[0].context.district,'koraput');
        api.finishChat(env.history,lang,'Done');
        env.saveHistory(env.history,lang);
        assert.equal(env.loadHistory().items.at(-1).ended,true);
        env.saveHistory([],null);
        assert.equal(env.loadHistory().items.length,0);
        assert.equal(env.loadHistory().lang,null);
    }
});
test('V3 No Substitution For Unavailable Season Or Year',()=>{
    const e=create();
    e.selectLanguage('en');
    e.help('Paddy');
    e.help('Expected Yield','estimate');
    e.help('Koraput');
    assert.match(e.help('Rabi').text,/No Verified/);
    assert.match(e.help('Koraput paddy productivity 2019').text,/No Verified/);
});

test('V4 Product menu, showcase and current homepage navigation',()=>{
    for (const lang of ['en','or']) {
        const e=create();
        e.selectLanguage(lang);
        const topics=api.menu('main',lang).choices.filter(([key])=>key==='products');
        assert.equal(topics.length,1);
        const menu=api.menu('products',lang);
        assert.deepEqual(menu.choices.map(([id])=>id),['drone','device','compare']);
        assert.deepEqual(menu.actions.map(a=>a.link),['product.html','contact.html']);
        const reply=e.help(topics[0][1]);
        assert.deepEqual(reply.choices,menu.choices);
        assert.deepEqual(reply.actions,menu.actions);
        assert.equal(reply.text,menu.text);
        assert.equal(e.help('Product showcase').matchedId,'ks-showcase');
        assert.equal(e.help('Where is Product in Useful Links?').matchedId,'ks-catalog');
        const slides=e.help('Which slide comes first?');
        assert.equal(slides.matchedId,'ks-slides');
        assert.match(slides.text,lang==='or'?/ଡ୍ରୋନ୍.*IoT.*ଉତ୍ପାଦ.*ଆମ ବିଷୟରେ/:/4\.5.*Drone.*Soil Testing Device.*Product.*About Us/);
    }
});

test('V4 Both languages have eight selectable components with working exploration anchors',()=>{
    const fs=require('node:fs');
    const parts=data.knowledge.records.filter(r=>r.category==='products' && r.component);
    for (const lang of ['en','or']) {
        const e=create();
        e.selectLanguage(lang);
        for (const [product,count] of [['drone',6],['device',2]]) {
            const list=e.help('',product+'-parts');
            const expected=parts.filter(r=>r.product===product);
            assert.equal(expected.length,count);
            assert.deepEqual(list.choices.map(([id])=>id).sort(),expected.map(r=>r.intent).sort());
            const [page,anchor]=list.link.split('#');
            assert.ok(anchor && fs.readFileSync(require.resolve('./'+page),'utf8').includes('id="'+anchor+'"'));
            for (const [key,label] of list.choices) {
                const record=expected.find(r=>r.intent===key);
                const reply=e.help(label,key);
                assert.equal(reply.context.component,key);
                assert.equal(reply.text,lang==='or'?record.answerOr:record.answerEn);
                assert.equal(reply.link,list.link);
                assert.ok(reply.choices.length && reply.actions.every(a=>api.safeRoute(a.link)));
            }
        }
    }
});

test('V4 Drone spray, rotation, component context and plural product requests',()=>{
    const e=create();
    e.selectLanguage('en');
    assert.equal(e.help('Tell Me About The Drone').matchedId,'ks-drone');
    const spray=e.help('What About Its Spraying System?');
    assert.equal(spray.context.component,'drone-spray');
    assert.match(spray.text,/crop/i);
    assert.equal(e.help('Show Me The Product').actions[0].link,'drone-product.html');
    assert.equal(e.help('How do I rotate it?').matchedId,'ks-drone-demo');
    assert.equal(e.help('What about its motor?').matchedId,'ks-drone-motor');
    assert.equal(e.help('Show the mist over the field').matchedId,'ks-spray-demo');
    assert.equal(e.help('Show me your products').matchedId,'ks-products');
    const comparison=e.help('Compare the drone and soil testing device');
    assert.equal(comparison.matchedId,'ks-compare');
    assert.deepEqual(comparison.actions.map(a=>a.link),['drone-product.html','soil-product.html']);
});

test('V4 Soil demo, readings, guidance and request preview remain distinct',()=>{
    const e=create();
    e.selectLanguage('en');
    assert.equal(e.help('mati testing machine').matchedId,'ks-device');
    assert.equal(e.help('How does it work?').matchedId,'ks-device-demo');
    assert.equal(e.help('How do I rotate it?').matchedId,'ks-device-parts');
    assert.match(e.help('Are its readings live?').text,/illustrative/i);
    for (const key of ['ph','moisture','light']) assert.equal(e.help('What about its '+key+'?').matchedId,'ks-device-'+key);
    assert.equal(e.help('Show me its page').link,'soil-product.html');
    assert.equal(e.help('Soil health tips').matchedId,'ks-soil-health-tips');
    assert.equal(e.help('Mati pariksha').matchedId,'ks-soil-testing');
    assert.ok(e.help('Book a soil test').actions.some(a=>a.link==='soil-health-tips.html#soil-test'));
});

test('V4 Unknown hardware and commercial details offer verified contacts and the selected product',()=>{
    const e=create();
    e.selectLanguage('en');
    for (const [name,page,questions] of [
        ['farming drne','drone-product.html',['Battery life?','What is the tank capacity?','flight time']],
        ['Soil sensor','soil-product.html',['Sensor accuracy?','Is it waterproof?','Bluetooth?']]
    ]) {
        assert.equal(e.help(name).link,page);
        for (const q of [...questions,'How much does it cost?','Can I buy it?','Is it available?','Warranty?','Training?','Delivery?']) {
            const r=e.help(q);
            assert.equal(r.matchedId,questions.includes(q)?'ks-specs':'ks-enquiry',q);
            assert.deepEqual(r.actions.map(a=>a.link),['contact.html','https://wa.me/919438754108',page]);
            assert.equal(r.context.enquiry,true);
            assert.equal(r.context.product,page.startsWith('drone')?'drone':'device');
            assert.match(r.text,/not published|does not give verified/);
        }
    }
});

test('V4 Roman Odia and Odia follow-ups respect the independent chat language',()=>{
    const e=create();
    e.selectLanguage('or');
    for (const [q,id] of [['krushi dron','drone'],['ମୋଟର୍ କଣ କରେ','drone-motor'],['dam kete','enquiry'],
        ['drone spray dekha','spray-demo'],['ମାଟି ପରୀକ୍ଷା ଯନ୍ତ୍ର','device'],['mati re kete probe pase','device-probes'],
        ['sensor kete sathik','specs'],['ଏହାର ପୃଷ୍ଠା ଦେଖାନ୍ତୁ','device']]) {
        const r=e.help(q);
        assert.equal(r.matchedId,'ks-'+id,q);
        assert.match(r.text,/[ଅ-୿]/);
        assert.ok(r.choices.every(([,label])=>/[ଅ-୿]/.test(label)));
    }
    e.selectLanguage('en');
    const alias=e.help('Ama Krushi');
    assert.match(alias.text,/Mo Krushi/);
    assert.doesNotMatch(alias.text,/Ama Krushi/);
});

test('V4 Product routes resume once with contextual choices, Ask Another and End Chat',()=>{
    for (const lang of ['en','or']) for (const [product,page] of [
        ['products','product.html'],['drone','drone-product.html'],['device','soil-product.html']
    ]) {
        const env=sessionHarness();
        const e=create();
        e.selectLanguage(lang);
        const reply=e.help('Compare our products');
        env.saveHistory([{role:'bot',...reply}],lang,page);
        const saved=env.loadHistory();
        env.selected=saved.lang;
        env.history=saved.items;
        env.pending=saved.pending;
        env.engine=null;
        env.resumeNavigation();
        env.resumeNavigation();
        const restored=env.loadHistory();
        assert.equal(restored.lang,lang);
        assert.equal(restored.pending,null);
        assert.equal(restored.items.length,1);
        const last=restored.items[0];
        assert.equal(last.followUp,product+'Back');
        assert.equal(last.context.product,product==='products'?null:product);
        const other=create();
        other.selectLanguage(lang);
        other.restoreDesk(last.context);
        assert.equal(other.help('How much does it cost?').link,page);
        assert.equal(last.choices[0][0],{drone:'drone-parts',device:'device-demo',products:'drone'}[product]);
        let focused=false;
        env.inputEl={focus(){ focused=true; }};
        env.askAnother();
        assert.ok(focused);
        assert.equal(env.history.length,1);
        api.finishChat(env.history,lang,'Done');
        api.finishChat(env.history,lang,'Done');
        assert.equal(env.history.filter(item=>item.ended).length,1);
        other.resetContext();
        assert.equal(other.getLanguage(),null);
    }
});

// ==========================================
// V5 AGRICULTURAL STATISTICS TESTS
// ==========================================
const toOdia = n => String(Math.round(n).toLocaleString('en-IN')).replace(/\d/g, d => String.fromCharCode(0x0B66 + Number(d)));
const toEn = n => Math.round(n).toLocaleString('en-IN');

test('V5 Shared dataset structure matches all 30 districts with no stale beneficiaries fallback',()=>{
    assert.equal(Object.keys(data.agriStats.districts).length,30);
    assert.equal(data.agriStats.statewide.districts,30);
    assert.equal(data.agriStats.statewide.members,359341);
    assert.equal(data.agriStats.statewide.blocks,312);
    const sumMembers=Object.values(data.agriStats.districts).reduce((s,d)=>s+d.members,0);
    assert.equal(sumMembers,data.agriStats.statewide.members);
    // Zero hardcoded external source names/URLs shown in chatbot responses.
    const e=create();
    e.selectLanguage('en');
    const r=e.ask('Show overall Odisha statistics');
    assert.doesNotMatch(r.text,/fpoodisha|https?:\/\/|portal|nic\.in|citation|source:/i);
});

test('V5 Statewide statistics EN, OR, Roman Odia, and published block count (312 not 333)',()=>{
    const sw=data.agriStats.statewide;
    const eEn=create();
    eEn.selectLanguage('en');
    for(const q of ['How many farmer members are there in Odisha?','How many blocks are covered?','Show overall Odisha statistics.']){
        const r=eEn.ask(q);
        assert.equal(r.matchedId,'dataset-agri-stats-odisha',q);
        assert.equal(r.link,'home.html#odisha-map',q);
        assert.match(r.text,/membership|member/i,q);
        assert.match(r.text,/not the total farmer population/i,q);
        assert.match(r.text,/not .*Mo Krushi registered users/i,q);
        assert.doesNotMatch(r.text,/333/,q);
    }
    assert(eEn.ask('Show overall Odisha statistics').text.includes(toEn(sw.members)));
    assert(eEn.ask('Show overall Odisha statistics').text.includes(toEn(sw.districts)));
    assert(eEn.ask('Show overall Odisha statistics').text.includes(toEn(sw.blocks)));

    const eOr=create();
    eOr.selectLanguage('or');
    for(const q of [
        'ଓଡ଼ିଶାରେ ମୋଟ କେତେ ଚାଷୀ ସଦସ୍ୟ ଅଛନ୍ତି?',
        'ଓଡ଼ିଶାରେ କେତେ ବ୍ଲକ୍ ଅନ୍ତର୍ଭୁକ୍ତ ଅଛି?',
        'ଓଡ଼ିଶାର ସମୁଦାୟ ପରିସଂଖ୍ୟାନ ଦେଖାନ୍ତୁ।',
        'Odisha re mota kete chasi sadasya achhanti?',
        'Odisha samudaya parisankhyana dekhao'
    ]){
        const r=eOr.ask(q);
        assert.equal(r.matchedId,'dataset-agri-stats-odisha',q);
        assert.match(r.text,/ଚାଷୀ ସଦସ୍ୟ/,q);
        assert.match(r.text,/ଜନସଂଖ୍ୟା/,q);
        assert.match(r.text,/ପଞ୍ଜୀକୃତ ବ୍ୟବହାରକାରୀ/,q);
        assert.doesNotMatch(r.text,/୩୩୩|333/,q);
    }
    const ovOr=eOr.ask('ଓଡ଼ିଶାର ସମୁଦାୟ ପରିସଂଖ୍ୟାନ ଦେଖାନ୍ତୁ।').text;
    assert(ovOr.includes(toOdia(sw.members)));
    assert(ovOr.includes(toOdia(sw.districts)));
    assert(ovOr.includes(toOdia(sw.blocks)));
});

test('V5 All 30 districts answer membership, blocks, coverage, and overall statistics in EN and OR',()=>{
    const entries=Object.entries(data.agriStats.districts);
    assert.equal(entries.length,30);
    for(const [id,rec] of entries){
        const eEn=create();
        eEn.selectLanguage('en');
        const ovEn=eEn.ask(`Show me ${rec.nameEn} district statistics.`);
        assert.equal(ovEn.matchedId,'dataset-agri-stats-'+id,id);
        assert(ovEn.text.includes(toEn(rec.members)),`${id} EN members`);
        assert(ovEn.text.includes(toEn(rec.blocks)),`${id} EN blocks`);
        const memEn=eEn.ask(`How many farmer members are in ${rec.nameEn}?`);
        assert(memEn.text.includes(toEn(rec.members)),`${id} EN member query`);
        const blkEn=eEn.ask(`How many blocks are covered in ${rec.nameEn}?`);
        assert(blkEn.text.includes(toEn(rec.blocks)),`${id} EN block query`);
        const covEn=eEn.ask(`Is ${rec.nameEn} district covered?`);
        assert.match(covEn.text,/^Yes,/);

        const eOr=create();
        eOr.selectLanguage('or');
        const ovOr=eOr.ask(`${rec.nameOr} ଜିଲ୍ଲାର ପରିସଂଖ୍ୟାନ ଦେଖାନ୍ତୁ`);
        assert.equal(ovOr.matchedId,'dataset-agri-stats-'+id,`${id} OR`);
        assert(ovOr.text.includes(rec.nameOr),`${id} OR name`);
        assert(ovOr.text.includes(toOdia(rec.members)),`${id} OR members`);
        assert(ovOr.text.includes(toOdia(rec.blocks)),`${id} OR blocks`);
    }
});

test('V5 Spelling variations, Roman Odia, mixed EN/OR, and Odia Angul variants',()=>{
    const aliases={
        'anugul':'angul','ଅନୁଗୋଳ':'angul','ଅନୁଗୁଳ':'angul','bolangir':'balangir',
        'baleswar':'balasore','baudh':'boudh','debagarh':'deogarh','kendrapada':'kendrapara',
        'keonjhar':'kendujhar','khurda':'khordha','jeypore':'koraput','jayapur':'koraput',
        'nawarangpur':'nabarangpur','sonepur':'subarnapur','korput':'koraput','ganjm':'ganjam'
    };
    for(const [alias,expected] of Object.entries(aliases)){
        const e=create();
        e.selectLanguage('en');
        const r=e.ask(`Tell me about ${alias} district`);
        assert.equal(r.matchedId,'dataset-agri-stats-'+expected,alias);
    }
    const eMix=create();
    eMix.selectLanguage('or');
    const mix=eMix.ask('Koraput ଜିଲ୍ଲାରେ farmer members କେତେ?');
    assert.equal(mix.matchedId,'dataset-agri-stats-koraput');
    assert(mix.text.includes(toOdia(data.agriStats.districts.koraput.members)));
    const ro=eMix.ask('Ganjam re kete block achhi?');
    assert.equal(ro.matchedId,'dataset-agri-stats-ganjam');
    assert(ro.text.includes(toOdia(data.agriStats.districts.ganjam.blocks)));
});

test('V5 Contextual follow-ups and switching to another district or statewide',()=>{
    const e=create();
    e.selectLanguage('en');
    const r1=e.ask('Tell me about Koraput.');
    assert.equal(r1.matchedId,'dataset-agri-stats-koraput');
    assert(r1.text.includes(toEn(data.agriStats.districts.koraput.members)));
    const r2=e.ask('How many blocks?');
    assert.equal(r2.matchedId,'dataset-agri-stats-koraput');
    assert(r2.text.includes(toEn(data.agriStats.districts.koraput.blocks)));
    const r3=e.ask('And Ganjam?');
    assert.equal(r3.matchedId,'dataset-agri-stats-ganjam');
    assert(r3.text.includes(toEn(data.agriStats.districts.ganjam.blocks)));
    const r4=e.ask('How many farmer members?');
    assert.equal(r4.matchedId,'dataset-agri-stats-ganjam');
    assert(r4.text.includes(toEn(data.agriStats.districts.ganjam.members)));
    // Independent language switch retains Koraput/Ganjam context.
    e.selectLanguage('or');
    const r5=e.ask('How many blocks?');
    assert.equal(r5.matchedId,'dataset-agri-stats-ganjam');
    assert(r5.text.includes(toOdia(data.agriStats.districts.ganjam.blocks)));
    // Switching back to statewide clears district focus.
    const r6=e.ask('Show overall Odisha statistics');
    assert.equal(r6.matchedId,'dataset-agri-stats-odisha');
    assert(r6.text.includes(toOdia(data.agriStats.statewide.blocks)));
});

test('V5 District comparisons, rankings (including ties), and exiting product mode',()=>{
    const e=create();
    e.selectLanguage('en');
    // First enter product mode, then compare two districts — must compare districts, not products.
    assert.equal(e.help('Tell me about the drone').matchedId,'ks-drone');
    const cmp=e.help('Compare Koraput and Rayagada');
    assert.equal(cmp.matchedId,'dataset-agri-stats-compare-koraput-rayagada');
    assert(cmp.text.includes('29,504') && cmp.text.includes('11,271'));
    assert(cmp.text.includes('18,233 more farmer members'));
    assert(cmp.text.includes('3 more blocks'));

    const hi=e.ask('Which district has the highest farmer membership?');
    assert.equal(hi.matchedId,'dataset-agri-stats-max-members');
    assert.match(hi.text,/Balangir.*32,795/);
    const lo=e.ask('Which district has the lowest farmer membership?');
    assert.equal(lo.matchedId,'dataset-agri-stats-min-members');
    assert.match(lo.text,/Jagatsinghpur.*1,675/);
    const mostBlk=e.ask('Which district has the most blocks covered?');
    assert.match(mostBlk.text,/Mayurbhanj.*26/);
    const fewBlk=e.ask('Which district has the fewest blocks covered?');
    assert.match(fewBlk.text,/Boudh.*Deogarh|Deogarh.*Boudh/);
    assert.match(fewBlk.text,/3 blocks/);

    e.selectLanguage('or');
    const cmpOr=e.ask('କୋରାପୁଟ ଏବଂ ରାୟଗଡ଼ା ତୁଳନା କରନ୍ତୁ');
    assert.equal(cmpOr.matchedId,'dataset-agri-stats-compare-koraput-rayagada');
    assert(cmpOr.text.includes('୨୯,୫୦୪') && cmpOr.text.includes('୧୧,୨୭୧'));
});

test('V5 Agricultural Statistics menu flows and missing data graceful handling',()=>{
    for(const lang of ['en','or']){
        const menu=api.menu('agri-stats',lang);
        assert.equal(menu.choices.length,5);
        assert.equal(menu.text,lang==='or'?'📊 କୃଷି ପରିସଂଖ୍ୟାନ':'📊 Agricultural Statistics');
        const e=create();
        e.selectLanguage(lang);
        const promptDist=e.help(menu.choices[1][1],'stats-district');
        assert.equal(promptDist.type,'clarify');
        const kor=e.help(lang==='or'?'କୋରାପୁଟ':'Koraput');
        assert.equal(kor.matchedId,'dataset-agri-stats-koraput');
        const promptCmp=e.help(menu.choices[4][1],'stats-compare');
        assert.equal(promptCmp.type,'clarify');
        const first=e.help(lang==='or'?'କୋରାପୁଟ':'Koraput');
        assert.equal(first.type,'clarify');
        const done=e.help(lang==='or'?'ରାୟଗଡ଼ା':'Rayagada');
        assert.equal(done.matchedId,'dataset-agri-stats-compare-koraput-rayagada');
    }

    // Missing dataset fails gracefully without fabricating figures.
    const empty=api.createEngine({knowledge:data.knowledge,agriStats:null});
    empty.selectLanguage('en');
    assert.match(empty.ask('How many farmer members are there in Odisha?').text,/unavailable/i);
    empty.selectLanguage('or');
    assert.match(empty.ask('କୋରାପୁଟ ଜିଲ୍ଲାରେ କେତେ ଚାଷୀ ସଦସ୍ୟ ଅଛନ୍ତି?').text,/ଉପଲବ୍ଧ ନାହିଁ/);

    // Partial missing district field reports Data Unavailable instead of fabricating.
    const clone=JSON.parse(JSON.stringify(data.agriStats));
    clone.districts.kendujhar.members=null;
    const partial=api.createEngine({knowledge:data.knowledge,agriStats:clone});
    partial.selectLanguage('en');
    const kj=partial.ask('Show me Kendujhar district statistics');
    assert.match(kj.text,/Data Unavailable/);
    assert(kj.text.includes('14'));
});

test('V5 Dynamic synchronization reflects future updates to odisha-fpo-statistics.json',()=>{
    const updated=JSON.parse(JSON.stringify(data.agriStats));
    updated.statewide.members=401234;
    updated.statewide.blocks=314;
    updated.districts.koraput.members=50000;
    const e=api.createEngine({knowledge:data.knowledge,agriStats:updated});
    e.selectLanguage('en');
    const ov=e.ask('Show overall Odisha statistics');
    assert(ov.text.includes('4,01,234'));
    assert(ov.text.includes('314'));
    assert.match(e.ask('Which district has the highest farmer membership?').text,/Koraput.*50,000/);
    e.selectLanguage('or');
    assert(e.ask('ଓଡ଼ିଶାର ସମୁଦାୟ ପରିସଂଖ୍ୟାନ ଦେଖାନ୍ତୁ।').text.includes('୪,୦୧,୨୩୪'));
});

test('Chatbot understands "what" typed with or without the apostrophe',()=>{
    for (const r of data.knowledge.records.filter(r=>r.questionOr.includes('କ’ଣ'))) {
        assert.equal(create().ask(r.questionOr.replace(/କ’ଣ/g,'କଣ'),{lang:'or'}).matchedId,r.id,r.id);
    }
});

test('Chatbot no longer describes a screen, antenna or temperature on the soil device',()=>{
    for (const r of data.knowledge.records.filter(r=>r.id.startsWith('ks-device'))) {
        assert.doesNotMatch(r.answerEn+r.answerOr,/screen|display|antenna|three|temperature|ତାପମାତ୍ରା|ପରଦା|ଆଣ୍ଟେନା|ତିନୋଟି/i,r.id);
    }
});
