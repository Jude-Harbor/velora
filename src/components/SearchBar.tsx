import React, { forwardRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onClear?: () => void;
}

export const SearchBar = forwardRef<React.ComponentRef<typeof TextInput>, Props>(function SearchBar(
  { value, onChangeText, placeholder = 'Search', autoFocus, onClear },
  ref,
) {
  const { colors } = useTheme();
  const glass = useGlass();
  return (
    <View style={[glass, { height: 40, borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 }]}>
      <Search size={17} color={colors.textTertiary} />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        style={{ flex: 1, color: colors.text, fontSize: 16, padding: 0 }}
      />
      {value.length > 0 || onClear ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => (value.length > 0 ? onChangeText('') : onClear?.())}>
          <X size={17} color={colors.textTertiary} />
        </Pressable>
      ) : null}
    </View>
  );
});
