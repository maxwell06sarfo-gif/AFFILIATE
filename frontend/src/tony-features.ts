const stopWords = new Set(('a an and are as can could do does for get how i in is it me my of on should the to what where why with you please tony help explain tell some would about hey hi hello pls kindly smart cedi').split(' '))

export function signals(text: string) {
  const words = text.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/)
    .filter(word => word && !stopWords.has(word))
    .map(word => word.length > 4 ? word.replace(/([^s])s$/, '$1') : word)
  return [...new Set([...words, ...words.slice(1).map((word, i) => words[i] + '_' + word)])]
}
