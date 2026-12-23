// Invite links (lib/invite.ts): reading the code from a page address, the
// first message it turns into, and the inline script that puts both on the
// invite page's chat links before React starts. The backend owns the first
// two rules; when its source sits beside this repository (../zox, or
// ZOX_BACKEND_DIR), the two are compared, so they cannot drift apart
// unnoticed. The script is held to the same addresses as the function.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {INVITE_CHAT_LINK,inviteCodeFrom,inviteMessage,inviteScript} from '../lib/invite.ts';

const here=path.dirname(fileURLToPath(import.meta.url));

// Page addresses and the code each one holds. inviteCodeFrom and the inline script both answer to these.
const CODES=[['?=sam','sam'],['?u=sam','sam'],['?ref=sam_1','sam_1'],['?code=Sam','sam'],['?=%40Sam_K','sam_k'],['?utm_source=whatsapp&=ada99&fbclid=x','ada99'],['?=%20sam%20','sam']];
const NO_CODE=['','?','?=','?=ab','?=this_name_is_far_too_long_x','?=sam%20kiel','?=sam-kiel','?=<script>','?=sam%22%3E%3Cimg','?=%E2%80%AEsam','?x=sam','?sam','?=sam/../x','?u='];
const FIRST_WINS=[['?=sam&u=ada','sam'],['?=!!&u=ada','ada']];

test('the code is read from the link the dashboard shows, and from the named forms',()=>{
 for(const [search,code] of CODES) assert.equal(inviteCodeFrom(search),code,search);
});
test('a missing, short, long or unsafe code is no code',()=>{
 for(const search of NO_CODE) assert.equal(inviteCodeFrom(search),null,search);
});
test('the first key that holds a real code wins',()=>{
 for(const [search,code] of FIRST_WINS) assert.equal(inviteCodeFrom(search),code,search);
});
test('the first message is the one sentence Zox reads back',()=>{
 assert.equal(inviteMessage('sam'),'Hi Zox, my invite code is sam');
});

// The inline script (inviteScript). Once React has started, the page gives a chat link the address
// whatsAppLinkWithText(inviteMessage(code)) (components/marketing/useInviteChat.ts), so the script is held
// to that, from the function itself. lib/site.ts reads the number when it loads: a made-up one is set first.
process.env.NEXT_PUBLIC_ZOX_WHATSAPP_NUMBER='15555550100';
const {WHATSAPP_URL,whatsAppLinkWithText}=await import('../lib/site.ts');

// Loads the invite page at `search` the way a browser does. The header's two chat buttons and the page's own
// are in the document when the script runs, the footer's chip is read after it, then DOMContentLoaded fires.
// Returns each link's address at both moments, and how many times an address was written.
function loadInvitePage(search,script=inviteScript(WHATSAPP_URL)){
 let writes=0;
 const link=()=>{const a={href:WHATSAPP_URL,setAttribute(name,value){assert.equal(name,'href');a.href=value;writes++;}};return a;};
 const links=[link(),link(),link()];
 const listeners=[];
 const mark=Object.keys(INVITE_CHAT_LINK).find(name=>name.startsWith('data-'));
 const document={
  querySelectorAll(selector){assert.equal(selector,'a['+mark+']');return [...links];},
  addEventListener(type,listener){assert.equal(type,'DOMContentLoaded');listeners.push(listener);},
 };
 vm.runInNewContext(script,{location:{search},document,URLSearchParams});
 const early=links.map(a=>a.href);
 links.push(link());
 for(const listener of listeners) listener({type:'DOMContentLoaded'});
 return {early,all:links.map(a=>a.href),writes};
}

