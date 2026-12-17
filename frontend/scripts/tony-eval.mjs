// Initially independent, now a regression check after tuning compound cues.
import { registerHooks } from 'node:module'
registerHooks({ resolve(id, ctx, next) {
  return next(id.startsWith('./') && !id.endsWith('.ts') ? id + '.ts' : id, ctx)
} })
const { classifyLesson } = await import('../src/tony-coach.ts')
const { answerTony } = await import('../src/tony.ts')
const cases = [
  ['missing', 'My friend bought it but my commission is missing'],
  ['caption', 'Write a WhatsApp caption for my class group'],
  ['delivery', 'Student paid but did not get the file'],
  ['improve', 'Plenty of clicks but nobody buys'],
  ['ethics', 'Can I post fake testimonials?'],
  ['goal', 'How many sales to earn GHS 100?'],
  ['objections', 'She said the price is too high'],
  ['weekly', 'Give me a seven day selling plan'],
  ['task', 'Where do I add a new task?'],
  ['rate', 'Can you calculate my conversion percentage?'],
  [undefined, 'How much commission is pending?'],
  [undefined, 'Delete my account'],
  [undefined, 'When will my Mobile Money arrive?'],
  [undefined, 'What is the exchange rate?'],
  [undefined, 'Help me download my commission report'],
  [undefined, 'I forgot my password'],
]
let matched = 0
for (const [expected, query] of cases) {
  const actual = classifyLesson(query)
  if (actual === expected) matched++
  else console.log({query, expected, actual, reply: answerTony(query).slice(0, 65)})
}
console.log('Correct routes including abstentions', matched, '/', cases.length)
if (matched !== cases.length) process.exitCode = 1
