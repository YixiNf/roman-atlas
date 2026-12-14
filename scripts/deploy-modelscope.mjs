import { spawnSync } from 'node:child_process';
import { appendFileSync, constants, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const studio = 'Y1skaFlatten/roman-atlas';
const endpoint = 'https://modelscope.cn';
const { MODELSCOPE_API_TOKEN: token, RUNNER_TEMP, GITHUB_OUTPUT } = process.env;
if (!token) throw new Error('请在 GitHub Actions 中配置 MODELSCOPE_API_TOKEN。');
const site = join(RUNNER_TEMP, 'site');
const { version, commit } = JSON.parse(readFileSync(join(site, 'version.json'), 'utf8'));

async function studioApi(deploy = false) {
  const path = '/openapi/v1/studios/' + studio + (deploy ? '/deploy' : '');
  const response = await fetch(endpoint + path, {
    method: deploy ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error('魔搭 ' + path + ' 返回 HTTP ' + response.status);
  const body = await response.json();
  if (!body.success) throw new Error('魔搭请求失败，错误码 ' + body.code);
  return body.data;
}

function syncFiles(dir) {
  // Ask Git for credentials only at authentication time. Never put the token in a remote URL.
  const askpass = join(dir, 'askpass');
  writeFileSync(askpass, [
    '#!/bin/sh',
    'case "$1" in',
    '  *Username*modelscope.cn*) printf "%s\\n" oauth2 ;;',
    '  *Password*modelscope.cn*) printf "%s\\n" "$MODELSCOPE_API_TOKEN" ;;',
    '  *) exit 1 ;;',
    'esac',
  ].join('\n'), { mode: 0o700 });
  const repo = join(dir, 'studio');
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'credential.helper=', '-c', 'http.version=HTTP/1.1', ...args], {
      cwd: args[0] === 'clone' ? dir : repo,
      env: { ...process.env, LC_ALL: 'C', GIT_ASKPASS: askpass, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' },
      encoding: 'utf8',
      timeout: 120000,
    });
    if (result.status !== 0) {
      const detail = result.error?.message || result.stderr || result.stdout;
      throw new Error('魔搭 git ' + args[0] + ' 失败：' + detail.replaceAll(token, '***'));
    }
    return result.stdout.trim();
  };
  git('clone', '--depth=1', '--single-branch', '--branch', 'master', '--no-tags',
      endpoint + '/studios/' + studio + '.git', repo);
  git('lfs', 'install', '--local');
  git('config', 'user.name', 'roman-atlas deployment');
  git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');

  // Preserve the Studio README, LFS rules and file modes. Only the packaged site is managed here.
  const files = readdirSync(site);
  for (const file of files) {
    writeFileSync(join(repo, file), readFileSync(join(site, file)), {
      flag: constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW,
    });
  }
  git('add', '--', ...files);
  if (!git('diff', '--cached', '--name-only')) return false;
  git('commit', '-m', '同步 GitHub ' + version + ' (' + commit.slice(0, 12) + ')');
  git('push', 'origin', 'HEAD:master');
  console.log('魔搭提交 ' + git('rev-parse', '--short', 'HEAD'));
  return true;
}

function siteUrl(host) {
  const url = new URL(host);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.ms.show')) throw new Error('魔搭站点地址异常。');
  return url.origin + '/';
}

async function alreadyLive(info) {
  if (!info.host || (info.runtime?.status || info.status)?.toLowerCase() !== 'running') return false;
  const response = await fetch(siteUrl(info.host) + 'version.json?verify=' + Date.now(), {
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error('读取魔搭版本失败，HTTP ' + response.status);
  return await response.text() === readFileSync(join(site, 'version.json'), 'utf8');
}

const info = await studioApi();
if (info.sdk_type !== 'static' || info.hardware?.startsWith('paid/')) {
  throw new Error('创空间已切换框架或付费资源，请先核对部署设置。');
}
const temp = mkdtempSync(join(RUNNER_TEMP, 'atlas-'));
try {
  const changed = syncFiles(temp);
  if (changed || !await alreadyLive(info)) {
    const result = await studioApi(true);
    console.log('已请求魔搭部署，当前状态 ' + result.status);
  } else {
    console.log('魔搭已运行该版本，跳过重复部署。');
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}

for (let attempt = 0; ; attempt++) {
  const status = await studioApi();
  const state = status.runtime?.status || status.status;
  if (/failed|error/i.test(state)) throw new Error('魔搭部署失败，请查看创空间构建日志。');
  if (String(state).toLowerCase() === 'running' && status.host) {
    appendFileSync(GITHUB_OUTPUT, 'url=' + siteUrl(status.host) + '\n');
    break;
  }
  if (attempt >= 60) throw new Error('等待魔搭启动超时，当前状态 ' + state);
  await sleep(10000);
}
