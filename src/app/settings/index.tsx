import React, { useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import { setPrefs, usePrefs } from '@/utils/prefs';
import { useRouter } from 'expo-router';
import { AtSign, Ban, Bell, Eye, EyeOff, LogOut, Moon, MonitorSmartphone, Mail, PhoneCall, Smartphone, Sun, Timer, Trash2, Users, MessageSquare, ShieldCheck, Lock, CornerDownLeft, Download } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { Choice, ChoiceSheet } from '@/components/ChoiceSheet';
import { ConfirmationSheet } from '@/components/ConfirmationSheet';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { useAppData } from '@/hooks/AppData';
import { services } from '@/services';
import { ThemePreference, useTheme } from '@/theme/ThemeProvider';
import type { AppSettings } from '@/types';

type Sheet = 'online' | 'disappearing' | null;

const visibilityOptions: Choice<AppSettings['onlineVisibility']>[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'contacts', label: 'My contacts' },
  { value: 'nobody', label: 'Nobody' },
];
const disappearingOptions: Choice<AppSettings['disappearingMessages']>[] = [
  { value: 'off', label: 'Off' },
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '90d', label: '90 days' },
];
const label = (opts: Choice<string>[], v: string) => opts.find((o) => o.value === v)?.label ?? v;

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, preference, setPreference } = useTheme();
  const { settings, me } = useAppData();
  const prefs = usePrefs();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  if (!settings) return null;

  const set = (patch: Partial<AppSettings>) => services.settings.update(patch);
  const ic = (I: typeof Bell) => <I size={20} color={colors.textSecondary} />;
  const themeRow = (value: ThemePreference, title: string, I: typeof Sun, last = false) => (
    <SettingsRow icon={ic(I)} title={title} selected={preference === value} onPress={() => setPreference(value)} last={last} />
  );

  const signOut = async () => {
    setBusy(true);
    await services.auth.signOut();
    setConfirm(null);
    setBusy(false);
    router.dismissAll();
    router.replace('/welcome');
  };
  const deleteAccount = async () => {
    setBusy(true);
    await services.auth.deleteAccount();
    setConfirm(null);
    setBusy(false);
    router.dismissAll();
    router.replace('/welcome');
  };

  return (
    <Screen>
      <AppHeader title="Settings" back />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <SettingsSection title="Appearance">
          {themeRow('light', 'Light', Sun)}
          {themeRow('dark', 'Dark', Moon)}
          {themeRow('system', 'System default', Smartphone, true)}
        </SettingsSection>

        {Platform.OS !== 'web' ? (
          <SettingsSection title="Chats">
            <SettingsRow icon={ic(CornerDownLeft)} title="Enter key sends" toggle={{ value: prefs.enterSends, onChange: (v) => setPrefs({ enterSends: v }) }} />
            <SettingsRow icon={ic(Download)} title="Save photos to gallery" toggle={{ value: prefs.saveToGallery, onChange: (v) => setPrefs({ saveToGallery: v }) }} last />
          </SettingsSection>
        ) : null}

        <SettingsSection title="Privacy">
          <SettingsRow icon={ic(Eye)} title="Online visibility" value={label(visibilityOptions, settings.onlineVisibility)} onPress={() => setSheet('online')} />
          <SettingsRow icon={ic(EyeOff)} title="Read receipts" toggle={{ value: settings.readReceipts, onChange: (v) => set({ readReceipts: v }) }} />
          <SettingsRow icon={ic(Ban)} title="Blocked users" value={String(settings.blockedUserIds.length)} onPress={() => router.push('/settings/blocked')} />
          <SettingsRow icon={ic(Timer)} title="Disappearing messages" value={label(disappearingOptions, settings.disappearingMessages)} onPress={() => setSheet('disappearing')} />
        </SettingsSection>

        <SettingsSection title="Notifications">
          <SettingsRow icon={ic(MessageSquare)} title="Message notifications" toggle={{ value: settings.notifyMessages, onChange: (v) => set({ notifyMessages: v }) }} />
          <SettingsRow icon={ic(Users)} title="Group notifications" toggle={{ value: settings.notifyGroups, onChange: (v) => set({ notifyGroups: v }) }} />
          <SettingsRow icon={ic(PhoneCall)} title="Call notifications" toggle={{ value: settings.notifyCalls, onChange: (v) => set({ notifyCalls: v }) }} last />
        </SettingsSection>

        <SettingsSection title="Security">
          <SettingsRow icon={ic(Lock)} title="Encryption information" onPress={() => router.push('/settings/encryption')} />
          <SettingsRow icon={ic(MonitorSmartphone)} title="Linked devices" onPress={() => router.push('/settings/devices')} />
          <SettingsRow icon={ic(ShieldCheck)} title="Security information" onPress={() => router.push('/settings/encryption')} last />
        </SettingsSection>

        <SettingsSection title="Account">
          <SettingsRow icon={ic(Mail)} title="Email" value={me?.email} onPress={() => router.push('/account')} />
          <SettingsRow icon={ic(AtSign)} title="Username" value={me ? `@${me.username}` : undefined} onPress={() => router.push('/edit-profile')} />
          <SettingsRow icon={<LogOut size={18} color={colors.danger} />} title="Log out" destructive onPress={() => setConfirm('logout')} />
          <SettingsRow icon={<Trash2 size={18} color={colors.danger} />} title="Delete account" destructive onPress={() => setConfirm('delete')} last />
        </SettingsSection>

      </ScrollView>

      <ChoiceSheet visible={sheet === 'online'} title="Who can see when I’m online" options={visibilityOptions} value={settings.onlineVisibility} onChange={(v) => set({ onlineVisibility: v })} onClose={() => setSheet(null)} />
      <ChoiceSheet
        visible={sheet === 'disappearing'}
        title="Disappearing messages"
        options={disappearingOptions}
        value={settings.disappearingMessages}
        onChange={(v) => set({ disappearingMessages: v })}
        onClose={() => setSheet(null)}
      />
      <ConfirmationSheet visible={confirm === 'logout'} title="Log out of VELORA?" message="You’ll need to verify your phone number to sign back in." confirmLabel="Log out" destructive loading={busy} onCancel={() => setConfirm(null)} onConfirm={signOut} />
      <ConfirmationSheet
        visible={confirm === 'delete'}
        title="Delete your account?"
        message="This permanently removes your profile, conversations and statuses. This can’t be undone."
        confirmLabel="Delete account"
        destructive
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={deleteAccount}
      />
    </Screen>
  );
}
