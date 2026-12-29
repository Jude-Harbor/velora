import React from 'react';
import { View } from 'react-native';
import { useAppData } from '@/hooks/AppData';
import { useTheme } from '@/theme/ThemeProvider';
import type { DeliveryStatus, Message } from '@/types';
import { formatClock, formatDuration } from '@/utils/time';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { DeliveryIndicator } from './DeliveryIndicator';

const STATUS_LABEL: Record<DeliveryStatus, string> = {
  sending: 'Sending',
  sent: 'Sent (stored on this device)',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Failed to send',
};

const stamp = (ts: number) => `${new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}, ${formatClock(ts)}`;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <AppText tone="secondary">{label}</AppText>
      <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>{children}</View>
    </View>
  );
}

export function MessageInfoSheet({ message, meId, onClose }: { message: Message | null; meId: string; onClose: () => void }) {
  const { users } = useAppData();
  const mine = message?.senderId === meId;
  return (
    <BottomSheet visible={!!message} onClose={onClose}>
      {message ? (
        <View>
          <AppText variant="headline" style={{ paddingHorizontal: 4, marginBottom: 4 }}>
            Message info
          </AppText>
          <Row label="From">
            <AppText>{mine ? 'You' : users[message.senderId]?.displayName ?? 'Contact'}</AppText>
          </Row>
          <Row label="Sent">
            <AppText>{stamp(message.createdAt)}</AppText>
          </Row>
          {message.editedAt ? (
            <Row label="Edited">
              <AppText>{stamp(message.editedAt)}</AppText>
            </Row>
          ) : null}
          {mine ? (
            <Row label="Status">
              <DeliveryIndicator status={message.status} size={15} />
              <AppText>{STATUS_LABEL[message.status]}</AppText>
            </Row>
          ) : null}
          {message.kind === 'voice' ? (
            <Row label="Voice message">
              <AppText>{formatDuration(message.durationSec ?? 0)}</AppText>
            </Row>
          ) : null}
          {message.reactions.length > 0 ? (
            <View style={{ paddingVertical: 12, gap: 8 }}>
              <AppText tone="secondary">Reactions</AppText>
              {message.reactions.flatMap((r) =>
                r.userIds.map((u) => (
                  <View key={`${r.emoji}_${u}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <AppText style={{ fontSize: 20, lineHeight: 26 }}>{r.emoji}</AppText>
                    <AppText>{u === meId ? 'You' : users[u]?.displayName ?? 'Contact'}</AppText>
                  </View>
                )),
              )}
            </View>
          ) : null}
        </View>
      ) : null}
    </BottomSheet>
  );
}
