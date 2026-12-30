import React from 'react';
import { Tabs } from 'expo-router';
import { Camera, Clapperboard, MessageCircle, User, Users } from 'lucide-react-native';
import { BottomNavigation } from '@/components/BottomNavigation';
import { useAppData } from '@/hooks/AppData';

export default function TabsLayout() {
  const { conversations } = useAppData();
  const unreadChats = conversations.filter((c) => c.type === 'direct' && !c.muted).reduce((n, c) => n + c.unread + (c.markedUnread && c.unread === 0 ? 1 : 0), 0);
  const unreadGroups = conversations.filter((c) => c.type === 'group' && !c.muted).reduce((n, c) => n + c.unread + (c.markedUnread && c.unread === 0 ? 1 : 0), 0);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <BottomNavigation
          activeKey={state.routes[state.index].name}
          onPress={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
          items={[
            { key: 'chats', label: 'Chats', badge: unreadChats, icon: ({ color, size }) => <MessageCircle size={size} color={color} /> },
            { key: 'groups', label: 'Groups', badge: unreadGroups, icon: ({ color, size }) => <Users size={size} color={color} /> },
            { key: 'snap', label: 'Snap', icon: ({ color, size }) => <Camera size={size} color={color} /> },
            { key: 'reels', label: 'Reels', icon: ({ color, size }) => <Clapperboard size={size} color={color} /> },
            { key: 'profile', label: 'Profile', icon: ({ color, size }) => <User size={size} color={color} /> },
          ]}
        />
      )}
    >
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="groups" />
      <Tabs.Screen name="snap" />
      <Tabs.Screen name="reels" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
