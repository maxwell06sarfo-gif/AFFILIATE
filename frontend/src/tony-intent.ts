// Character n-grams keep the nearest-example classifier useful for spelling variations.
const examples = {
  links: ['where is my url', 'send someone to the shop', 'where do i find my code', 'give someone my store address'],
  payout: ['cash out', 'how do i collect my money', 'when will the money arrive', 'money has not arrived', 'where is my money'],
  activity: ['how am i doing', 'how many people visited', 'how many people bought', 'is anyone buying', 'how many customers did i bring'],
  earnings: ['what did i make', 'how much have i made', 'what is my cut', 'show me my money breakdown'],
  promotion: ['what should i write', 'how do i market this', 'how do i get customers', 'what should i put on whatsapp', 'what should i tell students'],
  attribution: ['who gets the credit', 'two agents sent the same person', 'someone bought but nothing is showing', 'a student bought through me'],
  refund: ['customer wants their money back', 'buyer returned the item', 'customer cancelled their order'],
  followup: ['who should i contact again', 'who needs a reminder', 'who should i call back'],
  plan: ['what should i do today', 'what is on my agenda', 'what is next on my list'],
} as const

function features(input: string) {
  const grams = new Set<string>()
  for (const word of input.split(' ')) {
    if (/^(i|is|a|the|my|how|what|do|did|should|to|please|me|tony|can|you|tell)$/.test(word)) continue
    const padded = '^' + word + '$'
    for (let i = 0; i + 3 <= padded.length; i++) grams.add(padded.slice(i, i + 3))
  }
  return grams
}

type Label = keyof typeof examples
const training = (Object.keys(examples) as Label[]).flatMap(label =>
  examples[label].map(example => ({ label, grams: features(example) })),
)

export function inferTopic(text: string): Label | undefined {
  const query = features(text)
  if (query.size < 5) return
  const scores = new Map<Label, number>()
  for (const { label, grams } of training) {
    let overlap = 0
    for (const gram of grams) if (query.has(gram)) overlap++
    const similarity = overlap / Math.sqrt(grams.size * query.size)
    scores.set(label, Math.max(scores.get(label) ?? 0, similarity))
  }
  const [best, second] = [...scores].sort((a, b) => b[1] - a[1])
  if (best[1] >= 0.72 && best[1] - second[1] >= 0.07) return best[0]
}
