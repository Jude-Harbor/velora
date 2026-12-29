import React from 'react';
import { View } from 'react-native';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationSheet({ visible, title, message, confirmLabel, cancelLabel = 'Cancel', destructive, loading, onConfirm, onCancel }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={{ gap: 8, paddingBottom: 18, paddingHorizontal: 4 }}>
        <AppText variant="title" style={{ fontSize: 22, lineHeight: 28 }}>
          {title}
        </AppText>
        {message ? (
          <AppText variant="callout" tone="secondary">
            {message}
          </AppText>
        ) : null}
      </View>
      <View style={{ gap: 10 }}>
        <Button title={confirmLabel} variant={destructive ? 'danger' : 'primary'} onPress={onConfirm} loading={loading} />
        <Button title={cancelLabel} variant="secondary" onPress={onCancel} disabled={loading} />
      </View>
    </BottomSheet>
  );
}
