import { vocabulary } from './tony-vocabulary'
import { signals } from './tony-features'
import { coefficients, categories } from './tony-weights'
import type { TonyContext } from './tony'

const lessons = {
  reach: ['ctr', 'what is reach', 'impressions vs clicks', 'how many people saw my post', ...vocabulary.reach.map(metric => 'what is ' + metric)],
  start: ['how do i earn commission', 'get my first sale', 'what is affiliate marketing', 'start earning money', 'how can i make money here', 'how does affiliate marketing work', 'become a successful affiliate', 'teach me affiliate marketing'],
  improve: ['improve my sales', 'earn more commission', 'get more clicks', 'why no sales', 'clicks but nobody buys', 'zero conversions', 'increase my earnings', 'get more customers', 'how can i boost sales', 'my link gets no clicks', 'my sales are low'],
  rate: ['conversion rate', 'sales per click', 'click to sale ratio', 'calculate my conversion percentage', 'what percentage of my clicks convert'],
  funnel: ['sales funnel', 'clicks vs sales', 'what is conversion', 'customer journey', 'what counts as a sale', 'do clicks pay', 'do i earn per click', ...vocabulary.funnel.map(word => 'what is ' + word)],
  channel: ['where should i post', 'promote on whatsapp', 'whatsapp status tips', 'advertise on campus', 'best channels to promote', 'make a reel', 'reach students online', ...vocabulary.channel.flatMap(name => ['how to promote on ' + name, name + ' marketing tips'])],
  audience: ['target audience', 'choose a niche', 'identify prospects', 'who should i sell to', 'find potential customers', 'how to pick a product', 'choose a product for students', ...vocabulary.audience.map(name => 'reaching ' + name + ' customers')],
  measurement: ['compare two campaigns', 'track marketing channels', 'ab testing', 'which post works best', 'test my captions', 'what is utm', 'measure promotion results', ...vocabulary.measurement.map(word => 'what is ' + word)],
  objections: ['too expensive', 'price objection', 'cannot afford', 'what if they say no', 'customer says its costly', 'handle rejection', 'student does not trust me', 'build customer trust'],
  weekly: ['weekly strategy', 'seven day plan', 'make a weekly plan', 'build a schedule', 'daily routine', 'what should i do today', 'plan my week', 'give me a plan', 'campaign calendar'],
  caption: ['write a caption', 'create a post', 'draft a pitch', 'draft a social caption', 'give me a sample message', 'sales copy example', 'write a whatsapp status', 'make an ad', 'show me a caption', 'write one for me'],
  ethics: ['spam', 'bulk dms', 'fake reviews', 'guarantee results', 'what is disclosure', 'disclose my commission', 'share in groups', 'post in group chats', 'buy through my own link'],
  reminder: ['how to follow up', 'follow up example', 'what to say after no reply', 'how to remind a buyer', 'when should i follow up', 'write a follow up message'],
  task: ['create a task', 'add task', 'mark task done', 'reopen a task', 'how to use plan', 'finish my task', 'complete tasks', 'how to do tasks', 'add a follow up'],
  missing: ['customer bought but no commission', 'sale not showing', 'missing commission', 'no commission after purchase', 'not credited', 'buyer paid but nothing shows', 'sale missing'],
  mapping: ['payhip mapping', 'attribution awaiting setup', 'product is not mapped', 'set up payhip', 'where do i get my affiliate key', 'payhip affiliate url'],
  delivery: ['customer download', 'recover download link', 'buyer missing receipt', 'access purchased product', 'where is my file', 'product not received'],
  goal: ['how many sales do i need', 'set income target', 'reach my sales goal', 'estimate future income', 'how much per sale', 'how much can i earn', 'commission percentage', 'how much will i make'],
}

type Lesson = keyof typeof lessons
const stop = new Set('a an and are as can could do does for get how i in is it me my of on should the to what where why with you please tony help explain tell some would about'.split(' '))
function features(sentence: string) {
  const terms = new Set<string>()
  for (const word of sentence.toLowerCase().split(/[^a-z0-9]+/)) {
    if (!word || stop.has(word)) continue
    terms.add(word)
    const token = '^' + word + '$'
    for (let i = 0; i + 3 <= token.length; i++) terms.add('#' + token.slice(i, i + 3))
  }
  return terms
}

// Fit inverse document frequencies once per page. Input never leaves the browser.
const samples = (Object.keys(lessons) as Lesson[]).flatMap(label =>
  lessons[label].map(example => ({ label, terms: features(example) })))
