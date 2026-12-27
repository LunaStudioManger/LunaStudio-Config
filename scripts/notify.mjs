import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const before = process.env.BEFORE_SHA;
if (!/^[a-f0-9]{40}$/.test(before || '') || /^0+$/.test(before)) throw new Error('Missing baseline commit');
for (const [file, category, secret] of [['catalogs/updates.json','게임 업데이트','BYPASS_WEBHOOK'], ['catalogs/online.json','온라인','ONLINE_WEBHOOK']]) {
  let old;
  try { old = execFileSync('git',['show',`${before}:${file}`],{encoding:'utf8',stdio:['ignore','pipe','ignore']}); } catch { console.log(`Baseline unavailable: ${file}; skipping`); continue; }
  const previous = JSON.parse(old);
  const current = JSON.parse(readFileSync(file,'utf8'));
  const ids = new Set(previous.map(g => String(g.appId)));
  const url = process.env[secret];
  if (!current.some(g => !ids.has(String(g.appId)))) continue;
  if (!url) throw new Error(`Missing ${secret}`);
  for (const game of current) {
    const id = String(game.appId);
    if (!/^\d{1,12}$/.test(id) || ids.has(id)) continue;
    const title = String(game.title || '').replace(/[\r\n*`]/g,' ').slice(0,200);
    if (!title) continue;
    const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),body:JSON.stringify({username:'LunaStudio',allowed_mentions:{parse:[]},embeds:[{title:`새로운 ${category}이 추가되었습니다!`,description:`**${title}**\n\n새로운 게임으로 새로운 경험을 해보세요!\n\n[스팀 바로가기](https://store.steampowered.com/app/${id}/)`,color:0xD9A7EF,image:{url:`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`}}]})});
    if (!response.ok) throw new Error(`Discord HTTP ${response.status}`);
    ids.add(id);
  }
}
