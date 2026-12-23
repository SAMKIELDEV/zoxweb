// Home's arithmetic: what today's free credits went on (lib/wallet.ts), and
// the newest requests under their days (lib/activity.ts).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

// These files import each other the way the site does, without ".ts". Node wants the whole name.
registerHooks({resolve(specifier,context,next){
 try{return next(specifier,context);}catch(error){if(!/^\.\.?\//.test(specifier))throw error;return next(specifier+'.ts',context);}
}});
const {LOW_BALANCE_CREDITS,RECENT_LIMIT,nextFreeRefill,spentFreeCredits,spentSummary,splitBalance}=await import('../lib/wallet.ts');
const {activityDays,clockFor,withKeys}=await import('../lib/activity.ts');
const {FREE_DAILY_CREDITS}=await import('../lib/pricing.ts');
const {formatClock,formatDayName,formatPhone,isToday}=await import('../lib/format.ts');

const REFILL=Date.parse('2026-12-23T06:15:00Z');
const at=minutes=>new Date(REFILL+minutes*60_000).toISOString();
const wallet=(free,kept=0)=>({credits:free+kept,free_credits:free,tokens_used_this_cycle:0,last_free_grant_at:at(0)});
/** Requests as [minutes after the refill, kind, credits], given in the order they were made. The backend sends the newest first. */
const log=(...rows)=>rows.map(([minutes,action_type,credits_charged])=>({action_type,credits_charged,tokens_used:0,created_at:at(minutes)})).reverse();
const times=(n,value)=>Array.from({length:n},()=>value);

test('the balance splits into what is free today and what carries over',()=>{
 assert.deepEqual(splitBalance(wallet(7,117)),{free:7,permanent:117});
 assert.deepEqual(splitBalance({credits:5,free_credits:9}),{free:5,permanent:0});
 assert.deepEqual(splitBalance({credits:0,free_credits:0}),{free:0,permanent:0});
 assert.equal(nextFreeRefill(wallet(7)).toISOString(),'2026-12-24T06:15:00.000Z');
 assert.equal(nextFreeRefill({last_free_grant_at:'soon'}),null);
 assert.ok(LOW_BALANCE_CREDITS<FREE_DAILY_CREDITS);
});
test('one mark for each free credit gone, in the order they went',()=>{
 const recent=log([-600,'imageGeneration',3],[5,'chat',2],[30,'webSearch',2],[90,'chat',2],[91,'pdfReader',2]);
 assert.deepEqual(spentFreeCredits(wallet(7,117),recent),['chat','chat','search','search','chat','chat','media','media']);
 // A request that came in at the moment of the refill was paid with the new credits.
 assert.deepEqual(spentFreeCredits(wallet(14),log([0,'chat',1])),['chat']);
 assert.deepEqual(spentFreeCredits(wallet(15,40),recent),[]);
 assert.deepEqual(spentFreeCredits(wallet(18),[]),[]);
});
test('credits that carry over are not counted among the free ones',()=>{
 // 15 free ones went first, then 5 of the others.
 const marks=spentFreeCredits(wallet(0,20),log([1,'chat',10],[2,'webSearch',4],[3,'imageGeneration',3],[4,'pdfReader',3]));
 assert.deepEqual(marks,[...times(10,'chat'),...times(4,'search'),'media']);
});
test('what the list cannot explain is never given a kind',()=>{
 // Nothing in the list, or fewer credits than went.
 assert.deepEqual(spentFreeCredits(wallet(12),[]),times(3,'other'));
 // The list reaches back to the refill, so what is missing is the newest: taken, and not listed yet.
 assert.deepEqual(spentFreeCredits(wallet(10),log([4,'chat',2])),['chat','chat',...times(3,'other')]);
 assert.deepEqual(spentFreeCredits({...wallet(12),last_free_grant_at:'soon'},log([4,'chat',3])),times(3,'other'));
 // A full list that does not reach back to the refill. With free credits left the unknown ones came first.
 const full=log(...times(RECENT_LIMIT,0).map((_,i)=>[i+10,i%2?'chat':'webSearch',i<8?0:1]));
 assert.equal(full.length,RECENT_LIMIT);
 const some=spentFreeCredits(wallet(1),full);
 assert.equal(some.length,14);assert.deepEqual(some.slice(0,2),['other','other']);assert.deepEqual(some.slice(2,4),['search','chat']);
 // With none left nothing says which requests took them.
 assert.deepEqual(spentFreeCredits(wallet(0,60),full),times(15,'other'));
 // The same list, reaching back to the refill, is known in full.
 const reaches=log([-5,'chat',9],...times(RECENT_LIMIT-1,0).map((_,i)=>[i+1,'chat',1]));
 assert.deepEqual(spentFreeCredits(wallet(0,60),reaches),times(15,'chat'));
});
test('there is always exactly one mark for each free credit',()=>{
 for(let free=0;free<=FREE_DAILY_CREDITS;free++)for(const size of [0,1,7,RECENT_LIMIT])for(const cost of [0,1,3]){
  const marks=spentFreeCredits(wallet(free,30),log(...times(size,0).map((_,i)=>[i+1,'chat',cost])));
  assert.equal(marks.length,FREE_DAILY_CREDITS-free);assert.ok(marks.every(kind=>kind==='chat'||kind==='other'));
 }
});
test('the line under the marks names the most used first, and says nothing it cannot',()=>{
 assert.equal(spentSummary([...times(4,'search'),...times(4,'chat')]),'Chat 4, Search 4');
 assert.equal(spentSummary(['chat',...times(3,'media'),...times(2,'other')]),'Files 3, Other 2, Chat 1');
 assert.equal(spentSummary(times(9,'other')),'');assert.equal(spentSummary([]),'');
});
test('requests stand under their day, newest first, and keep their keys',()=>{
 const now=new Date(2026,11,23,9,0);
 const on=(day,hour,type='chat')=>({action_type:type,tokens_used:1,credits_charged:2,created_at:new Date(2026,11,day,hour).toISOString()});
 const items=[on(23,8),on(23,0),on(22,23),on(20,12),on(20,12)];
 const days=activityDays(items,now);
 assert.deepEqual(days.map(day=>[day.label,day.items.length]),[['Today',2],['Yesterday',1],['Dec 20',2]]);
 const keys=days.flatMap(day=>day.items.map(row=>row.key));assert.equal(new Set(keys).size,5);
 // A new request changes no key but its own, and midnight changes no day's key.
 assert.deepEqual(withKeys([on(23,9),...items]).slice(1).map(row=>row.key),keys);
 const tomorrow=activityDays(items,new Date(2026,11,24,0,1));
 assert.deepEqual(tomorrow.map(day=>day.key),days.map(day=>day.key));assert.deepEqual(tomorrow.map(day=>day.label),['Yesterday','Dec 22','Dec 20']);
 assert.deepEqual(activityDays([{...on(23,8),created_at:'?'}],now).map(day=>day.label),['Earlier']);assert.deepEqual(activityDays([],now),[]);
 // The page's clock is never behind the newest request: one made just after midnight stands under Today.
 const late=new Date(2026,11,23,23,59,50),fresh=[on(24,0),on(23,22)];
 assert.deepEqual(activityDays(fresh,clockFor(fresh,late)).map(day=>day.label),['Today','Yesterday']);
 assert.equal(clockFor(items,now),now);assert.equal(clockFor([],now),now);
});
test('days, times and numbers are written the way people say them',()=>{
 const now=new Date(2026,11,23,9,0);
 assert.equal(formatDayName(new Date(2025,11,23),now),'Dec 23, 2025');
 assert.equal(formatClock(new Date(2026,11,23,8,59,30),now),'Just now');assert.match(formatClock(new Date(2026,11,23,8,58),now),/^8:58\sAM$/);
 // The page's clock is read once a minute, so a request can be newer than it.
 assert.equal(formatClock(new Date(2026,11,23,9,0,40),now),'Just now');
 assert.ok(isToday(new Date(2026,11,23,0,0,1),now));assert.ok(!isToday(new Date(2026,11,22,23,59),now));assert.ok(!isToday('soon',now));
 assert.equal(formatPhone('2348031234567'),'+234 803 123 4567');assert.equal(formatPhone('15556582659'),'+15556582659');assert.equal(formatPhone('unknown'),'unknown');
});
