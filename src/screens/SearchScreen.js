import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { fetchWordDefinition } from '../services/api';
import { useSearchHistory } from '../context/SearchHistoryContext';

export default function SearchScreen({ navigation }) {
  const [word, setWord] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { addToHistory } = useSearchHistory();

  const handleSearch = async (searchWord) => {
    const target = (searchWord || word).trim();
    if (!target) {
      setError('Please enter a word to search.');
      return;
    }

    setError('');
    setLoading(true);
    Keyboard.dismiss();

    try {
      const data = await fetchWordDefinition(target);
      addToHistory(target);
      navigation.navigate('WordDetail', { wordData: data, word: target });
    } catch (err) {
      if (err.response?.status === 404) {
        setError(`"${target}" was not found. Check the spelling and try again.`);
      } else if (err.message === 'Network Error') {
        setError('No internet connection. Please check your network and retry.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.inner}>
          <Text style={styles.logo}>LexiSearch</Text>
          <Text style={styles.tagline}>Explore the meaning of any English word</Text>

          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, error ? styles.inputError : null]}
              placeholder="Enter a word..."
              placeholderTextColor="#9CA3AF"
              value={word}
              onChangeText={(t) => {
                setWord(t);
                if (error) setError('');
              }}
              onSubmitEditing={() => handleSearch()}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.searchBtn, loading && styles.searchBtnDisabled]}
              onPress={() => handleSearch()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.searchBtnText}>Search</Text>
              )}
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => handleSearch()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => navigation.openDrawer()}
          >
            <Text style={styles.menuBtnText}>History</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    fontSize: 36,
    fontWeight: '800',
    color: '#1E3A8A',
    textAlign: 'center',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 40,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#111827',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  searchBtn: {
    height: 52,
    paddingHorizontal: 20,
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBtnDisabled: {
    backgroundColor: '#93C5FD',
  },
  searchBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  errorBox: {
    marginTop: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
  },
  retryBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  retryText: {
    color: '#1E3A8A',
    fontWeight: '600',
    fontSize: 13,
  },
  menuBtn: {
    marginTop: 24,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  menuBtnText: {
    color: '#1E3A8A',
    fontWeight: '600',
  },
});
