import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureDetector, useCompetingGestures, useLongPressGesture, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Reply } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/utils/haptics';

const THRESHOLD = 56; // px of drag that triggers a reply
const MAX_DRAG = 84;

interface Props {
  /** Outgoing bubbles swipe left, incoming swipe right: always toward the middle of the screen. */
  mine: boolean;
  enabled: boolean;
  highlighted: boolean;
  onReply: () => void;
  onLongPress: () => void;
  accessibilityLabel: string;
  /** Group the bubble into one accessible element. Off for voice messages so their controls stay reachable. */
  accessibleGroup?: boolean;
  children: React.ReactNode;
}

/**
 * Swipe-to-reply + long-press for a message. The drag direction points away from the nearest screen edge
 * so it never fights Android's edge back gesture, and vertical movement releases the gesture so the list
 * still scrolls normally.
 */
export function MessageGestures({ mine, enabled, highlighted, onReply, onLongPress, accessibilityLabel, accessibleGroup = true, children }: Props) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const dir = mine ? -1 : 1;
  const x = useSharedValue(0);
  const passed = useSharedValue(false);
  const lift = useSharedValue(0);

  useEffect(() => {
    lift.value = withTiming(highlighted ? 1 : 0, { duration: reduceMotion ? 0 : 160 });
  }, [highlighted, lift, reduceMotion]);

  const pan = usePanGesture({
    enabled,
    activeOffsetX: mine ? [-12, 400] : [-400, 12],
    failOffsetX: mine ? [-400, 16] : [-16, 400],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      const raw = dir * e.translationX;
      const d = raw <= 0 ? 0 : raw <= THRESHOLD ? raw : THRESHOLD + (raw - THRESHOLD) * 0.3;
      x.value = Math.min(d, MAX_DRAG) * dir;
      const past = raw >= THRESHOLD;
      if (past && !passed.value) {
        passed.value = true;
        scheduleOnRN(haptics.tap);
      } else if (!past && passed.value) {
        passed.value = false;
      }
    },
    onFinalize: (e) => {
      'worklet';
      const fire = passed.value && !e.canceled;
      passed.value = false;
      x.value = withTiming(0, { duration: reduceMotion ? 0 : 180, easing: Easing.out(Easing.quad) });
      if (fire) scheduleOnRN(onReply);
    },
  });

  const press = useLongPressGesture({
    enabled,
    minDuration: 320,
    maxDistance: 12,
    onActivate: () => {
      'worklet';
      scheduleOnRN(onLongPress);
    },
  });

  const gesture = useCompetingGestures(pan, press);

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { scale: 1 + 0.03 * lift.value }],
    zIndex: lift.value > 0 ? 1 : 0,
  }));
  const indicatorStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.abs(x.value) / THRESHOLD);
    return { opacity: p, transform: [{ scale: 0.6 + 0.4 * p + (passed.value ? 0.12 : 0) }] };
  });

  return (
    <View
      style={{ width: '100%', alignItems: mine ? 'flex-end' : 'flex-start' }}
      // Web: right-click opens the message actions (copy, delete, ...).
      {...(Platform.OS === 'web' && enabled
        ? ({
            onContextMenu: (e: { preventDefault: () => void }) => {
              e.preventDefault();
              onLongPress();
            },
          } as object)
        : null)}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', ...(mine ? { right: 6 } : { left: 6 }) },
          indicatorStyle,
        ]}
      >
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Reply size={16} color={colors.primary} />
        </View>
      </Animated.View>
      <GestureDetector gesture={gesture}>
        <Animated.View
          accessible={accessibleGroup}
          accessibilityLabel={accessibilityLabel}
          accessibilityActions={[
            { name: 'reply', label: 'Reply' },
            { name: 'longpress', label: 'Message actions' },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'reply') onReply();
            else if (e.nativeEvent.actionName === 'longpress') onLongPress();
          }}
          style={[{ maxWidth: '82%' }, bubbleStyle]}
        >
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
