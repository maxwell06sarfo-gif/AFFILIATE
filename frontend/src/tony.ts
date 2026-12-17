import type { HubCommission, HubDashboard, HubProduct, HubResource } from './hub-types'
import { profitAnswer } from './tony-profit'
import { inferTopic } from './tony-intent'
import { coach } from './tony-coach'

type Task = Pick<HubResource, 'title' | 'status'>
type Product = Pick<HubProduct, 'name' | 'description' | 'priceMinor' | 'currency' | 'hasPayhipMapping'>
type CommissionState = HubCommission['status']
type Topic = 'earnings' | 'activity' | 'payout' | 'commission' | 'refund' | 'attribution' | 'links' | 'promotion' | 'followup' | 'plan' | 'account' | 'product' | 'messages' | 'navigation'

export type TonyContext = {
  dashboard?: HubDashboard | null
  commissions?: readonly HubCommission[]
  followups?: readonly Task[]
  plans?: readonly Task[]
  products?: readonly Product[]
  currency?: string
}

export type TonyTurn = { role: 'user' | 'assistant'; text: string }

export const tonyPrompts = [
  'How do I earn commission?',
  'Plan my week',
  'How can I improve my sales?',
  'How much have I earned?',
  'When am I paid?',
  'Which follow-ups are open?',
  'Which products could I recommend?',
]

const states = {
  pending: { name: 'Pending', amount: 'pendingMinor', explain: 'Smart Cedi has recorded the Payhip commission and still needs to check it.' },
  verified: { name: 'Verified', amount: 'verifiedMinor', explain: 'Smart Cedi has matched the commission against Payhip and it is awaiting approval.' },
  approved: { name: 'Approved', amount: 'approvedMinor', explain: 'The commission is eligible for a manual payout. A transfer still needs to be completed and recorded.' },
  held: { name: 'On hold', amount: 'heldMinor', explain: 'An issue such as a refund is under review. The commission is ineligible for payout while held.' },
  paid: { name: 'Paid', amount: 'paidMinor', explain: 'Smart Cedi recorded the completed Mobile Money transfer against the commission.' },
} as const satisfies Record<CommissionState, { name: string; amount: keyof HubDashboard; explain: string }>

const guides: Partial<Record<Topic, string>> = {
  links: 'Use the general referral link in Today to introduce the store. In Products, choose a product and copy its link when recommending that item. Check that the product is ready for commission tracking before sharing it. If a mapping is missing, ask Smart Cedi in Messages.',
  attribution: 'Smart Cedi remembers the most recent valid referral on that browser for up to 30 days. Checkout uses the relevant Payhip affiliate link when the agent and mapping are eligible. Otherwise, the buyer goes to the direct product link. Smart Cedi verifies commission against the sale reported by Payhip.',
  payout: 'Smart Cedi verifies the Payhip commission, approves eligible records, and records completed Mobile Money transfers. Check Commission for approved and paid amounts. Ask Smart Cedi in Messages if you need an update about an expected payment.',
  commission: 'A Payhip commission moves from pending to verified and then approved before Smart Cedi can record the manual payout as paid. The Hub uses the amount reported by Payhip. Open Commission to check the status of each entry.',
  refund: 'Smart Cedi can place a commission on hold while a refund or discrepancy is under review. A commission is ineligible for payout while held. Open Commission to see the record and contact Smart Cedi in Messages if you need an update.',
  promotion: 'Describe the product accurately and say plainly that you may earn a commission if someone buys through your link. In Product Studio, you can submit a caption for Smart Cedi to review.',
  account: 'Use Apply to submit an application and sign in to check its status. Private agent pages become available after approval. If you can use Messages, contact Smart Cedi there for help with account access or a decision. Keep passwords, verification codes and Mobile Money PINs private.',
  messages: 'Open Messages to read updates or send Smart Cedi a question. Add a clear subject and include the product or commission reference if it helps identify the issue. Keep passwords and Mobile Money PINs out of your message.',
  navigation: 'Start in Today to find your general referral link. Go to Products for product links, Product Studio for content review, Plan for weekly work, and Follow-ups for open tasks. Performance shows referral activity, Commission shows money and review status, and Messages connects you with Smart Cedi.',
}

