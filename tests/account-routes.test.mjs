// Which account requests the dashboard passes on to the backend, and which
// of them must carry the dashboard's own header (lib/accountRoutes.ts).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {accountRequestAllowed,accountRequestTimeout,exportPageQuery,isExportPage,needsDashboardHeader,DASHBOARD_HEADER,DASHBOARD_HEADER_VALUE,EXPORT_CURSOR} from '../lib/accountRoutes.ts';

const CURSOR='2026-12-01T10:00:00.000002Z_00000000-0000-4000-8000-000000000002';
/** Every read the pages make, one of each kind. */
const GETS=['','/usage','/usage/times','/payments/packages','/payments/transactions/01JABCDEFGH','/referrals','/support','/export','/export/messages','/export/usage'];
const POSTS=['/link-code','/unlink','/payments/checkout','/support','/delete'];
const here=path.dirname(fileURLToPath(import.meta.url));
const source=(...parts)=>readFileSync(path.join(here,'..',...parts),'utf8');

test('every page reads and changes only what it is allowed to',()=>{
 for(const path of GETS)assert.equal(accountRequestAllowed('GET',path),true,'GET '+path);
 for(const path of POSTS)assert.equal(accountRequestAllowed('POST',path),true,'POST '+path);
});
test('everything else is refused: wrong methods, near misses and paths that try to climb out',()=>{
 for(const path of ['/delete','/unlink','/link-code','/payments/checkout','/referrals/','/export/','/export/messages/1','/export/usage/','/export/requests','/support/1','/payments/transactions/','/payments/transactions/a/b','/payments/transactions/../export','/admin','//export','/Export'])
  assert.equal(accountRequestAllowed('GET',path),false,'GET '+path);
 for(const path of ['','/usage','/usage/times','/referrals','/export','/export/messages','/export/usage','/payments/packages','/payments/transactions/01JABCDEFGH','/delete/','/support/'])
  assert.equal(accountRequestAllowed('POST',path),false,'POST '+path);
 for(const method of ['DELETE','PUT','PATCH','HEAD','OPTIONS','get','post'])for(const path of ['','/delete','/support','/export'])assert.equal(accountRequestAllowed(method,path),false,method+' '+path);
});
test('a checkout, the data export and deleting data get longer to answer',()=>{
 for(const path of ['/payments/checkout','/export','/export/messages','/export/usage','/delete'])assert.equal(accountRequestTimeout(path),45000,path);
 for(const path of ['','/usage','/referrals','/support','/unlink'])assert.equal(accountRequestTimeout(path),15000,path);
});
test('only the two long lists of the export come in pages',()=>{
 for(const path of ['/export/messages','/export/usage'])assert.equal(isExportPage(path),true,path);
 for(const path of ['','/export','/usage','/export/messages/','/export/Usage'])assert.equal(isExportPage(path),false,path);
});
test('an export page passes on only a real cursor',()=>{
 assert.equal(exportPageQuery(null),'');
 assert.equal(exportPageQuery(CURSOR),'?before='+encodeURIComponent(CURSOR));
 assert.ok(EXPORT_CURSOR.test(CURSOR));
 for(const bad of ['','1','2026-12-01T10:00:00Z',CURSOR+' or 1=1',CURSOR+'&days=7','2026-12-01T10:00:00.000002Z_not-a-uuid',' '+CURSOR,'2026-12-01T10:00:00.000002Z_ABCDEF00-0000-4000-8000-000000000002'])
  assert.equal(exportPageQuery(bad),null,JSON.stringify(bad));
});

// The data export must not be startable from another site: the session
// cookies go with any request, and /export messages the person on WhatsApp.
test('every read of the data export needs the dashboard header, and no other request does',()=>{
 for(const path of GETS)assert.equal(needsDashboardHeader('GET',path),path.startsWith('/export'),'GET '+path);
 // What changes something is checked by its Origin instead (lib/server.ts).
 for(const path of [...POSTS,'/export','/export/messages'])assert.equal(needsDashboardHeader('POST',path),false,'POST '+path);
 for(const path of ['/export/','/Export','/exports','/export/messages/1'])assert.equal(needsDashboardHeader('GET',path),false,'GET '+path);
});
test('the header is one another site cannot send without asking this server first',()=>{
 // The few headers a browser lets any page put on a request to another site.
 assert.ok(!['accept','accept-language','content-language','content-type','range'].includes(DASHBOARD_HEADER.toLowerCase()));
 assert.match(DASHBOARD_HEADER,/^[A-Za-z][A-Za-z0-9-]*$/);
 assert.match(DASHBOARD_HEADER_VALUE,/^[A-Za-z0-9]+$/);
});
test('the browser sends the header on every call',()=>{
 const client=source('lib','api','client.ts');
 assert.equal(client.split('fetch(').length-1,1,'lib/api/client.ts no longer makes its calls in one place: does each carry the header?');
 assert.match(client,/headers:\s*\{\s*\[DASHBOARD_HEADER\]:\s*DASHBOARD_HEADER_VALUE\b/,'the header is not sent: has the file changed shape?');
});
test('the server refuses an export without the header before it asks the backend for anything',()=>{
 const server=source('lib','server.ts');
 const check=/if \(needsDashboardHeader\(request\.method, suffix\) && request\.headers\.get\(DASHBOARD_HEADER\) !== DASHBOARD_HEADER_VALUE\) return NextResponse\.json\(\{ error: "Invalid origin" \}, \{ status: 403 \}\);/.exec(server);
 assert.ok(check,'the check was not found in lib/server.ts: has the file changed shape?');
 const asked=server.indexOf('fetch(`${backendBase}/api/account');
 assert.ok(asked>0,'the request to the backend was not found in lib/server.ts: has the file changed shape?');
 assert.ok(check.index<asked,'the backend is asked before the header is checked');
});
