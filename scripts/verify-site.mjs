import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const { SITE_URL, MANIFEST, GITHUB_STEP_SUMMARY } = process.env;
const expected = JSON.parse(MANIFEST);
const base = new URL(SITE_URL.endsWith('/') ? SITE_URL : SITE_URL + '/');

async function read(file) {
  const url = new URL(file, base);
  url.searchParams.set('verify', Date.now());
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(file + ' HTTP ' + response.status);
  return response;
}

// A successful deployment request can precede the new files reaching the public site.
for (let attempt = 1; ; attempt++) {
  try {
    const online = await (await read('version.json')).json();
    if (online.version !== expected.version || online.commit !== expected.commit) {
      throw new Error('线上版本尚未更新');
    }
    const html = await (await read('index.html')).arrayBuffer();
    const hash = createHash('sha256').update(new Uint8Array(html)).digest('hex');
    if (hash !== expected.indexSha256) throw new Error('线上首页与目标版本不一致');
    break;
  } catch (error) {
    if (attempt >= 30) throw error;
    console.log('等待站点更新（' + attempt + '/30） ' + error.message);
    await sleep(10000);
  }
}

const summary = '已核验 ' + base.href + '，版本 ' + expected.version + '，提交 ' + expected.commit;
console.log(summary);
appendFileSync(GITHUB_STEP_SUMMARY, summary + '\n');