type Intent = { topic: Topic; phrases: readonly string[]; keywords: readonly string[] }

const intents: Intent[] = [
  { topic: 'followup', phrases: ['follow up', 'follow ups', 'next action', 'open tasks', 'todo list'], keywords: ['followup', 'followups', 'reminder', 'reminders', 'todo'] },
  { topic: 'navigation', phrases: ['how do i use', 'use the system', 'where do i start', 'im new', 'show me around'], keywords: ['onboarding', 'navigation', 'navigate', 'menu'] },
  { topic: 'plan', phrases: ['weekly plan', 'next week', 'my plan', 'plan my', 'how should i start'], keywords: ['plan', 'plans', 'planning', 'schedule', 'goals'] },
  { topic: 'refund', phrases: ['on hold', 'refund review', 'why is it held', 'why is it on hold'], keywords: ['refund', 'refunds', 'hold', 'holds', 'held', 'chargeback'] },
  { topic: 'payout', phrases: ['mobile money', 'when am i paid', 'when will i get paid', 'when do i get paid', 'get paid', 'withdraw my'], keywords: ['payout', 'payouts', 'momo', 'withdraw', 'withdrawal', 'transfer', 'paid'] },
  { topic: 'attribution', phrases: ['how are purchases credited', 'buyer clicked', 'how long does', 'sale missing', 'missing sale', 'does a referral expire'], keywords: ['attribution', 'credited', 'cookie', 'cookies', 'payhip', 'checkout', 'tracking', 'expires', 'expiry'] },
  { topic: 'links', phrases: ['which link', 'product link', 'general link', 'share a link', 'share my'], keywords: ['link', 'links', 'referral', 'referrals', 'share', 'copy', 'mapping'] },
  { topic: 'promotion', phrases: ['how should i describe', 'product studio', 'what can i say', 'make a post'], keywords: ['caption', 'disclosure', 'promote', 'promotion', 'post', 'content', 'advertise', 'disclose'] },
  { topic: 'product', phrases: ['what products', 'which product', 'recommend a product', 'price of', 'product details'], keywords: ['recommend', 'recommendation', 'catalogue', 'catalog', 'products', 'price', 'pricing'] },
  { topic: 'activity', phrases: ['how many clicks', 'how many sales', 'my performance'], keywords: ['click', 'clicks', 'conversion', 'conversions', 'traffic', 'performance'] },
  { topic: 'earnings', phrases: ['how much', 'my earnings', 'what have i earned', 'my balance', 'my commission'], keywords: ['earn', 'earned', 'earning', 'earnings', 'balance', 'income', 'owed'] },
  { topic: 'commission', phrases: ['what does pending mean', 'approval status', 'commission status'], keywords: ['commission', 'commissions', 'verified', 'approved', 'pending', 'reconcile', 'reconciliation'] },
  { topic: 'account', phrases: ['my application', 'account suspended', 'reset password', 'how do i apply'], keywords: ['account', 'password', 'apply', 'application', 'suspended', 'suspension', 'signup', 'approval'] },
  { topic: 'messages', phrases: ['send a message', 'contact smart cedi', 'ask an admin', 'talk to someone', 'get help'], keywords: ['message', 'messages', 'contact', 'support', 'inbox'] },
]

