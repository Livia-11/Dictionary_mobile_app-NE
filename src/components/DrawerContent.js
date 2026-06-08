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
import { useSearchHistory } from '../context/SearchHistoryContext';
import { fetchWordDefinition } from '../services/api';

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
      navigation.navigate('Main', {
        screen: 'Search',
      });
    }
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>LexiSearch</Text>
          <Text style={styles.drawerSub}>Search History</Text>
        </View>

        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => {
            navigation.closeDrawer();
            navigation.navigate('Main', { screen: 'Search' });
          }}
        >
          <Text style={styles.homeBtnText}>🏠  Home</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyText}>No search history yet.</Text>
            <Text style={styles.emptyHint}>Words you search will appear here.</Text>
          </View>
        ) : (
          <ScrollView>
            {history.map((word, i) => (
              <TouchableOpacity
                key={i}
                style={styles.historyItem}
                onPress={() => handleHistoryPress(word)}
              >
                <Text style={styles.historyIcon}>🔍</Text>
                <Text style={styles.historyWord}>{word}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {history.length > 0 && (
          <TouchableOpacity style={styles.clearBtn} onPress={clearHistory}>
            <Text style={styles.clearText}>Clear History</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  drawerHeader: {
    backgroundColor: '#1E3A8A',
    padding: 24,
    paddingTop: 40,
  },
  drawerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  drawerSub: {
    fontSize: 13,
    color: '#BFDBFE',
    marginTop: 4,
  },
  homeBtn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: '#EFF6FF',
    margin: 12,
    borderRadius: 10,
  },
  homeBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 20,
  },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 15, fontWeight: '600', color: '#374151', marginBottom: 4 },
  emptyHint: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 10,
  },
  historyIcon: { fontSize: 14 },
  historyWord: {
    fontSize: 15,
    color: '#1F2937',
    textTransform: 'capitalize',
  },
  clearBtn: {
    margin: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    alignItems: 'center',
  },
  clearText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 13,
  },
});
