// Numbers, names and patterns the dashboard repeats from the backend. The
// backend owns every one of them; when its source sits beside this repository
// (../zox, or ZOX_BACKEND_DIR), the two are compared, so they cannot drift
// apart unnoticed. tests/invite.test.mjs does the same for invite links.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {EXPORT_CURSOR} from '../lib/accountRoutes.ts';
import {GRANT_MARKER_HOURS,LINK_SETTLE_HOURS,PAYMENT_NOTICE_DAYS,PENDING_PAYMENT_HOURS} from '../lib/privacy.ts';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.env.ZOX_BACKEND_DIR||path.join(here,'..','..','zox'));
const theirs=name=>readFileSync(path.join(root,'src','account',name),'utf8');
/** A backend source file outside src/account, by its path under src. */
const theirSource=(...parts)=>readFileSync(path.join(root,'src',...parts),'utf8');
const ours=(...parts)=>readFileSync(path.join(here,'..',...parts),'utf8');
const skip=existsSync(path.join(root,'src','account','support.ts'))?false:'no backend source beside this repository';
/** The number a source file gives a constant, however it is declared. */
const number=(source,name)=>{
 const found=new RegExp('(?:export )?const '+name+' = (\\d[\\d_]*);').exec(source);
 assert.ok(found,name+' not found: has the file changed shape?');
 return Number(found[1].replaceAll('_',''));
};

