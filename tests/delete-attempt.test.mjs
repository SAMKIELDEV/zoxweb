// One attempt to delete a person's data (lib/deleteAttempt.ts): what is asked
// of the backend, in what order, and what the page says about each answer.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {attemptDelete,NO_ANSWER} from '../lib/deleteAttempt.ts';

const NUMBER='2348012345678';
const OTHER='2348099999999';
/** A failed request as the client throws one: an error that carries a status. */
const failed=status=>Object.assign(new Error('Request failed'),{status});
const statusOf=error=>typeof error?.status==='number'?error.status:null;
const READ='read the account';
const REMOVE=number=>'ask to delete for '+number;

/**
 * Runs one attempt for `expected`, the number the page showed (null for none).
 * `reads` are the account's answers in turn: the linked number, null for none,
 * or an error to throw. `removal` is what the delete request does: an error to
 * throw, or nothing when it goes through. Hands back what the page is told and
 * every request made, in order.
 */
async function attempt(expected,reads,removal){
 const asked=[];
 let turn=0;
 const said=await attemptDelete(expected,{
  read:async()=>{
   asked.push(READ);
   if(turn>=reads.length)throw new Error('read more often than the test set up');
   const answer=reads[turn++];
   if(answer instanceof Error)throw answer;
   return answer;
  },
  remove:async number=>{
   asked.push(REMOVE(number));
   if(removal instanceof Error)throw removal;
   return {deleted:true};
  },
  statusOf,
 });
 return {said,asked};
}
/** Checks a table of cases: [what it shows, expected, reads, removal, what the page is told, the requests made]. */
async function check(cases){
 for(const [name,expected,reads,removal,said,asked] of cases)assert.deepEqual(await attempt(expected,reads,removal),{said,asked},name);
}
const LOOK=[READ];
const LOOK_ASK=[READ,REMOVE(NUMBER)];
const LOOK_ASK_LOOK=[READ,REMOVE(NUMBER),READ];

test('it looks, then asks, and says deleted when the backend does',async()=>{
 await check([
  ['a linked number',NUMBER,[NUMBER],null,'deleted',LOOK_ASK],
  ['no number: the help requests go',null,[null],null,'deleted',[READ,REMOVE(null)]],
 ]);
});
test('an account that is no longer the one the page showed is never asked to delete',async()=>{
 await check([
  ['unlinked since',NUMBER,[null],null,'changed',LOOK],
  ['another number since',NUMBER,[OTHER],null,'changed',LOOK],
  ['linked since',null,[NUMBER],null,'changed',LOOK],
 ]);
});
test('when the first look fails, nothing is asked and the line follows the failure',async()=>{
 await check([
  ['no answer',NUMBER,[failed(NO_ANSWER)],null,'offline',LOOK],
  ['the server failed',NUMBER,[failed(500)],null,'unknown',LOOK],
  ['a closed account',NUMBER,[failed(403)],null,'unknown',LOOK],
  ['an answer that could not be read',NUMBER,[new Error('The account came back empty')],null,'unknown',LOOK],
  ['signed out: sign-in is on its way, so nothing is said',NUMBER,[failed(401)],null,null,LOOK],
 ]);
});
test('412 and 423 mean nothing was deleted, with no second look',async()=>{
 await check([
  ['412: the account stopped being this one',NUMBER,[NUMBER],failed(412),'changed',LOOK_ASK],
  ['423: the number was linked too recently',NUMBER,[NUMBER],failed(423),'too-new',LOOK_ASK],
 ]);
});
test('a 401 on the request says nothing and looks no further',async()=>{
 await check([['signed out',NUMBER,[NUMBER],failed(401),null,LOOK_ASK]]);
});
test('a 409 is a payment while the number is still linked, and a deletion once it is not',async()=>{
 await check([
  ['still linked',NUMBER,[NUMBER,NUMBER],failed(409),'payment',LOOK_ASK_LOOK],
  ['no longer linked',NUMBER,[NUMBER,null],failed(409),'deleted',LOOK_ASK_LOOK],
 ]);
});
test('a request that failed with the account now unlinked did delete',async()=>{
 await check([
  ['no answer (a timeout, say)',NUMBER,[NUMBER,null],failed(NO_ANSWER),'deleted',LOOK_ASK_LOOK],
  ['503',NUMBER,[NUMBER,null],failed(503),'deleted',LOOK_ASK_LOOK],
  ['500',NUMBER,[NUMBER,null],failed(500),'deleted',LOOK_ASK_LOOK],
 ]);
});
test('a request that failed with the number still linked did not, and the line follows the failure',async()=>{
 await check([
  ['no answer',NUMBER,[NUMBER,NUMBER],failed(NO_ANSWER),'offline',LOOK_ASK_LOOK],
  ['503',NUMBER,[NUMBER,NUMBER],failed(503),'unknown',LOOK_ASK_LOOK],
  ['400',NUMBER,[NUMBER,NUMBER],failed(400),'unknown',LOOK_ASK_LOOK],
  ['a failure that is not a request\'s',NUMBER,[NUMBER,NUMBER],new TypeError('broken'),'unknown',LOOK_ASK_LOOK],
  ['linked to another number by now',NUMBER,[NUMBER,OTHER],failed(500),'unknown',LOOK_ASK_LOOK],
 ]);
});
test('with no number shown, an unlinked account proves nothing, so a failure stays a failure',async()=>{
 const asked=[READ,REMOVE(null),READ];
 await check([
  ['500',null,[null,null],failed(500),'unknown',asked],
  ['no answer',null,[null,null],failed(NO_ANSWER),'offline',asked],
  ['409: with no number there is no payment to wait for',null,[null,null],failed(409),'unknown',asked],
 ]);
});
test('when the second look fails too, the line claims nothing beyond the first failure',async()=>{
 await check([
  ['503, then no answer',NUMBER,[NUMBER,failed(NO_ANSWER)],failed(503),'unknown',LOOK_ASK_LOOK],
  ['no answer, then 500',NUMBER,[NUMBER,failed(500)],failed(NO_ANSWER),'offline',LOOK_ASK_LOOK],
  ['409, then 503: not called a payment',NUMBER,[NUMBER,failed(503)],failed(409),'unknown',LOOK_ASK_LOOK],
  ['500, then signed out: nothing is said',NUMBER,[NUMBER,failed(401)],failed(500),null,LOOK_ASK_LOOK],
 ]);
});
test('the client gives a request that got no answer the status this file looks for',()=>{
 const here=path.dirname(fileURLToPath(import.meta.url));
 const found=/export const NETWORK_ERROR = (\d+);/.exec(readFileSync(path.join(here,'..','lib','api','client.ts'),'utf8'));
 assert.ok(found,'NETWORK_ERROR not found in lib/api/client.ts: has the file changed shape?');
 assert.equal(NO_ANSWER,Number(found[1]));
});
