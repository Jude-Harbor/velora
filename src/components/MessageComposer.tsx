import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ArrowUp, Check, ChevronUp, Lock, Mic, Plus, X } from 'lucide-react-native';
import { useVoiceRecorder, VoiceRecording } from '@/audio/useVoiceRecorder';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import type { Message } from '@/types';
import { haptics } from '@/utils/haptics';
import { AppText } from './AppText';
import { VoiceRecorder } from './VoiceRecorder';
import { nativeOnly } from '@/utils/motion';

export interface ComposerContext {
  /** Message being replied to, with the author's display label. */
  reply?: { message: Message; author: string };
  /** Own message currently being edited. */
  editing?: Message;
}

interface Props extends ComposerContext {
  onSend: (text: string) => void;
  onSaveEdit: (text: string) => void;
  onTyping?: (typing: boolean) => void;
  onAttach: () => void;
  onSendVoice: (recording: VoiceRecording) => void;
  onCancelContext: () => void;
  /** Short status messages ("Hold to record"). */
  onNotice?: (message: string) => void;
  bottomInset?: boolean;
}

const LINE_MIN = 34;
const LINE_MAX = 124;
const CANCEL_DISTANCE = 90; // slide left this far to cancel
const LOCK_DISTANCE = 70; // slide up this far to lock

function previewOf(m: Message) {
  const raw = m.kind === 'image' ? '📷 Photo' : m.kind === 'voice' ? '🎤 Voice message' : m.text;
  return raw.length > 90 ? `${raw.slice(0, 90).trimEnd()}…` : raw;
}

