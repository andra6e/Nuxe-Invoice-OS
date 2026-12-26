import { Badge } from '@/components/ui/badge'
import { CLIENT_TYPE_LABEL, type ClientType } from '@/lib/catalog'

export function ClientTypeBadge({ type }: { type: ClientType }) {
  return <Badge tone={type === 'agency' ? 'violet' : 'neutral'}>{CLIENT_TYPE_LABEL[type] ?? type}</Badge>
}
