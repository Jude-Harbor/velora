import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, TextInput, View } from 'react-native';
import { notify } from '@/utils/notify';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Play, Type, Users, X } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { AudienceSheet, describeAudience } from '@/components/AudienceSheet';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { services } from '@/services';
import { darkPalette } from '@/theme/tokens';
import type { StatusAudience } from '@/types';

type Mode = 'text' | 'media';

const statusBackgrounds = ['#6B8DFF', '#35C99A', '#E3799A', '#E3A15D', '#7B6FD6', '#171717'];

export default function CreateStatus() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  const [bg, setBg] = useState(statusBackgrounds[0]);
  const [media, setMedia] = useState<{ uri: string; video: boolean } | null>(null);
  const [audience, setAudience] = useState<StatusAudience>({ mode: 'all', userIds: [] });
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [posting, setPosting] = useState(false);

  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8, videoMaxDuration: 30 });
      if (!r.canceled && r.assets[0]) setMedia({ uri: r.assets[0].uri, video: r.assets[0].type === 'video' });
    } catch {
      notify('Something went wrong', 'We couldn’t open your library. Please try again.');
    }
  };

  const canPost = mode === 'text' ? text.trim().length > 0 : !!media;
  const post = async () => {
    setPosting(true);
    try {
      await services.status.createStatus(
        mode === 'text'
          ? { kind: 'text', text: text.trim(), background: bg, audience }
          : { kind: media!.video ? 'video' : 'photo', mediaUri: media!.uri, background: darkPalette.background, audience },
      );
      router.back();
    } catch {
      notify('Couldn’t post status', 'Please try again.');
      setPosting(false);
    }
  };

  return (
    <Screen style={{ backgroundColor: mode === 'text' ? bg : darkPalette.background }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={{ padding: 8 }}>
            <X size={26} color="#FFFFFF" />
          </Pressable>
          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 20, padding: 3 }}>
            {(['text', 'media'] as Mode[]).map((m) => (
              <Pressable
                key={m}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === m }}
                onPress={() => setMode(m)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: mode === m ? '#FFFFFF' : 'transparent' }}
              >
                {m === 'text' ? <Type size={16} color={mode === m ? darkPalette.background : '#FFFFFF'} /> : <ImagePlus size={16} color={mode === m ? darkPalette.background : '#FFFFFF'} />}
                <AppText variant="callout" weight="600" style={{ color: mode === m ? darkPalette.background : '#FFFFFF' }}>
                  {m === 'text' ? 'Text' : 'Photo / video'}
                </AppText>
              </Pressable>
            ))}
          </View>
          <View style={{ width: 42 }} />
        </View>

        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          {mode === 'text' ? (
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a status"
              placeholderTextColor="rgba(255,255,255,0.6)"
              multiline
              maxLength={200}
              autoFocus
              accessibilityLabel="Status text"
              textAlign="center"
              style={{ color: '#FFFFFF', fontSize: 30, lineHeight: 38, fontWeight: '700', width: '100%' }}
            />
          ) : media ? (
            <View style={{ width: '100%', flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
              {media.video ? <Play size={56} color="#FFFFFF" /> : <Image source={{ uri: media.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}
              <Pressable accessibilityRole="button" onPress={pick} style={{ position: 'absolute', bottom: 14, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 16, height: 38, borderRadius: 19, justifyContent: 'center' }}>
                <AppText variant="callout" style={{ color: '#FFFFFF' }}>
                  Choose another
                </AppText>
              </Pressable>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={pick} style={{ alignItems: 'center', gap: 12 }}>
              <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
                <ImagePlus size={36} color="#FFFFFF" />
              </View>
              <AppText style={{ color: '#FFFFFF' }} weight="600">
                Choose a photo or video
              </AppText>
            </Pressable>
          )}
        </View>

        {mode === 'text' ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, paddingBottom: 12 }}>
            {statusBackgrounds.map((c) => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={`Background ${c}`}
                accessibilityState={{ selected: c === bg }}
                onPress={() => setBg(c)}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: 3, borderColor: c === bg ? '#FFFFFF' : 'rgba(255,255,255,0.35)' }}
              />
            ))}
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Audience: ${describeAudience(audience)}`}
            onPress={() => setAudienceOpen(true)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 50, borderRadius: 25, paddingHorizontal: 16, backgroundColor: 'rgba(0,0,0,0.3)' }}
          >
            <Users size={18} color="#FFFFFF" />
            <AppText style={{ color: '#FFFFFF' }} numberOfLines={1}>
              {describeAudience(audience)}
            </AppText>
          </Pressable>
          <Button title="Post" onPress={post} loading={posting} disabled={!canPost} style={{ paddingHorizontal: 28 }} />
        </View>
        <AppText variant="micro" align="center" style={{ color: 'rgba(255,255,255,0.7)', paddingBottom: 8 }}>
          Disappears after 24 hours
        </AppText>
      </KeyboardAvoidingView>
      <AudienceSheet visible={audienceOpen} value={audience} onChange={setAudience} onClose={() => setAudienceOpen(false)} />
    </Screen>
  );
}
