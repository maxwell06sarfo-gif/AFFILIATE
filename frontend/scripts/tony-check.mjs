import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
registerHooks({ resolve(specifier, context, next) {
  return next(specifier.startsWith('./') && !specifier.endsWith('.ts') ? specifier + '.ts' : specifier, context)
} })
const { classifyLesson } = await import('../src/tony-coach.ts')
const { answerTony, tonyPrompts } = await import('../src/tony.ts')
const questions = {
  start: 'Help me get my first sale', improve: 'How can I boost my sales please',
  weekly: 'Tony can you plan my week', caption: 'Please draft a caption for me',
  channel: 'Can I promote on Instagram', audience: 'Who is my target audience',
  measurement: 'Explain UTM campaign', funnel: 'Tell me about order value',
  task: 'Can you help me create a task', missing: 'Why is my sale missing',
  delivery: 'Help a buyer recover the download link', reminder: 'How do I follow up',
  objections: 'They say it is too expensive', goal: 'Help me set my income target',
  ethics: 'Is it ok to use fake reviews', mapping: 'Explain my Payhip mapping',
  reach: 'How do you explain click through rate', rate: 'What is my conversion rate',
}
let passed = 0
for (const [label, question] of Object.entries(questions)) {
  const actual = classifyLesson(question)
  if (actual === label) passed++
  else console.log(question, label, actual)
}
console.log(passed, '/', Object.keys(questions).length)
assert.equal(passed, Object.keys(questions).length)
for (const q of tonyPrompts) console.log(q, answerTony(q).slice(0, 65))
assert.match(answerTony('my conversion rate', {dashboard: {clicks: 50, conversions: 2}}), /4\.0/)
assert.match(answerTony('write a caption for it', { products: [{name: 'Exam Planner', description: 'Set dates.', hasPayhipMapping: true}] }, [{role: 'user', text: 'Tell me about Exam Planner'}]), /Exam Planner/)
assert.equal(classifyLesson('what is the capital of Bolivia'), undefined)
assert.match(answerTony('show unread messages'), /Messages/)
assert.match(answerTony("My sale isn't showing up"), /reconciliation/)
assert.match(answerTony('My student paid but no link came'), /download page/)
assert.match(answerTony('What is the price of Exam Planner?', { products: [
  {name: 'Exam Planner', description: 'Set dates.', priceMinor: 2300, currency: 'GHS', hasPayhipMapping: true}
] }), /Price: .*23/)