const frequencies = new Map<string, number>()
for (const { terms } of samples) {
  for (const term of terms) frequencies.set(term, (frequencies.get(term) ?? 0) + 1)
}
function vector(terms: Set<string>) {
  const weights = new Map<string, number>()
  let sum = 0
  for (const term of terms) {
    const weight = Math.log((samples.length + 1) / (1 + (frequencies.get(term) ?? 0))) * (term.startsWith('#') ? 0.5 : 1)
    weights.set(term, weight)
    sum += weight ** 2
  }
  for (const [term, weight] of weights) weights.set(term, weight / Math.sqrt(sum))
  return weights
}
const model = samples.map(({ label, terms }) => ({ label, weights: vector(terms) }))

// Low-margin predictions defer to the Hub's account and navigation handlers.
function predict(text: string): Lesson | undefined {
  const logits = new Int32Array(categories.length)
  for (const term of signals(text)) {
    const pairs = coefficients.get(term)
    if (!pairs) continue
    for (let i = 0; i < pairs.length; i += 2) logits[pairs[i]] += pairs[i + 1]
  }
  const [best, runnerUp] = [...logits].sort((a, b) => b - a)
  if (best >= 150 && best - runnerUp >= 90) return categories[logits.indexOf(best)]
}

export function classifyLesson(text: string): Lesson | undefined {
  // Compound cues retain the user's intent when channel or buyer details dilute similarity.
  const words = text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ')
  if (/\b(fake|made up|false|fabricated) (testimonials?|reviews?|endorsements?)\b/.test(words)) return 'ethics'
  if (/\b(paid|bought|purchased|customer|buyer)\b/.test(words)
    && /\b(no|missing|never|didnt|did not|cannot|cant|not received)\b/.test(words)
    && /\b(file|download|receipt|ebook|link)\b/.test(words)) return 'delivery'
  if (/\b(sale|commission)s? (isn ?t|aren ?t|hasn ?t|haven ?t) (showing|appeared|been recorded)\b/.test(words)) return 'missing'
  if (/\b(missing|untracked) (commission|sale)s?\b|\b(commission|sale)s? (is |are |still )?(missing|not showing|not recorded|hasnt appeared)\b/.test(words)) return 'missing'
  if (/\b(write|draft|create|compose|suggest|generate)\b/.test(words) && /\bcaptions?\b/.test(words)) return 'caption'
  if (/\bhow many (sales|orders|conversions)\b/.test(words) && /\b(earn|make|reach|target|goal)\b/.test(words)) return 'goal'
  if (/\b(price|cost) (is |was |seems )?(too high|too much|too expensive)\b/.test(words)) return 'objections'
  if (/\b(password|account|payouts?|momo|mobile money|balance|pending|held|withdraw|paid out|refunds?|report|exchange rate)\b/.test(words)) return
  const query = vector(features(text))
  const scores = new Map<Lesson, number>()
  for (const { label, weights } of model) {
    let similarity = 0
    for (const [term, weight] of weights) similarity += (query.get(term) ?? 0) * weight
    scores.set(label, Math.max(similarity, scores.get(label) ?? 0))
  }
  const [first, second] = [...scores].sort((a, b) => b[1] - a[1])
  if (first[1] >= 0.63 && first[1] - second[1] > 0.07) return first[0]
  if (/\b(earned|earnings so far|so far|total|open|overdue|due|outstanding|copy|password|login|logout|approved|verified|rejected|suspended|already paid|paid me|my earnings|my commissions|my tasks|my follow ups|my products|my sales|my clicks|my links)\b/.test(words)) return
  return predict(words)
}

