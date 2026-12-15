import type { HubDashboard } from './hub-types'

export function profitAnswer(question: string, dashboard?: HubDashboard | null): string | undefined {
  const input = question.trim().toLowerCase()
  if (!/\b(profits?|net (income|earnings|pay)|take.home)\b/.test(input)) return
  if (/\b(increase|improve|grow|boost|maximi[sz]e|more)\b/.test(input)) {
    return 'Compare clicks and confirmed purchases in Performance. Try one relevant product and one new caption at a time. Track promotion costs separately so you can compare them with commissions actually paid.'
  }
  if (!dashboard) return 'Profit is income minus expenses. Open Commission to check paid commissions, then subtract what you spent promoting products over the same period.'

  const money = new Intl.NumberFormat('en-GH', { style: 'currency', currency: dashboard.currency || 'GHS' })
  const paid = money.format(dashboard.paidMinor / 100)
  const basis = `Your dashboard shows ${paid} paid in total. This excludes unpaid commissions.`
  if (/\b(today|yesterday|week|month|year|since|per sale|each sale)\b/.test(input)) {
    return `I only have an overall paid total. ${basis} For a shorter period, subtract the costs for that period from the payouts received during it.`
  }
  const amounts = input.match(/\d[\d.,]*/g)
  const spending = input.match(/\b(?:spent|spend|expenses?|costs?|minus)\s*(?:of|are|is|was|were|:)?\s*(?:ghs|gh₵|gh¢|₵|¢)?\s*(\d+(?:\.\d{1,2})?)(?![\d,]|\.\d)/)
  if (!spending || amounts?.length !== 1 || /[$€£%]|\b(?:usd|eur|gbp|dollars?)\b/.test(input) || dashboard.currency !== 'GHS') {
    return `${basis} To estimate cash profit, subtract total promotion costs from paid commissions. I don’t know your expenses.` +
      (dashboard.currency === 'GHS' ? ' Try “What is my profit if I spent GH₵20?” using your own total costs.' : '')
  }
  const cost = Math.round(Number(spending[1]) * 100)
  if (!Number.isSafeInteger(cost)) return 'Please enter your total costs in cedis with up to two decimal places.'
  const net = dashboard.paidMinor - cost
  return `${basis} After ${money.format(cost / 100)} in expenses, your estimated cash ${net < 0 ? 'loss' : 'profit'} is ${money.format(Math.abs(net) / 100)}. This assumes those expenses cover the same period as your payouts.`
}
