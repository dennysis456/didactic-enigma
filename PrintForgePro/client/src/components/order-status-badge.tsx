import { Badge } from "@/components/ui/badge";

interface OrderStatusBadgeProps {
  status: string;
}

export default function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'pending_review':
        return { label: 'Pending Review', variant: 'secondary' as const };
      case 'approved':
        return { label: 'Approved', variant: 'default' as const };
      case 'in_progress':
        return { label: 'In Progress', variant: 'default' as const };
      case 'quality_check':
        return { label: 'Quality Check', variant: 'default' as const };
      case 'completed':
        return { label: 'Completed', variant: 'default' as const };
      case 'cancelled':
        return { label: 'Cancelled', variant: 'secondary' as const };
      case 'rejected':
        return { label: 'Rejected', variant: 'destructive' as const };
      default:
        return { label: status, variant: 'secondary' as const };
    }
  };

  const config = getStatusConfig(status);

  return (
    <Badge variant={config.variant} data-testid={`status-badge-${status}`}>
      {config.label}
    </Badge>
  );
}