test('the wait after linking a number is the same on both sides',{skip},()=>{
 assert.equal(LINK_SETTLE_HOURS,number(theirs('linking.ts'),'LINK_SETTLE_HOURS'));
});
test('the help form checks a message against the backend limits',{skip},()=>{
 const backend=theirs('support.ts');
 const web=ours('lib','support.ts');
 for(const name of ['SUPPORT_MESSAGE_MIN','SUPPORT_MESSAGE_MAX'])assert.equal(number(web,name),number(backend,name),name);
});
test('the help form offers exactly the topics the backend takes',{skip},()=>{
 const found=/export const SUPPORT_TOPICS = \[([^\]]+)\] as const;/.exec(theirs('support.ts'));
 assert.ok(found,'SUPPORT_TOPICS not found in the backend: has the file changed shape?');
 const backend=found[1].split(',').map(word=>word.trim().replace(/^"|"$/g,''));
 const web=[...ours('lib','support.ts').matchAll(/\{ value: "([a-z]+)", label: /g)].map(match=>match[1]);
 assert.ok(web.length>0,'no topics found in lib/support.ts: has the file changed shape?');
 assert.deepEqual([...web].sort(),[...backend].sort());
});
test('the list of help requests names the number of rows the backend sends',{skip},()=>{
 const sent=/from support_requests where samkiel_user_id = \$\{samkielUserId\}[^`]* limit (\d+)`/.exec(theirs('support.ts'));
 assert.ok(sent,'the list query was not found in the backend: has the file changed shape?');
 assert.equal(number(ours('components','help','SupportRequests.tsx'),'BACKEND_LIMIT'),Number(sent[1]));
});
test('a page cursor of the data export is the same pattern on both sides',{skip},()=>{
 const found=/\nconst CURSOR = (\/\^[^\n]+\$\/);/.exec(theirs('export.ts'));
 assert.ok(found,'CURSOR not found in the backend: has the file changed shape?');
 // The backend's pattern has groups, to read a cursor's parts back. The proxy only tests one, so its copy has none.
 assert.equal(found[1].replace(/[()]/g,''),'/'+EXPORT_CURSOR.source+'/'+EXPORT_CURSOR.flags);
});
test('deleting is confirmed with the word the backend asks for',{skip},()=>{
 const asked=/confirm !== "([^"]+)"/.exec(theirs('routes.ts'));
 assert.ok(asked,'the confirm check was not found in the backend: has the file changed shape?');
 const typed=/\nconst CONFIRM_WORD = "([^"]+)";/.exec(ours('components','privacy','DeleteData.tsx'));
 assert.ok(typed,'CONFIRM_WORD not found in DeleteData.tsx: has the file changed shape?');
 const sent=/body: \{ confirm: "([^"]+)"/.exec(ours('lib','api','account.ts'));
 assert.ok(sent,'the delete request was not found in lib/api/account.ts: has the file changed shape?');
 assert.equal(typed[1],asked[1],'the word the page asks the person to type');
 assert.equal(sent[1],asked[1],'the word the page sends');
});
test('the delete page names the hours an unfinished payment holds deleting back',{skip},()=>{
 const found=/status = 'pending' and created_at > now\(\) - interval '(\d+) hours'/.exec(theirs('erasure.ts'));
 assert.ok(found,'the pending payment check was not found in the backend: has the file changed shape?');
 assert.equal(PENDING_PAYMENT_HOURS,Number(found[1]));
});
test('the delete page names the hours a deleted number\'s marker is kept at most',{skip},()=>{
 const found=/const MAX_WAIT_MS = (\d+) \* 3600 \* 1000;/.exec(theirSource('billing','grantMarker.ts'));
 assert.ok(found,'MAX_WAIT_MS not found in the backend: has the file changed shape?');
 assert.equal(GRANT_MARKER_HOURS,Number(found[1]));
});
test('the site and Zox itself say the same about what a chat costs',{skip},()=>{
 const told=/a short exchange is usually (\d+) or (\d+) credits/.exec(theirSource('ai','router.ts'));
 assert.ok(told,'the cost of a chat was not found in the backend: has the file changed shape?');
 const costs=ours('lib','costs.ts');
 const shown=/\{ label: "Chat", cost: "Usually (\d+) or (\d+) credits" \}/.exec(costs);
 assert.ok(shown,'the cost of a chat was not found in lib/costs.ts: has the file changed shape?');
 assert.deepEqual(shown.slice(1),told.slice(1));
 const average=/\nconst CHAT_CREDITS = ([\d.]+);/.exec(costs);
 assert.ok(average,'CHAT_CREDITS not found in lib/costs.ts: has the file changed shape?');
 assert.ok(Number(average[1])>=Number(told[1])&&Number(average[1])<=Number(told[2]),'the average behind "around N chats a day" is outside the usual cost');
});
test('the Privacy Policy names every Instagram viewer the backend asks for a post',{skip},()=>{
 const found=/export const INSTAFIX_MIRRORS: readonly string\[\] = \[([^\]]+)\];/.exec(theirSource('social','providers','instafix.ts'));
 assert.ok(found,'INSTAFIX_MIRRORS not found in the backend: has the file changed shape?');
 const hosts=found[1].match(/[\w-]+(?:\.[\w-]+)+/g);
 assert.ok(hosts?.length,'no sites found in INSTAFIX_MIRRORS: has the file changed shape?');
 const policy=ours('app','(marketing)','privacy','page.tsx');
 for(const host of hosts)assert.ok(policy.includes(host),host+' receives post codes but is not in the policy');
});
test('the delete page names the days a payment provider\'s notice is kept whole',{skip},()=>{
 const found=/\n\s*PAYMENT_PAYLOAD_RETENTION_DAYS: [^\n]*\.default\((\d+)\)/.exec(theirSource('config','env.ts'));
 assert.ok(found,'PAYMENT_PAYLOAD_RETENTION_DAYS not found in the backend: has the file changed shape?');
 assert.equal(PAYMENT_NOTICE_DAYS,Number(found[1]));
 // The page says a notice is cut down after those days. The retention job does the cutting, and only while it is switched on, so on has to be its default.
 const job=/\n\s*RETENTION_ENABLED: [^\n]*\.default\("(true|false)"\)/.exec(theirSource('config','env.ts'));
 assert.ok(job,'RETENTION_ENABLED not found in the backend: has the file changed shape?');
 assert.equal(job[1],'true','with the retention job off by default, a notice is never cut down and the page must not say it is');
});