function normalize(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

// Treat a single edit or a swap of adjacent letters as a typo. Short words need an exact match.
function near(word: string, keyword: string) {
  if (word === keyword) return true
  if (Math.min(word.length, keyword.length) < 4 || Math.abs(word.length - keyword.length) > 1) return false

  let index = 0
  while (index < word.length && word[index] === keyword[index]) index++
  if (word.length < keyword.length) return word.slice(index) === keyword.slice(index + 1)
  if (word.length > keyword.length) return word.slice(index + 1) === keyword.slice(index)
  return word.slice(index + 1) === keyword.slice(index + 1) || (
    word[index] === keyword[index + 1] && word[index + 1] === keyword[index]
    && word.slice(index + 2) === keyword.slice(index + 2)
  )
}

function bestTopic(text: string): Topic | undefined {
  const tokens = text.split(' ')
  const words = [...new Set(tokens)]
  const padded = ' ' + text + ' '
  let best: Topic | undefined
  let highest = 0
  for (const { topic, phrases, keywords } of intents) {
    const exact = phrases.some((value) => padded.includes(' ' + value + ' '))
    const fuzzy = !exact && phrases.some((value) => {
      const phraseTokens = value.split(' ')
      return tokens.some((_, index) => phraseTokens.every((word, offset) => near(tokens[index + offset] ?? '', word)))
    })
    const keywordsScore = words.reduce((value, word) => value + (
      keywords.includes(word) ? 3 : keywords.some((keyword) => near(word, keyword)) ? 1 : 0
    ), 0)
    const score = (exact ? 5 : fuzzy ? 4 : 0) + keywordsScore
    if (score > highest) { highest = score; best = topic }
  }
  return highest >= 3 ? best : inferTopic(text) ?? best
}

function matchingStates(text: string): CommissionState[] {
  const words = text.split(' ')
  return (Object.keys(states) as CommissionState[]).filter((status) =>
    status === 'held' ? /\b(held|hold)\b/.test(text) : words.some((word) => near(word, status)),
  )
}

function formatMoney(minor: number, currency: string) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency }).format(minor / 100)
}

function earnings(text: string, context: TonyContext) {
  const dashboard = context.dashboard
  if (!dashboard) return 'Your commission totals are not available in this chat right now. Open Commission or reload the workspace to check your account.'
  if (/\b(today|yesterday|this week|last week|this month|last month|this year|last year)\b/.test(text)) {
    return 'The dashboard supplies all-time totals, so I can’t give a reliable total for that period. Check the dated records in Commission or ask Smart Cedi in Messages about payout dates.'
  }

  const requested = matchingStates(text)
  if (requested.length) return 'From your dashboard: ' + requested.map((status) => (
    states[status].name + ' ' + formatMoney(dashboard[states[status].amount], dashboard.currency)
  )).join(', ') + '.'

  const currency = dashboard.currency
  return 'Your dashboard shows ' + formatMoney(dashboard.paidMinor, currency) + ' paid and '
    + formatMoney(dashboard.approvedMinor, currency) + ' approved for payout. Also recorded: '
    + formatMoney(dashboard.verifiedMinor, currency) + ' verified, ' + formatMoney(dashboard.pendingMinor, currency)
    + ' pending, and ' + formatMoney(dashboard.heldMinor, currency) + ' on hold.'
}

function tasks(items: readonly Task[] | undefined, followup: boolean) {
  const page = followup ? 'Follow-ups' : 'Plan'
  if (!items) return `I don’t have your ${followup ? 'follow-up' : 'planning'} records right now. Open ${page} to check them.`
  const open = items.filter((item) => item.status === 'open')
  if (!open.length) return `There are no open items in the ${followup ? 'follow-ups' : 'plans'} loaded into this chat. Open ${page} to review your list or add one.`
  return `Open ${followup ? 'follow-ups' : 'plans'} in the loaded list:\n`
    + open.slice(0, 4).map((item) => '• ' + item.title.replace(/\s+/g, ' ').slice(0, 160)).join('\n')
    + (open.length > 4 ? `\nOpen ${page} for the rest of the list.` : '')
}

function matchedProduct(text: string, products: readonly Product[] = []) {
  const words = [...new Set(text.split(' ').filter((word) => word.length >= 4))]
  const padded = ' ' + text + ' '
  const exact = products.find((product) => {
    const name = normalize(product.name)
    return name.length >= 4 && padded.includes(' ' + name + ' ')
  })
  if (exact) return exact

  const ranked = products.map((product) => {
    const title = normalize(product.name).split(' ')
    return { product, score: words.reduce((sum, word) => sum + (title.some((term) => near(word, term)) ? 1 : 0), 0) }
  }).sort((a, b) => b.score - a.score)
  return ranked[0]?.score >= 2 && ranked[0].score > (ranked[1]?.score ?? 0) ? ranked[0].product : undefined
}

