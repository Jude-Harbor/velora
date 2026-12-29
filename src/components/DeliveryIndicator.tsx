import React from 'react';
import { AlertCircle, Check, CheckCheck, Clock } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { DeliveryStatus } from '@/types';

const LABEL: Record<DeliveryStatus, string> = {
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Failed to send',
};

interface Props {
  status: DeliveryStatus;
  size?: number;
  /** Colour for non-read states; defaults to a muted tone. */
  color?: string;
  readColor?: string;
}

export function DeliveryIndicator({ status, size = 14, color, readColor }: Props) {
  const { colors } = useTheme();
  const base = color ?? colors.textTertiary;
  const props = { size, strokeWidth: 2.2, accessibilityLabel: LABEL[status] } as const;
  switch (status) {
    case 'sending':
      return <Clock {...props} color={base} />;
    case 'sent':
      return <Check {...props} color={base} />;
    case 'delivered':
      return <CheckCheck {...props} color={base} />;
    case 'read':
      return <CheckCheck {...props} color={readColor ?? colors.success} />;
    case 'failed':
      return <AlertCircle {...props} color={colors.danger} />;
  }
}
