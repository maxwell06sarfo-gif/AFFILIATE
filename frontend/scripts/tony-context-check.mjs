import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
import test from 'node:test'
registerHooks({resolve(id, context, next) {
  return next(id.startsWith('./') && !id.endsWith('.ts') ? id + '.ts' : id, context)
}})
const { answerTony } = await import('../src/tony.ts')
const ctx = {
  plans: [{title:'Old task',status:'done'}, {title:'Draft post',status:'open'}],
  followups: [{title:'Check in',status:'open'}],
  products: [{name:'Study Guide',description:'Revise for exams.',priceMinor:1250,currency:'GHS',hasPayhipMapping:true}],
  dashboard:{clicks:4, conversions:0, currency:'GHS', pendingMinor:570, approvedMinor:100, paidMinor:200, heldMinor:0, verifiedMinor:0}
}
function check(query, pattern, context=ctx, previous) {
  test(query, () => {
    const history = previous ? [{role:'user', text:previous},{role:'assistant',text:'Check your dashboard.'}] : []
    assert.match(answerTony(query,context,history),pattern)
  })
}
check("What's next?", /Check in[\s\S]+Draft post/)
check("Today's priorities", /Draft post/)
check('Plan my day', /clicks without recorded conversions/)
check('What should I do now?', /mapping/, {})
check('What should I do first?', /Product Studio/, {...ctx,dashboard:null})
check('What can I do today?', /check back tomorrow/, {...ctx,dashboard:{...ctx.dashboard,conversions:1}})
check('Mark it done', /Plan.*Mark done/,ctx,'Show my tasks')
check('Reopen it', /Follow-ups.*Reopen/,ctx,'List follow-ups')
check('And pending?', /Pending .*5\.70/,ctx,'How much have I earned?')
check('What about paid?', /not available/,{},'How much have I earned?')
check('How much?', /12\.50/,ctx,'Tell me about Study Guide')
check('Write a caption', /Study Guide/,ctx,'Tell me about Study Guide')
