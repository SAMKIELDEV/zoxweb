// Billing's arithmetic and its promises: what a pack is worth, which purchase
// the note names, and what each plan changes. The plans are the backend's
// (src/queue/worker.ts, src/ai/contextWindow.ts, src/ai/groq.ts); when its
// source sits beside this repository (../zox, or ZOX_BACKEND_DIR) the two are
// compared, so the page cannot sell something the backend does not give.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// These files import each other the way the site does, without ".ts". Node wants the whole name.
registerHooks({resolve(specifier,context,next){
 try{return next(specifier,context);}catch(error){if(!/^\.\.?\//.test(specifier))throw error;return next(specifier+'.ts',context);}
}});
const {PLAN_RULES,PLAN_WORDS,WEB_SEARCH_CREDITS}=await import('../lib/plans.ts');
const {isPaid,isSettled,providerForCurrency,providerName,purchaseAmount,statusWord,waitingPurchase}=await import('../lib/purchases.ts');
const {requestsLike}=await import('../lib/usage.ts');
const {askAboutPurchasePath,HELP_FORM_ID}=await import('../lib/paths.ts');

const root=path.resolve(process.env.ZOX_BACKEND_DIR||path.join(path.dirname(fileURLToPath(import.meta.url)),'..','..','zox'));
const theirs=(...parts)=>readFileSync(path.join(root,'src',...parts),'utf8');
const skip=existsSync(path.join(root,'src','queue','worker.ts'))?false:'no backend source beside this repository';
const TIERS=['free','basic','pro','max'];
/** One value for each plan, out of an object literal in a backend source file. */
const byPlan=(source,name)=>{
 const found=new RegExp(name+'[^=]*= \\{([^}]*)\\}').exec(source);
 assert.ok(found,name+' not found: has the file changed shape?');
 return Object.fromEntries(TIERS.map(tier=>{
  const value=new RegExp('\\b'+tier+': ("[^"]*"|\\d+)').exec(found[1]);
  assert.ok(value,name+' has no '+tier);
  return [tier,JSON.parse(value[1])];
 }));
};

test('each plan has the message limit and the look back the backend gives it',{skip},()=>{
 const limits=byPlan(theirs('queue','worker.ts'),'RATE_LIMITS'),windows=byPlan(theirs('ai','contextWindow.ts'),'CONTEXT_WINDOW_LIMITS');
 for(const tier of TIERS){
  assert.equal(PLAN_RULES[tier].messagesPerMinute,limits[tier],tier);
  assert.equal(PLAN_RULES[tier].looksBack,windows[tier],tier);
 }
});
test('the plans said to have the larger model are the ones that do',{skip},()=>{
 const models=byPlan(theirs('ai','groq.ts'),'models');
 const size=tier=>Number(/-(\d+)b$/.exec(models[tier])?.[1]);
 const small=Math.min(...TIERS.map(size)),large=Math.max(...TIERS.map(size));
 assert.ok(small<large,'the backend uses one model for every plan now');
 for(const tier of TIERS)assert.equal(size(tier),PLAN_RULES[tier].largerModel?large:small,tier);
});
test('a web search costs what the packs are measured in',{skip},()=>{
 assert.equal(Number(/creditCost: (\d+)/.exec(theirs('tools','webSearch.ts'))?.[1]),WEB_SEARCH_CREDITS);
});
test('the sentence about the plans holds for the rules it is about',()=>{
 // Basic changes only the message limit, and Pro and Max are the same. The sentence says exactly that; if a rule moves, it has to be written again.
 const {free,basic,pro,max}=PLAN_RULES;
 assert.deepEqual({...basic,messagesPerMinute:0},{...free,messagesPerMinute:0});
 assert.deepEqual(pro,max);
 assert.ok(pro.looksBack>basic.looksBack&&pro.largerModel&&!basic.largerModel);
 assert.equal(PLAN_WORDS,'Basic (20 credits): 10 messages a minute instead of 5. Pro (100) and Max (500): 15 a minute, the larger model, and Zox looks back further in the chat.');
});

const usage=(requests,credits)=>[{action_type:'chat',requests:requests-1,tokens:'0',credits:String(credits-2)},{action_type:'webSearch',requests:1,tokens:'0',credits:'2'}];
test('a pack is measured in requests like the ones this person makes',()=>{
 // 60 requests for 102 credits: 1.7 each.
 assert.equal(requestsLike(20,usage(60,102)),11);
 assert.equal(requestsLike(100,usage(60,102)),58);
 assert.equal(requestsLike(500,usage(60,102)),294);
});
test('it says nothing with too little to go by, or when a pack would not pay for one request',()=>{
 assert.equal(requestsLike(100,usage(4,8)),null);
 assert.equal(requestsLike(100,[]),null);
 assert.equal(requestsLike(100,[{action_type:'chat',requests:9,tokens:'0',credits:'0'}]),null);
 assert.equal(requestsLike(20,usage(5,200)),null);
 assert.equal(requestsLike(20,usage(5,100)),1);
});

const purchase=(id,status,more={})=>({id,status,credits_added:20,amount_usd:'1.00',paid_amount:null,paid_currency:null,currency:'NGN',expected_amount:'1463.00',provider:'paystack',created_at:'2026-12-22 09:15:00',...more});
test('the note names the newest purchase still waiting, and none started on this visit',()=>{
 const list=[purchase('c','pending'),purchase('b','completed'),purchase('a','pending')];
 assert.equal(waitingPurchase(list)?.id,'c');
 assert.equal(waitingPurchase(list,['c'])?.id,'a');
 assert.equal(waitingPurchase(list,['a','c']),undefined);
 assert.equal(waitingPurchase([purchase('b','completed'),purchase('x','failed')]),undefined);
});
test('paid and settled are not the same thing',()=>{
 assert.deepEqual(['pending','completed','succeeded','failed','expired','needs_review','refunded'].map(status=>[isPaid(status),isSettled(status)]),
  [[false,false],[true,true],[true,true],[false,true],[false,true],[false,true],[false,true]]);
 // A status this site has no word for yet is followed, not taken as an ending.
 assert.equal(isSettled('on_hold'),false);
 assert.equal(statusWord('on_hold'),'Pending');
 assert.equal(isPaid(undefined),false);
 assert.equal(isSettled(undefined),false);
});
test('an amount is what was paid, or else what was asked for',()=>{
 assert.equal(purchaseAmount(purchase('a','pending')),'NGN 1,463');
 assert.equal(purchaseAmount(purchase('a','completed',{paid_amount:'1500.00',paid_currency:'NGN'})),'NGN 1,500');
 assert.equal(purchaseAmount(purchase('a','pending',{expected_amount:null})),'USD 1.00');
});
test('each currency is paid through the provider the backend uses for it',{skip},()=>{
 const pairs=[.../(paystack|bachs): "(NGN|USD)"/g[Symbol.matchAll](theirs('payments','providers.ts'))];
 assert.equal(pairs.length,2,'currencyForProvider was not found: has the file changed shape?');
 for(const [,provider,currency] of pairs)assert.equal(providerForCurrency(currency),providerName(provider));
});
test('a question about a purchase opens the form on that purchase',()=>{
 const link=new URL(askAboutPurchasePath('01JF&topic=other'),'https://zox.test');
 assert.equal(link.pathname,'/dashboard/help');
 assert.equal(link.searchParams.get('topic'),'dispute');
 assert.equal(link.searchParams.get('purchase'),'01JF&topic=other');
 assert.equal(link.hash,'#'+HELP_FORM_ID);
});
