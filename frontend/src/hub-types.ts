export type AgentProfile = {
  id: string
  agentCode: string | null
  displayName: string
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  createdAt: string
  reviewedAt?: string | null
}
export type HubProduct = {
  id: string
  slug: string
  name: string
  description: string
  destinationUrl?: string | null
  photoUrl?: string | null
  hasPayhipMapping?: boolean
  priceMinor?: number
  currency?: string
}
export type HubDashboard = {
  clicks: number
  conversions: number
  currency: string
  generalLink: string
  pendingMinor: number
  verifiedMinor: number
  approvedMinor: number
  heldMinor: number
  paidMinor: number
}
export type HubCommission = {
  id: string
  externalReference: string
  programName?: string
  amountMinor: number
  currency?: string
  status: 'pending' | 'verified' | 'approved' | 'held' | 'paid'
  holdReason?: string | null
  createdAt?: string
}
export type ResourceKind = 'plan' | 'followup' | 'content' | 'message'
export type HubResource = {
  id: string
  agentId: string
  kind: ResourceKind
  title: string
  body: string
  status: string
  isAdmin: boolean
  createdAt: string
}




