import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useSearchHistory } from '../context/SearchHistoryContext';
import { fetchWordDefinition } from '../services/api';
import LexiLogo from './LexiLogo';

export default function DrawerContent({ navigation, ...props }) {
  const { history, clearHistory } = useSearchHistory();

  const handleHistoryPress = async (word) => {
    navigation.closeDrawer();
    try {
      const data = await fetchWordDefinition(word);
      navigation.navigate('Main', {
        screen: 'WordDetail',
        params: { wordData: data, word },
      });
    } catch {
      navigation.navigate('Main', { screen: 'Search' });
    }
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.container} scrollEnabled={false}>
      <SafeAreaView style={styles.flex}>

        {/* Header */}
        <View style={styles.header}>
          <LexiLogo size={48} compact />
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>LexiSearch</Text>
            <Text style={styles.headerSub}>Dictionary with audio</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.closeDrawer()}>
            <Ionicons name="close" size={20} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>

        {/* Navigation */}
        <View style={styles.navSection}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => {
              navigation.closeDrawer();
              navigation.navigate('Main', { screen: 'Search' });
            }}
          >
            <View style={styles.navItemIcon}>
              <Ionicons name="home-outline" size={18} color="#1E3A8A" />
            </View>
            <Text style={styles.navItemText}>Home</Text>
            <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* History section */}
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <View style={styles.historyHeaderLeft}>
              <Ionicons name="time-outline" size={14} color="#94A3B8" />
              <Text style={styles.historyLabel}>
                {history.length > 0
                  ? `History · ${history.length}`
                  : 'History'}
              </Text>
            </View>
            {history.length > 0 && (
              <TouchableOpacity onPress={clearHistory} style={styles.clearBtn}>
                <Text style={styles.clearText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>

          {history.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="book-outline" size={28} color="#CBD5E1" />
              </View>
              <Text style={styles.emptyTitle}>No history yet</Text>
              <Text style={styles.emptyHint}>Words you look up will appear here</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={styles.historyList}>
              {history.map((word, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.historyItem}
                  onPress={() => handleHistoryPress(word)}
                >
                  <View style={styles.historyItemIcon}>
                    <Ionicons name="search-outline" size={14} color="#94A3B8" />
                  </View>
                  <Text style={styles.historyWord}>{word}</Text>
                  <Ionicons name="chevron-forward" size={14} color="#E2E8F0" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

      </SafeAreaView>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#fff' },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#172554',
    paddingHorizontal: 20,
    paddingTop: 44,
    paddingBottom: 24,
    gap: 12,
  },
  headerText: { flex: 1 },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 12,
    color: '#93C5FD',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Nav section */
  navSection: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#F0F6FF',
    gap: 12,
  },
  navItemIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navItemText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 16,
  },

  /* History */
  historySection: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  historyHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  clearBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  clearText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  historyList: { flex: 1 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 2,
  },
  historyItemIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historyWord: {
    flex: 1,
    fontSize: 14,
    color: '#1E293B',
    textTransform: 'capitalize',
    fontWeight: '500',
  },

  /* Empty state */
  emptyState: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#374151' },
  emptyHint: { fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 18 },
});
