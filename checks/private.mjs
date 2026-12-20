import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
const fake=randomUUID()
const child=spawn(process.execPath,['backend/server.mjs'],{env:{PORT:'3689',APP_ORIGIN:'http://127.0.0.1:3689',GROQ_API_KEY:fake,GROQ_MODEL:'demo',GEMINI_API_KEY:fake,GEMINI_MODEL:'demo'},stdio:'inherit'})
async function call(path,opts={}){const result=await fetch('http://127.0.0.1:3689'+path,{...opts,headers:{'Content-Type':'application/json',Origin:'http://127.0.0.1:3689',...opts.headers}});const text=await result.text();assert(!text.includes(fake));return {status:result.status,text}}
try{
let response
for(let i=0;i<100;i++){try{response=await call('/api/features');break}catch{await delay(100)}}
assert.equal(response.status,200)
assert.equal(JSON.parse(response.text).interview,'Groq')
assert.equal(JSON.parse(response.text).discovery,'Gemini')
assert.equal((await call('/api/coach',{method:'POST',body:'{}'})).status,400)
assert.equal((await call('/api/coach',{method:'POST',headers:{Origin:'https://example.org'},body:'{}'})).status,403)
assert.equal((await call('/api/progress')).status,503)
for(const path of ['/.env.local','/backend/server.mjs','/package.json'])assert.equal((await call(path)).status,404)
console.log('Private endpoint checks passed')
}finally{child.kill()}
