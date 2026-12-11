import type { AgentProfile, HubCommission, HubDashboard, HubProduct } from './hub-types'

const store = 'https://smartcedidigital.com'
export const sampleAgent: AgentProfile = {
  id: 'preview',
  agentCode: 'AF001',
  displayName: 'Ama',
  status: 'approved',
  createdAt: '2026-12-01T09:00:00Z',
}
export const sampleProducts: HubProduct[] = [
  { id: 'tracker', slug: 'semester-tracker-cgpa', name: 'Semester Tracker + CGPA', description: 'Track your courses, grades, credits, and semester goals in one place.', currency: 'GHS', priceMinor: 3500 },
  { id: 'budget', slug: 'campus-budget-planner', name: 'Campus Budget Planner', description: 'Plan weekly spending, track essentials, and keep tabs on your campus budget.', currency: 'GHS', priceMinor: 2500 },
  { id: 'study', slug: 'exam-study-planner', name: 'Exam Study Planner', description: 'Organise revision sessions, deadlines, and exam priorities.', currency: 'GHS', priceMinor: 3000 },
]
export const sampleDashboard: HubDashboard = {
  clicks: 128, conversions: 9, currency: 'GHS', generalLink: store + '/ref/AF001',
  pendingMinor: 500, verifiedMinor: 1000, approvedMinor: 1500, heldMinor: 500, paidMinor: 1000,
}
export const sampleCommissions: HubCommission[] = [
  { id: 'sample-1', externalReference: 'SAMPLE-001', programName: 'Semester Tracker + CGPA', amountMinor: 500, status: 'approved', currency: 'GHS' },
  { id: 'sample-2', externalReference: 'SAMPLE-002', programName: 'Campus Budget Planner', amountMinor: 500, status: 'verified', currency: 'GHS' },
  { id: 'sample-3', externalReference: 'SAMPLE-003', programName: 'Exam Study Planner', amountMinor: 500, status: 'pending', holdReason: 'Sample refund review', currency: 'GHS' },
]