export function coach(text: string, context: TonyContext, product?: NonNullable<TonyContext['products']>[number]) {
  const lesson = classifyLesson(text)
  const dashboard = context.dashboard
  const suggestion = product ?? context.products?.find(item => item.hasPayhipMapping)
  const name = suggestion?.name ?? 'one product with an active Payhip mapping'
  switch (lesson) {
    case 'reach': return 'Reach counts people who see a post. Impressions count displays, including repeat views. Click-through rate (CTR) is clicks divided by impressions times 100. Use the same campaign dates and platform for both counts. Hub clicks alone cannot tell you reach or CTR.'
    case 'start': return 'Affiliate marketing means recommending something with your own tracked link.\n1. Ask one student what they need help with.\n2. Check Products for a good fit and confirm tracking is ready.\n3. Copy the branded link and explain that you may earn a commission.\n4. Check Performance for clicks and Commission for Payhip-confirmed amounts. A click alone earns nothing.'
    case 'improve': {
      const advice = !dashboard ? 'Check Performance for clicks and confirmed sales first.'
        : !dashboard.clicks ? 'Start with visibility. Test your branded link and share one useful example where posting is allowed.'
        : !dashboard.conversions ? 'You have visits but no confirmed sales yet. Check the product mapping and ask about missing Payhip records before changing the pitch.'
        : 'Compare a recent post with a different opening sentence. Keep the audience and product the same so you can judge the change.'
      return advice + '\nTry a short demonstration of ' + name + '. Show what the buyer gets and the actual price. Ask one interested student what still feels unclear.'
    }
    case 'rate': return !dashboard?.clicks ? 'A sales-per-click rate needs at least one recorded click. Check Performance first.'
      : `All-time sales per 100 clicks: ${dashboard.conversions} confirmed sales ÷ ${dashboard.clicks} clicks × 100 = ${(100 * dashboard.conversions / dashboard.clicks).toFixed(1)}. Repeat visits or multiple sales can affect this ratio. It measures records, not unique people.`
    case 'funnel': return 'A funnel is the path from seeing a post to buying. Someone opens your link, visits the store and may buy at checkout. Order value is what the buyer spends. Payhip separately reports your commission. A click, a quantity or the time to purchase cannot tell you that amount.'
    case 'channel': return 'For a WhatsApp status, show one real problem and one example. For a short video, demonstrate one step on your own screen using sample details. End with a clear next step and a commission disclosure. Use your branded product link. Ask permission before posting in a class group.'
    case 'audience': return 'Start with a specific need. Ask “What is hardest to organise this week?” For spending, look for budgeting tools. For grades, check whether the student uses CWA or CGPA. Show returning buyers what is different before recommending another item. Verify the description in Products first.'
    case 'measurement': return 'UTM tags describe the source, medium and campaign behind a visit. Keep your Hub link intact. To compare posts, note the current clicks and sales in Plan, change just one sentence and check Performance again after equal time windows. Other visits and delayed sales can affect totals. The dashboard cannot prove which post caused a sale.'
    case 'objections': return 'Try “Thanks for telling me. Is it the price or are you unsure what is inside?” If they want details, show the real price and one example from Products. Respect their budget and accept a no. Avoid invented discounts or deadlines.'
    case 'weekly': return 'Add these to Plan using Add task.\nDay 1 · Ask what students need.\nDay 2 · Check the price and tracking for ' + name + '.\nDay 3 · Draft a short example in Product Studio.\nDay 4 · Check review feedback and revise.\nDay 5 · Share the approved copy with your branded link.\nDay 6 · Follow up with anyone who asked.\nDay 7 · Compare clicks and confirmed sales. Pick one change for next week.'
    case 'caption': return !suggestion || !suggestion.hasPayhipMapping ? 'Choose a mapped product in Products first. In Product Studio, select its name to prepare a draft with your own link.'
      : `Draft for review\n“Looking for a student resource? Take a look at ${suggestion.name}. ${suggestion.description.slice(0, 240)} I may earn a commission if you buy through my link.”\n\nOpen Product Studio, select ${suggestion.name}, check the wording and keep the branded link in the draft. Submit for review before sharing.`
    case 'ethics': return 'Tell people “I may earn a commission if you buy through this link.” Keep this beside the recommendation. Ask group admins before posting. Use genuine examples and respect anyone who declines. Avoid self-referrals, made-up reviews, mass messages or promises of results.'
    case 'reminder': return 'If the student asked for a reminder, agree on a time. Open Follow-ups, enter a name and a short note, then tap Add follow-up. At that time ask “Would you like the product details again?” If they decline, stop. Tap Mark done after you finish.'
    case 'task': return 'Open Plan. Type a Task name, add Notes and tap Add task. For a reminder use Follow-ups → Add follow-up. Mark done closes a task and Reopen puts it back. Tasks help organise your work. Completing one does not earn a commission.'
    case 'missing': return 'Check Commission and look for a pending or held entry. Check Products for a tracking warning. If the purchase is missing, use Messages to send Smart Cedi the product name, date and Payhip reference if available. Ask for reconciliation. Leave out buyer contact details and payment secrets.'
    case 'mapping': return 'A mapping connects your Smart Cedi product link to your Payhip affiliate link. Ask Smart Cedi in Messages to confirm product access. In your Payhip affiliate dashboard, copy the assigned product URL from Affiliate Links for the administrator. Wait for setup, then share only your Smart Cedi link with students.'
    case 'delivery': return 'Ask the buyer to check the Payhip receipt and download page, including the email spam folder. If the receipt is missing, have them contact the seller directly with their purchase reference. Keep buyer information out of public chats.'
    case 'goal': return 'Payhip determines the actual commission for each sale. Check Commission for confirmed amounts. For a planning estimate, divide the goal by a previously confirmed amount for the same product and round up. Rates, refunds and approvals may change. Use paid amounts for a cash goal.'
  }
}
