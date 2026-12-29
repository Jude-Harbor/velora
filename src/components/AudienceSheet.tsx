import React, { useState } from 'react';
import { View } from 'react-native';
import { useAppData } from '@/hooks/AppData';
import type { StatusAudience, StatusAudienceMode } from '@/types';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ChoiceSheet } from './ChoiceSheet';
import { ContactPicker } from './ContactPicker';

export function describeAudience(a: StatusAudience): string {
  if (a.mode === 'all') return 'All contacts';
  if (a.mode === 'only') return `Only ${a.userIds.length} selected`;
  return `All except ${a.userIds.length}`;
}

interface Props {
  visible: boolean;
  value: StatusAudience;
  onChange: (a: StatusAudience) => void;
  onClose: () => void;
}

export function AudienceSheet({ visible, value, onChange, onClose }: Props) {
  const { contacts } = useAppData();
  const [picking, setPicking] = useState<StatusAudienceMode | null>(null);
  const [draft, setDraft] = useState<string[]>(value.userIds);

  return (
    <>
      <ChoiceSheet<StatusAudienceMode>
        visible={visible && !picking}
        title="Who can see this status?"
        value={value.mode}
        options={[
          { value: 'all', label: 'All contacts' },
          { value: 'only', label: 'Only share with…', description: 'Choose specific contacts' },
          { value: 'except', label: 'All contacts except…', description: 'Hide from specific contacts' },
        ]}
        onChange={(mode) => {
          if (mode === 'all') onChange({ mode, userIds: [] });
          else {
            setDraft(value.mode === mode ? value.userIds : []);
            // Defer so the choice sheet can close before the picker opens.
            setTimeout(() => setPicking(mode), 200);
          }
        }}
        onClose={onClose}
      />
      <BottomSheet visible={visible && !!picking} onClose={() => { setPicking(null); onClose(); }}>
        <AppText variant="headline" style={{ paddingHorizontal: 4, marginBottom: 6 }}>
          {picking === 'only' ? 'Share with' : 'Hide from'}
        </AppText>
        <View style={{ height: 400 }}>
          <ContactPicker contacts={contacts} selectedIds={draft} onPick={(u) => setDraft((d) => (d.includes(u.id) ? d.filter((x) => x !== u.id) : [...d, u.id]))} />
        </View>
        <Button
          title={`Done${draft.length ? ` (${draft.length})` : ''}`}
          disabled={draft.length === 0}
          onPress={() => {
            if (picking) onChange({ mode: picking, userIds: draft });
            setPicking(null);
            onClose();
          }}
        />
      </BottomSheet>
    </>
  );
}