function productsAnswer(context: TonyContext, product?: Product) {
  if (product) {
    const price = product.priceMinor === undefined ? '' : ' Price: ' + formatMoney(
      product.priceMinor, product.currency ?? context.dashboard?.currency ?? context.currency ?? 'GHS',
    ) + '.'
    const mapping = product.hasPayhipMapping === false
      ? ' Ask Smart Cedi to set up your Payhip mapping before sharing it for commission.'
      : ' Open Products to review the listing and copy its referral link.'
    return product.name + ': ' + product.description.replace(/\s+/g, ' ').slice(0, 350) + price + mapping
  }

  if (!context.products?.length) return 'I don’t have product records to recommend from yet. Open Products to see the current catalogue.'
  const mapped = context.products.filter((item) => item.hasPayhipMapping)
  const options = (mapped.length ? mapped : context.products).slice(0, 3)
  return 'From the products loaded into this chat, you could start with ' + options.map((item) => item.name).join(', ')
    + '. Compare their descriptions in Products and choose the one that fits the student’s goal. Check your Payhip mapping before promoting it for commission.'
}

function nextSteps(context: TonyContext) {
  const steps: string[] = []
  const follow = context.followups?.find(row => row.status === 'open')
  const plan = context.plans?.find(row => row.status === 'open')
  const clean = (task: Task) => task.title.replace(/\s+/g, ' ').slice(0, 100)
  if (follow) steps.push('Open Follow-ups and check “' + clean(follow) + '”. If the person asked for an update, answer their question. Respect any request to stop.')
  if (plan) steps.push('Open Plan and work on “' + clean(plan) + '”. Tap Mark done once you finish.')
  const item = context.products?.find(row => row.hasPayhipMapping)
  if (!item) steps.push('Open Products and check for a working referral link and Payhip mapping before sharing.')
  else if (!context.dashboard?.clicks) steps.push('In Product Studio, draft one short post for ' + item.name + '. Explain who it helps, mention you may earn commission and include your Smart Cedi link.')
  else if (!context.dashboard.conversions) steps.push('Performance shows clicks without recorded conversions. Check that your ' + item.name + ' link opens the right listing. Compare the price and description with your post.')
  else steps.push('Use Performance to note your current clicks and conversions. Try one change to the wording of your ' + item.name + ' post and check back tomorrow.')
  return 'Suggested priorities from the records I can see\n' + steps.map((step, i) => (i + 1) + '. ' + step).join('\n')
}

