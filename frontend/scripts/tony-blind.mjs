// Fixed before training. Never feed these probes to the fitting script.
import { registerHooks } from 'node:module'
import { trainingRows } from './tony-data.mjs'
import { execFileSync } from 'node:child_process'
registerHooks({resolve(s,c,n){return n(s.startsWith('./')&&!s.endsWith('.ts')?s+'.ts':s,c)}})
const read = file => execFileSync('git',['show','8ef3eaa:frontend/src/'+file+'.ts'],{encoding:'utf8'})
const source = read('tony-vocabulary').replace(' as const','') + '\n' +
  (await import('node:module')).stripTypeScriptTypes(read('tony-coach').replace(/^import .*$/gm,''))
const baseline = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const candidate = await import('../src/tony-coach.ts')
const probes = {
 start:['new here how do i begin','can a beginner earn through referrals','explain being an affiliate in plain language'],
 weekly:['help schedule tomorrow’s promotions','organise the next seven days for me','what should my daily plan look like'],
 caption:['type a short sales message','need a catchy line for my status','compose a product pitch please'],
 task:['where can i tick off a task','how do i put homework in Plan','undo a completed task'],
 reminder:['remind a lead later','when do i follow up with her','how to check back with an interested buyer'],
 improve:['lots of visits and zero purchases','my conversions dropped this month','how do i grow my commissions'],
 channel:['tips for promoting via tiktok','which platform should i advertise on','can i market in a class whatsapp group'],
 audience:['which students would want this','how to narrow down my audience','help identify the right buyers'],
 objections:['buyer says she cannot pay that much','they think this is a scam','reply to a customer saying too expensive'],
 measurement:['how can i compare posts fairly','what are utm tags for','run a split test on two ads'],
 reach:['define clickthrough rate','difference between impressions and reach','what does ctr stand for'],
 rate:['how many visitors convert as a percentage','work out conversion rate for me','ratio of orders to clicks'],
 goal:['estimate how many orders i need for 90 cedis','set a monthly earnings target','can i forecast my income'],
 funnel:['does a visit alone earn anything','explain stages from click to purchase','what qualifies as a conversion'],
 delivery:['paid but no ebook arrived','lost the download email after checkout','buyer cannot access her purchase'],
 ethics:['should i disclose my commission','can i send unsolicited bulk dms','is it fine to invent a review'],
 missing:['yesterday’s purchase never appeared','commission not showing after checkout','my friend bought yet i got no credit'],
 mapping:['where is my payhip referral url','connect payhip to this product','why does it say mapping unavailable'],
 none:['what is my paid balance','reset my password','where is logout','show unread messages','what is the weather','when is payout day','change my phone number','how do i contact support','my account was suspended','what is my agent id']
}
const seen = new Set(trainingRows.map(r=>r.text.toLowerCase()))
console.log('Exact synthetic overlaps',Object.values(probes).flat().filter(q=>seen.has(q.toLowerCase())))
for(const model of [baseline,candidate]){
 let hit=0, rejected=0, total=0
 for(const [label, prompts] of Object.entries(probes)) for(const q of prompts){
   const got=model.classifyLesson(q)
   if(label==='none'){if(!got) rejected++; else console.log('Unexpected coaching',q,got)}
   else {total++; if(got===label) hit++}
 }
 console.log(model===baseline?'8ef3eaa':'current',{hit,total,rejected,controls:probes.none.length})
}
