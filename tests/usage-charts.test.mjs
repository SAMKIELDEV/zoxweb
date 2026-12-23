// The Usage page's chart arithmetic (lib/usageCharts.ts).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {axisTop,blockLabel,busyTimes,columnsScale,daysUsed,endLabelOffsets,heatLevel,hourLabel,isWeekly,kindTotals,leadingKind,ringParts,showsFreeLine,stepPath,tallestColumn,usageColumns,usageKind,usagePace,USAGE_KINDS} from '../lib/usageCharts.ts';

const day=(n,credits=0,requests=credits?1:0)=>({date:new Date(Date.UTC(2026,8,1+n)).toISOString().slice(0,10),credits,requests});
const sum=list=>list.reduce((a,b)=>a+b,0);
const stack=column=>sum(Object.values(column.kinds));

test('a column is a day, split by kind and always as tall as the day',()=>{
 const daily=[day(0,9,4),day(1),day(2,5,2)];
 const dailyByTool=[{date:daily[0].date,action_type:'chat',credits:3,requests:2},{date:daily[0].date,action_type:'pdfReader',credits:6,requests:2},
  {date:daily[2].date,action_type:'voiceNote',credits:2,requests:1},{date:daily[2].date,action_type:'webSearch',credits:3,requests:1}];
 const columns=usageColumns({days:14,daily,dailyByTool});
 assert.deepEqual(columns[0],{from:daily[0].date,to:daily[0].date,credits:9,requests:4,kinds:{chat:3,media:6,search:0,other:0}});
 assert.deepEqual(columns[1].kinds,{chat:0,media:0,search:0,other:0});
 assert.deepEqual(columns[2].kinds,{chat:2,media:0,search:3,other:0});
 // A backend that sends no per-tool rows, or a tool nobody named: the credits are still there.
 for(const rows of [undefined,[],[{date:daily[0].date,action_type:'brandNewTool',credits:9,requests:4}]]){
  const got=usageColumns({days:14,daily,dailyByTool:rows});assert.deepEqual(got.map(stack),[9,0,5]);assert.equal(got[0].kinds.other,9);
 }
});
test('ninety days become thirteen weeks that end today and lose nothing',()=>{
 const daily=Array.from({length:90},(_,i)=>day(i,i%5,i%3));
 const dailyByTool=daily.filter(d=>d.credits).map(d=>({date:d.date,action_type:'chat',credits:d.credits,requests:d.requests}));
 const weeks=usageColumns({days:90,daily,dailyByTool});
 assert.equal(isWeekly(90),true);assert.equal(isWeekly(30),false);assert.equal(weeks.length,13);
 assert.equal(weeks.at(-1).to,daily.at(-1).date);assert.equal(weeks.at(-1).from,daily.at(-7).date);
 assert.equal(weeks[0].from,daily[0].date);assert.equal(weeks[0].to,daily[5].date);
 for(const key of ['credits','requests'])assert.equal(sum(weeks.map(w=>w[key])),sum(daily.map(d=>d[key])));
 assert.deepEqual(weeks.map(stack),weeks.map(w=>w.credits));
});
test('the tallest column carries its number: the latest on a tie, none when nothing cost credits',()=>{
 const columns=list=>usageColumns({days:7,daily:list.map((credits,i)=>day(i,credits,1)),dailyByTool:[]});
 assert.equal(tallestColumn(columns([1,7,3,7,0])),3);assert.equal(tallestColumn(columns([0,0])),-1);assert.equal(tallestColumn([]),-1);
 assert.equal(daysUsed([day(0,0,2),day(1),day(2,3,1)]),2);
});
test('the axis ends on a round even number at or above the tallest column',()=>{
 for(const [highest,top] of [[0,4],[1,4],[4,4],[5,6],[7,8],[9,10],[10,10],[11,12],[13,16],[15,16],[18.75,20],[21,30],[29,30],[41,50],[89,100],[101,120],[155,160],[161,200],[903,1000],[1001,1200]])assert.equal(axisTop(highest),top,String(highest));
 for(let n=0;n<3000;n++){const top=axisTop(n);assert.ok(top>=n&&top%2===0&&(n<=4||top<=n*1.6),`${n} -> ${top}`);}
 for(const bad of [NaN,-3,undefined])assert.equal(axisTop(bad),4);
});
test('the free line shows only on daily columns, and only when a day came near it',()=>{
 const columns=(max,days=14)=>usageColumns({days,daily:[day(0,max,1)],dailyByTool:[]});
 assert.equal(showsFreeLine(columns(9),14,15),false);assert.equal(showsFreeLine(columns(10),14,15),true);assert.equal(showsFreeLine(columns(200,90),90,15),false);
});
test('the scale covers the tallest day, and the free line with room above it',()=>{
 const columns=list=>usageColumns({days:14,daily:list.map((credits,i)=>day(i,credits,1)),dailyByTool:[]});
 assert.deepEqual(columnsScale(columns([2,9,4]),14,15),{tallest:1,freeLine:false,top:10});
 assert.deepEqual(columnsScale(columns([2,12,4]),14,15),{tallest:1,freeLine:true,top:20});
 assert.deepEqual(columnsScale(columns([2,41,4]),14,15),{tallest:1,freeLine:true,top:50});
 assert.deepEqual(columnsScale(columns([0,0]),14,15),{tallest:-1,freeLine:false,top:4});
});
test('the ring goes once round, with a gap between parts and nothing too thin to see',()=>{
 const parts=ringParts({chat:50,media:49,search:1,other:0},400,3);
 assert.deepEqual(parts.map(p=>p.kind),['chat','media','search']);assert.equal(parts[0].start,0);assert.equal(parts[1].start,200);
 assert.equal(parts[0].length,197);assert.equal(parts[2].length,3);assert.ok(parts.at(-1).start+parts.at(-1).length<=400);
 assert.deepEqual(ringParts({chat:6,media:0,search:0,other:0},400,3),[{kind:'chat',start:0,length:400}]);
 assert.deepEqual(ringParts({chat:0,media:0,search:0,other:0},400,3),[]);
});
test('the leading kind never claims everything unless it took everything',()=>{
 assert.deepEqual(leadingKind({chat:62,media:30,search:8,other:0}),{kind:'chat',label:'Chat',percent:62,only:false});
 assert.equal(leadingKind({chat:999,media:1,search:0,other:0}).percent,99);
 assert.deepEqual(leadingKind({chat:0,media:0,search:6,other:0}),{kind:'search',label:'Search and look-ups',percent:100,only:true});
 assert.equal(leadingKind({chat:5,media:5,search:0,other:0}).kind,'chat');assert.equal(leadingKind({chat:0,media:0,search:0,other:0}),null);
 assert.deepEqual(kindTotals([{action_type:'chat',credits:4},{action_type:'imageGeneration',credits:3},{action_type:'dictionary',credits:0},{action_type:'constructor',credits:2}]),{chat:4,media:3,search:0,other:2});
});
test('the running totals are left out when the days before cannot be compared with',()=>{
 const daily=[day(0,3),day(1),day(2,4)],before=[{date:'x',credits:0},{date:'y',credits:2},{date:'z',credits:2}];
 assert.deepEqual(usagePace({daily,previous:{comparable:true,daily:before}}),{now:[3,3,7],before:[0,2,4]});
 assert.equal(usagePace({daily,previous:{comparable:false,daily:before}}),null);
 assert.equal(usagePace({daily,previous:{comparable:true,daily:before.map(d=>({...d,credits:0}))}}),null);
 assert.equal(usagePace({daily,previous:undefined}),null);
});
test('a running total is drawn as steps from zero to the right edge',()=>{
 assert.equal(stepPath([5,5,10],10),'M0 100V50H33.33V50H66.67V0H100');
 assert.equal(stepPath([],10),'M0 100');
});
test('the names of the two lines never overlap or leave the plot, and keep their order',()=>{
 const at=(now,before)=>endLabelOffsets({now:[now],before:[before]},100,130,18);
 assert.deepEqual(at(100,20),{now:0,before:104});
 for(const [now,before] of [[50,48],[48,50],[50,50],[100,99],[99,100],[0,1],[1,0]]){
  const got=at(now,before);assert.ok(Math.abs(got.now-got.before)>=18-1e-9,`${now}/${before}`);
  for(const value of Object.values(got))assert.ok(value>=0&&value<=130,`${now}/${before}`);
  if(now!==before)assert.equal(got.now<got.before,now>before,`${now}/${before}`);
 }
});
test('busy times need enough requests on enough days, and one square is named only when it clearly leads',()=>{
 const cells=(...list)=>list.map(([weekday,hour,requests])=>({weekday,hour,requests}));
 assert.equal(busyTimes({activeDays:20,cells:cells([2,18,29])}),null);assert.equal(busyTimes({activeDays:7,cells:cells([2,18,300])}),null);
 const clear=busyTimes({activeDays:8,cells:cells([2,18,20],[2,20,5],[7,0,10],[1,23,5])});
 assert.equal(clear.grid.length,7);assert.ok(clear.grid.every(row=>row.length===8));
 assert.equal(clear.grid[1][6],25);assert.equal(clear.grid[6][0],10);assert.equal(clear.grid[0][7],5);assert.equal(clear.busiest,25);assert.deepEqual(clear.lead,{weekday:1,block:6});
 assert.equal(busyTimes({activeDays:9,cells:cells([2,18,20],[3,18,19])}).lead,null);
 // A weekday or an hour that cannot be is ignored, not a crash.
 assert.equal(busyTimes({activeDays:9,cells:cells([2,18,40],[0,5,9],[8,5,9],[3,24,9])}).busiest,40);
 assert.deepEqual([0,3,11,12,18,23,24].map(hourLabel),['12am','3am','11am','12pm','6pm','11pm','12am']);assert.equal(blockLabel(6),'6pm to 9pm');assert.equal(blockLabel(7),'9pm to 12am');
 assert.deepEqual([0,1,25,26,50,75,76,100].map(n=>heatLevel(n,100)),[0,1,1,2,2,3,4,4]);assert.equal(heatLevel(3,0),0);
});