export function answerTony(question: string, context: TonyContext = {}, history: readonly TonyTurn[] = []) {
  const input = question.trim().slice(0, 700)
  const text = normalize(input)
  const profit = profitAnswer(input, context.dashboard)
  if (profit) return profit

  if (/^(hi|hello|hey)( tony)?$/.test(text)) return 'Hi. Ask about a referral link, your commission totals, a Mobile Money payout or your open follow-ups.'
  if (/^(thanks|thank you)( tony)?$/.test(text)) return 'You’re welcome. Ask me another Smart Cedi question whenever you need help.'
  if (/\b(buyer|buyers|customer|customers|student|students|they)\b/.test(text)
    && /\b(account|sign up|signup|sign in|login|register)\b/.test(text)) {
    return 'Buyers can open a referral link, browse the Smart Cedi store and check out through Payhip without an agent account. The Hub account is for applying and managing affiliate activity.'
  }

  const reference = context.commissions?.find((row) => {
    const key = normalize(row.externalReference)
    return key.length >= 4 && (' ' + text + ' ').includes(' ' + key + ' ')
  })
  if (reference) return `Your loaded commission ${reference.externalReference} is ${states[reference.status].name.toLowerCase()} for ${
    formatMoney(reference.amountMinor, reference.currency ?? context.dashboard?.currency ?? context.currency ?? 'GHS')
  }. ${states[reference.status].explain}`

  const recentQuestions = [...history].reverse().filter(turn => turn.role === 'user').slice(0, 3)
  const previousText = normalize(recentQuestions[0]?.text ?? '')
  if (/\b(what (should|can|do) i do (first|next|today|now)|what ?s next|plan my day|prioriti[sz]e my tasks|what are my priorities|today ?s priorities)\b/.test(text)) return nextSteps(context)
  if (/\b(mark (it |this |that )?(as )?(done|complete)|reopen|finish|complete)\b/.test(text)) {
    const scope = /\b(tasks?|plan|follow ?ups?)\b/.test(text) ? text : previousText
    if (/\b(tasks?|plan|follow ?ups?)\b/.test(scope)) {
      const page = /\bfollow ?ups?\b/.test(scope) ? 'Follow-ups' : 'Plan'
      const action = text.includes('reopen') ? 'Reopen' : 'Mark done'
      return 'Open ' + page + ', find the correct task and tap ' + action + '. I haven’t changed any records.'
    }
  }
  if (/^(and |what about |how about )?(pending|held|approved|verified|paid)( ones?)?$/.test(text)
    && /\b(how much|amount|total|balance|earned|earnings)\b/.test(previousText)) return earnings(text, context)
  const current = matchedProduct(text, context.products)
  const product = current ?? (/\b(it|that|this|one|its|caption|price|cost)\b|^how much$/.test(text)
    ? recentQuestions.map(turn => matchedProduct(normalize(turn.text), context.products)).find(Boolean)
    : undefined)
  const query = current ? text.replace(normalize(current.name), '').trim() : text
  if (product && /^(how much|how much is it|and the price|what about the price)$/.test(query)) return productsAnswer(context, product)
  if (product && /\b(price|cost|how much is)\b/.test(query)
    && !/\b(high|expensive|objection|afford|complain|discount|too much|earn|commission)\b/.test(query)) {
    return productsAnswer(context, product)
  }
  if (/\b(inbox|unread|received messages|my messages)\b/.test(query)) return guides.messages ?? 'Open Messages to check your inbox. I cannot read your private conversations.'
  const suggestion = coach(query, context, product)
  if (suggestion) return suggestion
  if (/^(mark|close|complete|delete|remove|create|add|send|approve|reject|pay|update|cancel)\b/.test(text)) {
    return 'I can explain the steps and read the details shared with this chat. Use the matching Hub page to make a change or send a message.'
  }

  if (product && /\b(about|price|cost|details|tell|recommend|what|how much)\b/.test(text)) return productsAnswer(context, product)

  const askedAmounts = /\b(how much|amount|total|balance|what have i earned)\b/.test(text)
  const status = matchingStates(text)
  if (!askedAmounts && status.length && /\b(mean|means|difference|what is|explain)\b/.test(text)) {
    return status.map((key) => states[key].name + ': ' + states[key].explain).join('\n')
  }

  let topic = bestTopic(text)
  if (askedAmounts && (status.length || topic === 'commission' || topic === 'payout' || topic === 'refund')) topic = 'earnings'
  if (!topic && /^(and |what about |why|how so|how long|when|tell me more)/.test(text)) {
    const previous = [...history].reverse().find((turn) => turn.role === 'user' && normalize(turn.text.slice(0, 700)) !== text)
    topic = previous ? bestTopic(normalize(previous.text.slice(0, 700))) : undefined
    if (/^how long/.test(text) && topic === 'links') topic = 'attribution'
  }

  switch (topic) {
    case 'earnings': return earnings(text, context)
    case 'followup': return tasks(context.followups, true)
    case 'plan': return tasks(context.plans, false)
    case 'product': return productsAnswer(context, product)
    case 'activity': return context.dashboard
      ? `Your dashboard shows ${context.dashboard.clicks} referral clicks and ${context.dashboard.conversions} recorded conversions. These are all-time totals.`
      : 'Your dashboard totals are not available in this chat right now. Open Today to review your referral performance.'
    default: return (topic && guides[topic]) || 'I couldn’t match that to a Smart Cedi topic. Try asking about referral tracking, commissions, a Mobile Money payout or follow-ups. For anything else, send your question in Messages.'
  }
}
