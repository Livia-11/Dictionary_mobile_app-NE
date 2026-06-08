import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function LexiLogo({ size = 72, compact = false }) {
  const markSize = size;
  const bookSize = Math.round(size * 0.47);
  const badgeSize = Math.round(size * 0.36);

  return (
    <View style={[styles.mark, { width: markSize, height: markSize, borderRadius: markSize * 0.31 }]}>
      <View style={[styles.glow, { borderRadius: markSize * 0.3 }]} />
      <Ionicons name="book" size={bookSize} color="#FFFFFF" />
      <View style={[styles.badge, { width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2 }]}>
        <Text style={[styles.badgeText, { fontSize: compact ? 12 : 15 }]}>L</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    backgroundColor: '#172554',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 12,
  },
  glow: {
    position: 'absolute',
    width: '120%',
    height: '120%',
    backgroundColor: '#2563EB',
    top: '-45%',
    right: '-38%',
    opacity: 0.95,
  },
  badge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: '#FACC15',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#172554',
    fontWeight: '900',
    letterSpacing: -0.6,
  },
});