const here=path.dirname(fileURLToPath(import.meta.url));
const backend=path.join(path.resolve(process.env.ZOX_BACKEND_DIR||path.join(here,'..','..','zox')),'src');
test('every tool the backend can log has a kind and a name here',{skip:existsSync(path.join(backend,'ai','router.ts'))?false:'no backend source beside this repository'},()=>{
 const read=(...parts)=>readFileSync(path.join(backend,...parts),'utf8');
 const tools=new Set(['chat','voiceNote']);
 assert.match(read('orchestrator','messageOrchestrator.ts'),/actionType: aiResponse\.toolUsed \?\? \(voiceNote \? "voiceNote" : "chat"\)/);
 const files=[read('ai','router.ts'),...['.','lookups'].flatMap(dir=>readdirSync(path.join(backend,'tools',dir)).filter(f=>f.endsWith('.ts')).map(f=>read('tools',dir,f)))];
 for(const file of files)for(const [,name] of file.matchAll(/\bname: "([a-zA-Z]+)"/g))tools.add(name);
 for(const [file,constant] of [[read('tools','imageGeneration.ts'),'IMAGE_GENERATION_TOOL'],[read('social','types.ts'),'SOCIAL_DOWNLOAD_TOOL']])tools.add(new RegExp(`${constant} = "([a-zA-Z]+)"`).exec(file)[1]);
 assert.ok(tools.size>=18,`only ${tools.size} tools found: have the backend files changed shape?`);
 const labels=/const ACTION_LABELS[^{]*\{([^}]+)\}/.exec(readFileSync(path.join(here,'..','lib','format.ts'),'utf8'))[1];
 for(const tool of tools){assert.notEqual(usageKind(tool),'other',`${tool} has no kind in lib/usageCharts.ts`);assert.match(labels,new RegExp(`\\b${tool}: "`),`${tool} has no name in lib/format.ts`);}
 assert.equal(usageKind('constructor'),'other');assert.equal(new Set(USAGE_KINDS.map(k=>k.label)).size,4);
});
