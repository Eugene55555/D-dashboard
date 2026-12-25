const test = require('node:test');
const assert = require('node:assert/strict');
const day='2026-12-01';
function fixture(){return {meta:{account:{currency:'USD'},fact_currencies:['USD']},kdp:{currency:'USD',catalog:[{asin:'A',title:'Book'}]},campaigns:[],
 orders:{days:[{date:day,units_by_asin:{A:3},royalties:[{asin:'A',royalty:12,revenue:60,refunds:0,units:3}]}]},
 coverage:['product_day','campaign_day'].map(dataset=>({date:day,dataset,status:'OK',rows:1,spend:6})),
 facts:{product_day:[[day,'c','g','a','A','AMAZON.COM',40,4,6,1,40,2]],campaign_day:[[day,'c',40,4,6,1,40,2]]}}}
function calc(d){return require('../app/static/business.js').calculate(d,day,day,(_,kind)=>kind==='price'?20:4)}
test('units not orders; actual royalty and two denominators',()=>{
 const m=calc(fixture());assert.equal(m.organic,1);assert.equal(m.acos,15);assert.equal(m.tacos,10);assert.equal(m.net,6);assert.equal(m.adRoyalty,8);assert.equal(m.books[0].adsUnits,2);
});
test('no false zero on missing coverage or KDP',()=>{let d=fixture();d.coverage=[];assert.equal(calc(d).net,null);d=fixture();d.orders.days=[];assert.equal(calc(d).organic,null);assert.equal(calc(d).tacos,null)});
test('coverage mismatch suppresses product attribution but not valid account metrics',()=>{
 const d=fixture();d.facts.product_day[0][11]=1;
 const m=calc(d);assert.equal(m.books[0].adsUnits,null);assert.equal(m.adRoyalty,null);assert.equal(m.acos,15);
});
test('no division by zero, no currency mixing',()=>{
 const d=fixture();d.orders.days[0].royalties=[];assert.equal(calc(d).burden,null);
 d.meta.fact_currencies=['USD','GBP'];assert.equal(calc(d).net,null);
});
test('missing ASIN attribution cannot become zero earned royalties',()=>{
 const d=fixture();d.facts.product_day[0][4]='';assert.equal(calc(d).adRoyalty,null);
});
test('null audit spend does not establish zero spend',()=>{
 const d=fixture();d.coverage[1].spend=null;d.facts.campaign_day[0][4]=0;assert.equal(calc(d).spend,null);
});
test('negative attribution differences remain signed',()=>{let d=fixture();d.orders.days[0].units_by_asin.A=1;assert.equal(calc(d).organic,-1)});
test('partial KDP sums common days instead of blanking the summary',()=>{
 const d=fixture(),next='2026-12-02';
 d.facts.campaign_day.push([next,'c',100,10,30,1,40,2]);
 d.coverage.push({date:next,dataset:'campaign_day',status:'OK',rows:1,spend:30});
 const m=require('../app/static/business.js').calculate(d,day,next,(_,kind)=>kind==='price'?20:4);
 assert.equal(m.days,2);assert.equal(m.commonDays,1);
 assert.equal(m.royalty,12);assert.equal(m.spend,6);assert.equal(m.net,6);
});