export function MessageComposer({ reply, editing, onTyping, onSend, onSaveEdit, onAttach, onSendVoice, onCancelContext, onNotice, bottomInset = true }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const glass = useGlass('bar');
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [armed, setArmed] = useState(false);
  const [inputH, setInputH] = useState(LINE_MIN);

  // Latest props for callbacks that are captured by gesture worklets.
  const latest = useRef({ onSend, onSaveEdit, onSendVoice, onNotice, editing });
  useEffect(() => {
    latest.current = { onSend, onSaveEdit, onSendVoice, onNotice, editing };
  });
  const notice = useCallback((m: string) => latest.current.onNotice?.(m), []);

  const recorder = useVoiceRecorder({ onHint: notice });
  const { phase, seconds, levels, start, lock, finish, cancel } = recorder;
  const recording = phase !== 'idle';
  const handsFree = phase === 'locked' || phase === 'stopped';
  const holding = phase === 'starting' || phase === 'recording';

  const hasText = text.trim().length > 0;
  const showSend = hasText || !!editing || handsFree;

  useEffect(() => {
    if (editing) setText(editing.text);
  }, [editing]);
  useEffect(() => {
    if (editing || reply) inputRef.current?.focus();
  }, [editing, reply]);

  // ---- shared values driving the tactile bits -------------------------------------------------
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const active = useSharedValue(false);
  const lockedSV = useSharedValue(false);
  const armedSV = useSharedValue(false);
  const swap = useSharedValue(0);
  const holdSV = useSharedValue(0);
  const sendScale = useSharedValue(1);
  const dur = reduceMotion ? 0 : 150;

  useEffect(() => {
    swap.value = withTiming(showSend ? 1 : 0, { duration: dur });
  }, [showSend, swap, dur]);
  useEffect(() => {
    holdSV.value = withTiming(holding ? 1 : 0, { duration: dur });
  }, [holding, holdSV, dur]);

  const cancelProgress = useDerivedValue(() => Math.min(1, Math.max(0, -dx.value / CANCEL_DISTANCE)));

  // ---- JS-side recording actions (called from the gesture worklets) ---------------------------
  const beginHold = useCallback(() => {
    haptics.press();
    start();
  }, [start]);
  const doLock = useCallback(() => {
    haptics.press();
    lock();
  }, [lock]);
  const sendRecording = useCallback(async () => {
    const r = await finish();
    if (r) {
      haptics.tap();
      latest.current.onSendVoice(r);
    }
  }, [finish]);
  const doCancel = useCallback(() => {
    haptics.warning();
    setArmed(false);
    cancel();
  }, [cancel]);
  const onArmedChange = useCallback((a: boolean) => {
    setArmed(a);
    if (a) haptics.tap();
  }, []);
  const tapHint = useCallback(() => notice('Hold to record, slide up to lock'), [notice]);

  const pan = usePanGesture({
    enabled: !hasText && !editing,
    activateAfterLongPress: 160,
    onActivate: () => {
      'worklet';
      active.value = true;
      lockedSV.value = false;
      armedSV.value = false;
      dx.value = 0;
      dy.value = 0;
      scheduleOnRN(beginHold);
    },
    onUpdate: (e) => {
      'worklet';
      dx.value = Math.min(0, e.translationX);
      dy.value = Math.min(0, e.translationY);
      const shouldArm = dx.value < -CANCEL_DISTANCE;
      if (shouldArm !== armedSV.value) {
        armedSV.value = shouldArm;
        scheduleOnRN(onArmedChange, shouldArm);
      }
      if (!lockedSV.value && !armedSV.value && dy.value < -LOCK_DISTANCE) {
        lockedSV.value = true;
        scheduleOnRN(doLock);
      }
    },
    onFinalize: () => {
      'worklet';
      if (!active.value) return;
      active.value = false;
      const wasLocked = lockedSV.value;
      const wasArmed = armedSV.value;
      dx.value = withTiming(0, { duration: dur });
      dy.value = withTiming(0, { duration: dur });
      armedSV.value = false;
      if (wasLocked) return; // hands-free: stays recording until send or discard
      if (wasArmed) scheduleOnRN(doCancel);
      else scheduleOnRN(sendRecording);
    },
  });
  const tap = useTapGesture({
    enabled: !hasText && !editing,
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(tapHint);
    },
  });
  const micGesture = useExclusiveGestures(pan, tap);

  const micStyle = useAnimatedStyle(() => ({
    opacity: 1 - swap.value,
    transform: [{ translateX: Math.max(dx.value, -120) * 0.4 }, { translateY: Math.max(dy.value, -90) * 0.5 }, { scale: 1 + 0.45 * holdSV.value }],
  }));
  const sendStyle = useAnimatedStyle(() => ({ opacity: swap.value, transform: [{ scale: (0.7 + 0.3 * swap.value) * sendScale.value }] }));
  const lockHintStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, -dy.value / LOCK_DISTANCE));
    return { opacity: holdSV.value * (1 - p * 0.3), transform: [{ translateY: -p * 26 }] };
  });

  // ---- text actions ----------------------------------------------------------------------------
  const submitText = () => {
    const value = text.trim();
    if (!value) return;
    haptics.tap();
    if (editing) onSaveEdit(value);
    else onSend(value);
    setText('');
  };
  // Web keyboards: Enter sends, Shift+Enter makes a new line.
  const onKeyPress = (e: unknown) => {
    if (Platform.OS !== 'web') return;
    const event = e as { nativeEvent: { key: string; shiftKey?: boolean; isComposing?: boolean }; preventDefault: () => void };
    const { key, shiftKey, isComposing } = event.nativeEvent;
    if (key !== 'Enter' || shiftKey || isComposing) return;
    event.preventDefault();
    submitText();
  };
  const onActionPress = () => (handsFree ? sendRecording() : submitText());
  const cancelContext = () => {
    if (editing) setText('');
    onCancelContext();
  };

  const context = editing ? { label: 'Editing message', body: previewOf(editing) } : reply ? { label: `Replying to ${reply.author}`, body: previewOf(reply.message) } : null;
  const actionLabel = handsFree ? 'Send voice message' : editing ? 'Save edit' : 'Send';

  return (
    <View style={{ paddingBottom: bottomInset ? Math.max(insets.bottom, 8) : 8 }}>
      {context ? (
        <Animated.View entering={nativeOnly(FadeIn.duration(140))} exiting={nativeOnly(FadeOut.duration(120))} style={[glass, { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, gap: 10 }]}>
          <View style={{ width: 2, alignSelf: 'stretch', borderRadius: 1, backgroundColor: colors.textTertiary }} />
          <View style={{ flex: 1 }}>
            <AppText variant="caption" weight="600" numberOfLines={1}>
              {context.label}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {context.body}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={editing ? 'Cancel editing' : 'Cancel reply'} hitSlop={12} onPress={cancelContext} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
            <X size={19} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8 }}>
        {!recording && !editing ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Attach" onPress={onAttach} style={[glass, { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }]}>
            <Plus size={22} color={colors.textSecondary} />
          </Pressable>
        ) : null}

        <Animated.View
          layout={reduceMotion ? undefined : nativeOnly(LinearTransition.duration(120))}
          style={[glass, { flex: 1, minHeight: 38, maxHeight: 132, borderRadius: 19, flexDirection: 'row', alignItems: 'flex-end', paddingLeft: recording ? 4 : 15, paddingRight: 3, paddingVertical: 2 }]}
        >
          {recording ? (
            <VoiceRecorder phase={phase} seconds={seconds} levels={levels} armed={armed} cancelProgress={cancelProgress} onCancel={doCancel} />
          ) : (
            <TextInput
              ref={inputRef}
              value={text}
              onChangeText={(value) => {
                setText(value);
                if (!editing) onTyping?.(value.length > 0);
              }}
              onKeyPress={onKeyPress}
              placeholder={editing ? 'Edit message' : 'Message'}
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={4000}
              onContentSizeChange={(e) => setInputH(Math.min(LINE_MAX, Math.max(LINE_MIN, Math.ceil(e.nativeEvent.contentSize.height) + 12)))}
              accessibilityLabel="Message"
              style={[{ flex: 1, color: colors.text, fontSize: 16, lineHeight: 21, paddingTop: 6, paddingBottom: 6, height: text.length ? inputH : LINE_MIN }, Platform.select({ web: { outlineStyle: 'none' } as object })]}
            />
          )}

          <View style={{ width: 32, height: 32, marginBottom: 1 }}>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 46, left: -2, width: 36, height: 64, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', gap: 2 }, lockHintStyle]}>
              <Lock size={15} color={colors.textSecondary} />
              <ChevronUp size={15} color={colors.textTertiary} />
            </Animated.View>

            <Animated.View pointerEvents={showSend ? 'auto' : 'none'} style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, sendStyle]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={actionLabel}
                disabled={!showSend || (!handsFree && !hasText)}
                onPress={onActionPress}
                onPressIn={() => (sendScale.value = withTiming(0.88, { duration: reduceMotion ? 0 : 80 }))}
                onPressOut={() => (sendScale.value = withTiming(1, { duration: reduceMotion ? 0 : 120 }))}
                hitSlop={4}
                style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: handsFree || hasText ? colors.primary : colors.surfaceAlt }}
              >
                {editing ? <Check size={19} color={hasText ? colors.onPrimary : colors.textTertiary} /> : <ArrowUp size={19} color={colors.onPrimary} strokeWidth={2.6} />}
              </Pressable>
            </Animated.View>

            <GestureDetector gesture={micGesture}>
              <Animated.View
                pointerEvents={showSend ? 'none' : 'auto'}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Record voice message"
                accessibilityHint="Press and hold to record. Double tap to start a hands-free recording."
                accessibilityActions={[{ name: 'activate' }]}
                onAccessibilityAction={() => {
                  if (phase === 'idle') {
                    start();
                    lock();
                  }
                }}
                style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: holding ? colors.primary : 'transparent' }, micStyle]}
              >
                <Mic size={21} color={holding ? colors.onPrimary : colors.textSecondary} />
              </Animated.View>
            </GestureDetector>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