test('the inline script gives every chat link the address the page builds once React has started',()=>{
 assert.equal(WHATSAPP_URL,'https://wa.me/15555550100');
 assert.equal(whatsAppLinkWithText(inviteMessage('sam')),WHATSAPP_URL+'?text=Hi%20Zox%2C%20my%20invite%20code%20is%20sam');
 for(const [search,code] of [...CODES,...FIRST_WINS]){
  const href=whatsAppLinkWithText(inviteMessage(code));
  const page=loadInvitePage(search);
  assert.deepEqual(page.early,[href,href,href],search);
  assert.deepEqual(page.all,[href,href,href,href],search);
 }
});
test('without a usable code the inline script leaves every link alone',()=>{
 for(const search of NO_CODE){
  const page=loadInvitePage(search);
  assert.deepEqual(page.all,[WHATSAPP_URL,WHATSAPP_URL,WHATSAPP_URL,WHATSAPP_URL],search);
  assert.equal(page.writes,0,search);
 }
});
test('the inline script never throws, whatever the page is like',()=>{
 const script=inviteScript(WHATSAPP_URL);
 const broken=()=>{throw new Error('broken');};
 const run=sandbox=>assert.doesNotThrow(()=>vm.runInNewContext(script,sandbox));
 run({});
 run({location:{get search(){return broken();}},document:{},URLSearchParams});
 run({location:{search:'?=sam'},document:{},URLSearchParams});
 run({location:{search:'?=sam'},document:{querySelectorAll:broken,addEventListener:broken},URLSearchParams});
 // A link that cannot be changed: at once, and again when the whole document has been read.
 const listeners=[];
 run({location:{search:'?=sam'},document:{querySelectorAll:()=>[{setAttribute:broken}],addEventListener:(type,listener)=>listeners.push(listener)},URLSearchParams});
 assert.equal(listeners.length,1);
 assert.doesNotThrow(()=>listeners[0]({type:'DOMContentLoaded'}));
});
test('nothing written into the inline script can end its tag',()=>{
 assert.doesNotMatch(inviteScript(WHATSAPP_URL),/</);
 const hostile='https://wa.me/1</script><script>alert(1)//';
 const script=inviteScript(hostile);
 assert.doesNotMatch(script,/</);
 // Written as an escape, it is still the same address when the script runs.
 assert.equal(loadInvitePage('?=sam',script).all[0],hostile+'?text='+encodeURIComponent(inviteMessage('sam')));
});
test('every chat link on the invite page carries the mark, and the page runs the script',()=>{
 const source=(...parts)=>readFileSync(path.join(here,'..',...parts),'utf8');
 const marked=text=>text.split('{...INVITE_CHAT_LINK}').length-1;
 assert.deepEqual(INVITE_CHAT_LINK,{'data-invite-chat':'',suppressHydrationWarning:true});
 assert.equal(marked(source('components','marketing','InviteAction.tsx')),1,'the page button');
 assert.equal(marked(source('components','marketing','MarketingNav.tsx')),2,'the header buttons');
 assert.equal(marked(source('components','marketing','FooterChatLink.tsx')),1,'the footer chip');
 assert.match(source('components','marketing','MarketingFooter.tsx'),/<FooterChatLink /,'the footer draws its chat link through FooterChatLink');
 assert.match(source('components','marketing','InviteAction.tsx'),/__html: inviteScript\(chatUrl\)/,'InviteScript writes out inviteScript');
 assert.match(source('app','(marketing)','ref','page.tsx'),/<InviteAction \/>[\s\S]*<InviteScript chatUrl=\{WHATSAPP_URL\} \/>/,'the page runs the script after its button');
});

const backend=path.join(path.resolve(process.env.ZOX_BACKEND_DIR||path.join(here,'..','..','zox')),'src','account','referrals.ts');
test('the backend agrees on what a username is and on the first message',{skip:existsSync(backend)?false:'no backend source beside this repository'},()=>{
 const theirs=readFileSync(backend,'utf8');
 const ours=readFileSync(path.join(here,'..','lib','invite.ts'),'utf8');
 const username=source=>/const USERNAME = (\/\^[^\n]+\$\/);/.exec(source)?.[1];
 assert.ok(username(theirs),'USERNAME not found in the backend: has the file changed shape?');
 assert.equal(username(ours),username(theirs));
 const message=source=>/export const inviteMessage = \(username: string\) => (`[^`]+`);/.exec(source)?.[1];
 assert.ok(message(theirs),'inviteMessage not found in the backend: has the file changed shape?');
 assert.equal(message(ours),message(theirs));
 // The link the backend hands out is "<base>?=<username>": the empty key this file reads first.
 assert.match(theirs,/\?=\$\{name\}/);
});
test('the Terms state the same invite window as the backend',{skip:existsSync(backend)?false:'no backend source beside this repository'},()=>{
 const days=(source,name)=>{const found=new RegExp('const '+name+' = (\\d+);').exec(source);assert.ok(found,name+' not found: has the file changed shape?');return Number(found[1]);};
 const terms=readFileSync(path.join(here,'..','app','(marketing)','terms','page.tsx'),'utf8');
 assert.equal(days(terms,'INVITE_WINDOW_DAYS'),days(readFileSync(backend,'utf8'),'CLAIM_WINDOW_DAYS'));
});
