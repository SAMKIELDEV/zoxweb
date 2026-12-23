// The data export's long lists, gathered a page at a time (lib/exportList.ts):
// the order a list comes back in, where it ends, when it ends short, and
// which failed pages are asked for again.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportList,EXPORT_MAX_PAGES,NO_ANSWER,PAGE_ATTEMPTS,PAGE_RETRY_WAIT_MS} from '../lib/exportList.ts';

/** A failed request as the client throws one: an error that carries a status. */
const failed=status=>Object.assign(new Error('Request failed'),{status});
const statusOf=error=>typeof error?.status==='number'?error.status:null;

/** Plays `steps` in order, one per request (a page to hand back, or an error to throw), and notes the cursor each request asked for. */
function reader(steps){
 const asked=[];
 const readPage=async before=>{
  asked.push(before);
  if(asked.length>steps.length)throw new Error('asked for more pages than the test set up');
  const step=steps[asked.length-1];
  if(step instanceof Error)throw step;
  return step;
 };
 return {asked,readPage};
}
/** A wait that does not sleep, and notes how long each wait was meant to be. */
function waiter(){
 const waits=[];
 return {waits,wait:async ms=>{waits.push(ms);}};
}

test('pages come newest first and the list goes back oldest first',async()=>{
 const {asked,readPage}=reader([{rows:[6,5,4],next:'c4'},{rows:[3,2],next:'c2'},{rows:[1],next:null}]);
 const heard=[];
 assert.deepEqual(await exportList({readPage,statusOf,onPage:received=>heard.push(received)}),{rows:[1,2,3,4,5,6],complete:true});
 assert.deepEqual(asked,[null,'c4','c2'],'the first page has no cursor, each later one the next before it');
 assert.deepEqual(heard,[3,5,6]);
});
test('a list ends at the page that names no next, and nothing is asked for after it',async()=>{
 const {asked,readPage}=reader([{rows:[2,1],next:null}]);
 assert.deepEqual(await exportList({readPage,statusOf}),{rows:[1,2],complete:true});
 assert.deepEqual(asked,[null]);
});
test('the page cap ends a longer list as not complete',async()=>{
 // A list with no end. It gives up just past the cap, so a cap that has gone missing fails this test and does not hang it.
 const endless=cap=>{
  const asked=[];
  return {asked,readPage:async before=>{
   asked.push(before);
   if(asked.length>cap+1)throw new Error('asked for more pages than the cap allows');
   return {rows:[asked.length],next:'c'+asked.length};
  }};
 };
 const few=endless(3);
 assert.deepEqual(await exportList({readPage:few.readPage,statusOf,maxPages:3}),{rows:[3,2,1],complete:false});
 assert.deepEqual(few.asked,[null,'c1','c2']);
 const many=endless(EXPORT_MAX_PAGES);
 const list=await exportList({readPage:many.readPage,statusOf});
 assert.equal(many.asked.length,EXPORT_MAX_PAGES);
 assert.equal(list.rows.length,EXPORT_MAX_PAGES);
 assert.equal(list.complete,false);
});
test('a list that ends on the last page the cap allows is complete',async()=>{
 const {asked,readPage}=reader([{rows:[3],next:'c3'},{rows:[2],next:'c2'},{rows:[1],next:null}]);
 assert.deepEqual(await exportList({readPage,statusOf,maxPages:3}),{rows:[1,2,3],complete:true});
 assert.equal(asked.length,3);
});
test('a page that comes back empty when rows were promised ends the list as not complete',async()=>{
 // After a cursor: the answer the backend gives once the number is unlinked or its data deleted.
 const later=reader([{rows:[4,3],next:'c3'},{rows:[],next:null}]);
 const heard=[];
 assert.deepEqual(await exportList({readPage:later.readPage,statusOf,onPage:received=>heard.push(received)}),{rows:[3,4],complete:false});
 assert.deepEqual(later.asked,[null,'c3']);
 assert.deepEqual(heard,[2],'an empty page is not counted');
 // The first page: the count said there were rows.
 const first=reader([{rows:[],next:null}]);
 assert.deepEqual(await exportList({readPage:first.readPage,statusOf}),{rows:[],complete:false});
 // An empty page that still names a next is not followed.
 const pointing=reader([{rows:[2,1],next:'c1'},{rows:[],next:'c0'},{rows:[0],next:null}]);
 assert.deepEqual(await exportList({readPage:pointing.readPage,statusOf}),{rows:[1,2],complete:false});
 assert.deepEqual(pointing.asked,[null,'c1']);
});
test('a page that got no answer, or a 5xx, is asked for again after a growing wait',async()=>{
 for(const status of [NO_ANSWER,500,502,503,504]){
  const {asked,readPage}=reader([{rows:[4,3],next:'c3'},failed(status),failed(status),{rows:[2,1],next:null}]);
  const {waits,wait}=waiter();
  assert.deepEqual(await exportList({readPage,statusOf,wait}),{rows:[1,2,3,4],complete:true},'status '+status);
  assert.deepEqual(asked,[null,'c3','c3','c3'],'status '+status+': the same page, by the same cursor');
  assert.deepEqual(waits,[PAGE_RETRY_WAIT_MS,PAGE_RETRY_WAIT_MS*2],'status '+status);
 }
});
test('a page is asked for three times in all, then its failure is thrown',async()=>{
 assert.equal(PAGE_ATTEMPTS,3);
 const last=failed(NO_ANSWER);
 const {asked,readPage}=reader([{rows:[2],next:'c2'},failed(503),failed(503),last,{rows:[1],next:null}]);
 const {waits,wait}=waiter();
 await assert.rejects(exportList({readPage,statusOf,wait}),error=>error===last);
 assert.deepEqual(asked,[null,'c2','c2','c2']);
 assert.deepEqual(waits,[PAGE_RETRY_WAIT_MS,PAGE_RETRY_WAIT_MS*2],'no wait after the last attempt');
});
test('every page gets its own three attempts',async()=>{
 const {asked,readPage}=reader([failed(503),failed(NO_ANSWER),{rows:[2],next:'c2'},failed(500),failed(502),{rows:[1],next:null}]);
 const {waits,wait}=waiter();
 assert.deepEqual(await exportList({readPage,statusOf,wait}),{rows:[1,2],complete:true});
 assert.deepEqual(asked,[null,null,null,'c2','c2','c2']);
 assert.deepEqual(waits,[PAGE_RETRY_WAIT_MS,PAGE_RETRY_WAIT_MS*2,PAGE_RETRY_WAIT_MS,PAGE_RETRY_WAIT_MS*2]);
});
test('a 4xx is an answer: it is thrown at once and the page is not asked for again',async()=>{
 for(const status of [400,401,403,404,412,423,429]){
  for(const before of [[],[{rows:[2],next:'c2'}]]){
   const refusal=failed(status);
   const {asked,readPage}=reader([...before,refusal,{rows:[1],next:null}]);
   const {waits,wait}=waiter();
   await assert.rejects(exportList({readPage,statusOf,wait}),error=>error===refusal,'status '+status);
   assert.equal(asked.length,before.length+1,'status '+status);
   assert.deepEqual(waits,[],'status '+status);
  }
 }
});
test('a failure that is not a request\'s is thrown at once',async()=>{
 const broken=new TypeError('not a page');
 const {asked,readPage}=reader([broken,{rows:[1],next:null}]);
 const {waits,wait}=waiter();
 await assert.rejects(exportList({readPage,statusOf,wait}),error=>error===broken);
 assert.equal(asked.length,1);
 assert.deepEqual(waits,[]);
});
test('when the listener throws, no more pages are asked for',async()=>{
 const left=new Error('Left the page');
 const {asked,readPage}=reader([{rows:[2],next:'c2'},{rows:[1],next:null}]);
 const {waits,wait}=waiter();
 await assert.rejects(exportList({readPage,statusOf,wait,onPage:()=>{throw left;}}),error=>error===left);
 assert.deepEqual(asked,[null]);
 assert.deepEqual(waits,[]);
});
test('the client gives a request that got no answer the status this file looks for',()=>{
 const here=path.dirname(fileURLToPath(import.meta.url));
 const found=/export const NETWORK_ERROR = (\d+);/.exec(readFileSync(path.join(here,'..','lib','api','client.ts'),'utf8'));
 assert.ok(found,'NETWORK_ERROR not found in lib/api/client.ts: has the file changed shape?');
 assert.equal(NO_ANSWER,Number(found[1]));
});
