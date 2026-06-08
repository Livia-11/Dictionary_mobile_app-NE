import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Audio } from 'expo-av';
import { fetchWordDefinition } from '../services/api';
import { useSearchHistory } from '../context/SearchHistoryContext';

const PART_COLORS = {
  noun: '#EDE9FE',
  verb: '#DCFCE7',
  adjective: '#FEF9C3',
  adverb: '#FFEDD5',
  pronoun: '#E0F2FE',
  preposition: '#FCE7F3',
  conjunction: '#F3F4F6',
  interjection: '#FEE2E2',
};

export default function WordDetailScreen({ route, navigation }) {
  const { wordData: initialData, word: initialWord } = route.params;

  const [wordData, setWordData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [playingUrl, setPlayingUrl] = useState(null);
  const [error, setError] = useState('');
  const soundRef = useRef(null);
  const { addToHistory } = useSearchHistory();

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  // Reload when navigated with a new word from history
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      const params = navigation.getState()?.routes?.find(r => r.name === 'WordDetail')?.params;
      if (params?.wordData && params.wordData !== wordData) {
        setWordData(params.wordData);
        setError('');
      }
    });
    return unsubscribe;
  }, [navigation, wordData]);

  const entry = Array.isArray(wordData) ? wordData[0] : null;

  const getAudioUrl = () => {
    if (!entry) return null;
    for (const p of entry.phonetics || []) {
      if (p.audio) return p.audio;
    }
    return null;
  };

  const handlePlayAudio = async (url) => {
    if (!url) return;
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      if (playingUrl === url) {
        setPlayingUrl(null);
        return;
      }
      setAudioLoading(true);
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      const { sound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      setPlayingUrl(url);
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setPlayingUrl(null);
          sound.unloadAsync();
        }
      });
    } catch {
      Alert.alert('Audio Error', 'Could not play the pronunciation audio.');
      setPlayingUrl(null);
    } finally {
      setAudioLoading(false);
    }
  };

  const retrySearch = async () => {
    const w = entry?.word || initialWord;
    setLoading(true);
    setError('');
    try {
      const data = await fetchWordDefinition(w);
      addToHistory(w);
      setWordData(data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError(`"${w}" was not found.`);
      } else {
        setError('Failed to load word data. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorEmoji}>🔍</Text>
        <Text style={styles.errorTitle}>Word Not Found</Text>
        <Text style={styles.errorMsg}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={retrySearch}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Back to Search</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorEmoji}>📭</Text>
        <Text style={styles.errorTitle}>No Data Available</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Back to Search</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const audioUrl = getAudioUrl();
  const phonetic = entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.wordRow}>
            <Text style={styles.wordTitle}>{entry.word}</Text>
            {audioUrl ? (
              <TouchableOpacity
                style={[styles.audioBtn, playingUrl === audioUrl && styles.audioBtnActive]}
                onPress={() => handlePlayAudio(audioUrl)}
                disabled={audioLoading}
              >
                {audioLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.audioIcon}>
                    {playingUrl === audioUrl ? '⏹' : '🔊'}
                  </Text>
                )}
              </TouchableOpacity>
            ) : null}
          </View>
          {phonetic ? <Text style={styles.phonetic}>{phonetic}</Text> : null}
        </View>

        {/* All phonetics with audio */}
        {entry.phonetics?.filter(p => p.audio).length > 1 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Pronunciations</Text>
            {entry.phonetics.filter(p => p.audio).map((p, i) => (
              <TouchableOpacity
                key={i}
                style={styles.altAudioRow}
                onPress={() => handlePlayAudio(p.audio)}
              >
                <Text style={styles.altAudioText}>
                  {playingUrl === p.audio ? '⏹ ' : '🔊 '}
                  {p.text || `Pronunciation ${i + 1}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Meanings */}
        {entry.meanings?.map((meaning, mi) => {
          const bg = PART_COLORS[meaning.partOfSpeech] || '#F3F4F6';
          return (
            <View key={mi} style={styles.meaningCard}>
              <View style={[styles.posTag, { backgroundColor: bg }]}>
                <Text style={styles.posText}>{meaning.partOfSpeech}</Text>
              </View>

              {meaning.definitions?.map((def, di) => (
                <View key={di} style={styles.defItem}>
                  <Text style={styles.defNumber}>{di + 1}.</Text>
                  <View style={styles.defContent}>
                    <Text style={styles.defText}>{def.definition}</Text>
                    {def.example ? (
                      <Text style={styles.exampleText}>"{def.example}"</Text>
                    ) : null}
                    {def.synonyms?.length > 0 && (
                      <Text style={styles.synonymText}>
                        Synonyms: {def.synonyms.slice(0, 5).join(', ')}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          );
        })}

        <TouchableOpacity style={styles.newSearchBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.newSearchText}>Search another word</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F0F4FF' },
  scroll: { padding: 20, paddingBottom: 40 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F0F4FF',
  },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 15 },
  errorEmoji: { fontSize: 48, marginBottom: 12 },
  errorTitle: { fontSize: 22, fontWeight: '700', color: '#1E3A8A', marginBottom: 8 },
  errorMsg: { color: '#6B7280', textAlign: 'center', marginBottom: 20 },
  retryBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 10,
    marginBottom: 10,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  backBtn: { paddingVertical: 10 },
  backText: { color: '#1E3A8A', fontWeight: '600' },
  header: {
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
  },
  audioBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  audioBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  audioIcon: { fontSize: 20 },
  phonetic: {
    marginTop: 6,
    color: '#BFDBFE',
    fontSize: 16,
  },
  section: { marginBottom: 16 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  altAudioRow: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 6,
  },
  altAudioText: { color: '#1E3A8A', fontSize: 14 },
  meaningCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  posTag: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  posText: {
    fontWeight: '700',
    fontSize: 13,
    color: '#374151',
    textTransform: 'capitalize',
  },
  defItem: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
  },
  defNumber: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '700',
    minWidth: 18,
    marginTop: 2,
  },
  defContent: { flex: 1 },
  defText: { fontSize: 15, color: '#111827', lineHeight: 22 },
  exampleText: {
    marginTop: 6,
    fontSize: 13,
    color: '#6B7280',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  synonymText: {
    marginTop: 4,
    fontSize: 12,
    color: '#3B82F6',
  },
  newSearchBtn: {
    marginTop: 8,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
  },
  newSearchText: { color: '#1E3A8A', fontWeight: '600' },
});
