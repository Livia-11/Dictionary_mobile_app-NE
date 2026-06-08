import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Platform,
  Keyboard,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchWordDefinition } from '../services/api';
import { useSearchHistory } from '../context/SearchHistoryContext';
import LexiLogo from '../components/LexiLogo';

export default function SearchScreen({ navigation }) {
  const { height } = useWindowDimensions();
  const [word, setWord] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const { addToHistory, history } = useSearchHistory();
  const inputRef = useRef(null);
  const scrollRef = useRef(null);

  const handleSearch = async (searchWord) => {
    const target = (searchWord || word).trim();
    if (!target) {
      setError('Please enter a word to search.');
      return;
    }
    setError('');
    setLoading(true);
    if (Platform.OS !== 'web') Keyboard.dismiss();
    try {
      const data = await fetchWordDefinition(target);
      addToHistory(target);
      navigation.navigate('WordDetail', { wordData: data, word: target });
    } catch (err) {
      if (err.response?.status === 404) {
        setError(`"${target}" was not found. Check the spelling and try again.`);
      } else if (err.message === 'Network Error') {
        setError('No internet connection. Please check your network.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.safe, { height }]}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navIconBtn} onPress={() => navigation.openDrawer()}>
          <Ionicons name="menu" size={24} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.navBrand}>
          <LexiLogo size={30} compact />
          <Text style={styles.navTitle}>LexiSearch</Text>
        </View>
        <View style={styles.navIconBtn} />
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.inner}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
          {/* Hero */}
          <View style={styles.hero}>
            <LexiLogo size={82} />
            <Text style={styles.heroEyebrow}>Lexi Dictionary</Text>
            <Text style={styles.heroTitle}>Find the right meaning fast</Text>
            <Text style={styles.heroSub}>Definitions, phonetics, examples, synonyms, and audio in one clean lookup.</Text>
          </View>

          {/* Search card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardLabel}>Look up a word</Text>
                <Text style={styles.cardHint}>Type any English word</Text>
              </View>
            </View>

            <View style={[
              styles.inputWrap,
              isFocused && styles.inputWrapFocused,
              !!error && styles.inputWrapError,
            ]}>
              <Ionicons name="search-outline" size={20} color={isFocused ? '#2563EB' : '#94A3B8'} style={styles.inputIcon} />
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="e.g. serendipity, euphoria..."
                placeholderTextColor="#94A3B8"
                value={word}
                onChangeText={(t) => {
                  setWord(t);
                  if (error) setError('');
                }}
                onSubmitEditing={() => handleSearch()}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {word.length > 0 && (
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={() => {
                    setWord('');
                    setError('');
                    inputRef.current?.focus();
                  }}
                >
                  <Ionicons name="close-circle" size={18} color="#CBD5E1" />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.searchBtn, loading && styles.searchBtnLoading]}
              onPress={() => handleSearch()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="search" size={18} color="#fff" />
                  <Text style={styles.searchBtnText}>Search</Text>
                </>
              )}
            </TouchableOpacity>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={() => handleSearch()}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          {/* Recent searches */}
          {history.length > 0 && (
            <View style={styles.recentSection}>
              <View style={styles.recentHeader}>
                <Ionicons name="time-outline" size={14} color="#94A3B8" />
                <Text style={styles.recentLabel}>Recent searches</Text>
              </View>
              <View style={styles.chips}>
                {history.slice(0, 8).map((w, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.chip}
                    onPress={() => handleSearch(w)}
                  >
                    <Text style={styles.chipText}>{w}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
      </ScrollView>
      {Platform.OS === 'web' ? (
        <View style={styles.floatingScrollControls}>
          <TouchableOpacity
            style={styles.floatingScrollBtn}
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          >
            <Ionicons name="chevron-up" size={18} color="#1E3A8A" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.floatingScrollBtn}
            onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
          >
            <Ionicons name="chevron-down" size={18} color="#1E3A8A" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: '#F6F8FD' },
  flex: { flex: 1 },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F6F8FD',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2FF',
  },
  navBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E3A8A',
    letterSpacing: 0.3,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 48,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 8,
  },
  heroEyebrow: {
    marginTop: 16,
    marginBottom: 8,
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  heroSub: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 21,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 22,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.11,
    shadowRadius: 28,
    elevation: 8,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#EEF2FF',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  cardHint: {
    marginTop: 4,
    color: '#64748B',
    fontSize: 14,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 14,
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  inputWrapFocused: {
    borderColor: '#2563EB',
    backgroundColor: '#fff',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  inputWrapError: {
    borderColor: '#EF4444',
    backgroundColor: '#FFF5F5',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 52,
    fontSize: 16,
    color: '#0F172A',
    outlineStyle: 'none',
  },
  clearBtn: {
    padding: 4,
    marginLeft: 6,
  },
  searchBtn: {
    height: 52,
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  searchBtnLoading: {
    backgroundColor: '#6B8FD4',
  },
  searchBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: '#FFF5F5',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  retryText: {
    color: '#1E3A8A',
    fontWeight: '700',
    fontSize: 13,
  },
  recentSection: {
    gap: 10,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recentLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  chipText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  floatingScrollControls: {
    position: 'absolute',
    right: 14,
    bottom: 20,
    gap: 8,
  },
  floatingScrollBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
});
