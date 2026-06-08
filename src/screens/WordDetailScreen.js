import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { fetchWordDefinition } from '../services/api';
import { useSearchHistory } from '../context/SearchHistoryContext';

const POS_CONFIG = {
  noun:         { bg: '#EDE9FE', color: '#5B21B6', label: 'noun' },
  verb:         { bg: '#DCFCE7', color: '#15803D', label: 'verb' },
  adjective:    { bg: '#FEF9C3', color: '#92400E', label: 'adjective' },
  adverb:       { bg: '#FFEDD5', color: '#9A3412', label: 'adverb' },
  pronoun:      { bg: '#E0F2FE', color: '#0369A1', label: 'pronoun' },
  preposition:  { bg: '#FCE7F3', color: '#9D174D', label: 'preposition' },
  conjunction:  { bg: '#F0FDF4', color: '#166534', label: 'conjunction' },
  interjection: { bg: '#FEE2E2', color: '#991B1B', label: 'interjection' },
};
const DEFAULT_POS = { bg: '#F1F5F9', color: '#475569' };

const WaveformBars = ({ active }) => {
  const heights = [4, 9, 14, 7, 16, 11, 6, 14, 9, 5, 12, 16, 8];
  return (
    <View style={waveStyles.row}>
      {heights.map((h, i) => (
        <View
          key={i}
          style={[
            waveStyles.bar,
            { height: h },
            active ? waveStyles.barActive : waveStyles.barIdle,
          ]}
        />
      ))}
    </View>
  );
};

const waveStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bar: { width: 3, borderRadius: 2 },
  barIdle: { backgroundColor: 'rgba(255,255,255,0.35)' },
  barActive: { backgroundColor: '#93C5FD' },
});

const formatAudioTime = (seconds = 0) => {
  const safeSeconds = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const getAudioAccent = (audioUrl = '', fallbackIndex = 0) => {
  const normalized = decodeURIComponent(audioUrl).toLowerCase();
  const accentMap = [
    { token: 'uk', label: 'UK' },
    { token: 'gb', label: 'UK' },
    { token: 'us', label: 'US' },
    { token: 'au', label: 'AU' },
    { token: 'ca', label: 'CA' },
  ];
  const accent = accentMap.find(({ token }) => (
    normalized.includes(`-${token}.`) || normalized.includes(`-${token}-`) || normalized.includes(`/${token}/`)
  ));

  return accent?.label || `Audio ${fallbackIndex + 1}`;
};

const getAudioOptions = (entry) => {
  const options = [];
  const seenLabels = new Set();

  (entry?.phonetics || []).forEach((phonetic, index) => {
    if (!phonetic.audio) return;

    const label = getAudioAccent(phonetic.audio, index);
    if (seenLabels.has(label)) return;

    seenLabels.add(label);
    options.push({
      url: phonetic.audio,
      label,
      phonetic: phonetic.text || '',
    });
  });

  return options;
};

export default function WordDetailScreen({ route, navigation }) {
  const { height } = useWindowDimensions();
  const { wordData: initialData, word: initialWord } = route.params;

  const [wordData, setWordData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [currentAudioUrl, setCurrentAudioUrl] = useState(null);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);
  const audioPlayer = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(audioPlayer);
  const { addToHistory } = useSearchHistory();

  useEffect(() => {
    if (!audioStatus.didJustFinish) return;

    audioPlayer.pause();
    audioPlayer.seekTo(0).catch(() => {});
  }, [audioPlayer, audioStatus.didJustFinish]);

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

  const handlePlayAudio = async (url) => {
    if (!url) return;
    try {
      const isSameAudio = currentAudioUrl === url;

      if (isSameAudio && audioStatus.playing) {
        audioPlayer.pause();
        return;
      }

      setAudioLoading(true);
      await setAudioModeAsync({ playsInSilentMode: true });
      if (!isSameAudio) {
        audioPlayer.replace(url);
      } else if (audioStatus.duration > 0 && audioStatus.currentTime >= audioStatus.duration - 0.2) {
        await audioPlayer.seekTo(0);
      }
      audioPlayer.play();
      setCurrentAudioUrl(url);
    } catch {
      setCurrentAudioUrl(null);
    } finally {
      setAudioLoading(false);
    }
  };

  const handleReplayAudio = async (url) => {
    if (!url) return;
    try {
      setAudioLoading(true);
      await setAudioModeAsync({ playsInSilentMode: true });
      if (currentAudioUrl !== url) audioPlayer.replace(url);
      await audioPlayer.seekTo(0);
      audioPlayer.play();
      setCurrentAudioUrl(url);
    } catch {
      setCurrentAudioUrl(null);
    } finally {
      setAudioLoading(false);
    }
  };

  const handleWordNav = async (targetWord) => {
    try {
      const data = await fetchWordDefinition(targetWord);
      addToHistory(targetWord);
      navigation.push('WordDetail', { wordData: data, word: targetWord });
    } catch {
      // word not found — silently ignore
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
      setError(err.response?.status === 404 ? `"${w}" was not found.` : 'Failed to load. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centered, { height }]}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { height }]}>
        <View style={styles.stateIconWrap}>
          <Ionicons name="search-outline" size={36} color="#1E3A8A" />
        </View>
        <Text style={styles.stateTitle}>Word Not Found</Text>
        <Text style={styles.stateMsg}>{error}</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={retrySearch}>
          <Text style={styles.primaryBtnText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back-outline" size={16} color="#1E3A8A" />
          <Text style={styles.ghostBtnText}>Back to Search</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!entry) {
    return (
      <View style={[styles.centered, { height }]}>
        <View style={styles.stateIconWrap}>
          <Ionicons name="document-outline" size={36} color="#1E3A8A" />
        </View>
        <Text style={styles.stateTitle}>No Data Available</Text>
        <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back-outline" size={16} color="#1E3A8A" />
          <Text style={styles.ghostBtnText}>Back to Search</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const audioOptions = getAudioOptions(entry);
  const audioUrl = audioOptions[0]?.url || null;
  const selectedAudioUrl = currentAudioUrl || audioUrl;
  const selectedAudio = audioOptions.find((option) => option.url === selectedAudioUrl) || audioOptions[0];
  const phonetic = entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '';
  const isCurrentAudio = currentAudioUrl === selectedAudioUrl;
  const isPlaying = isCurrentAudio && audioStatus.playing;
  const audioDuration = isCurrentAudio ? audioStatus.duration || 0 : 0;
  const audioCurrentTime = isCurrentAudio ? audioStatus.currentTime || 0 : 0;
  const audioProgress = audioDuration > 0
    ? Math.min(100, Math.max(0, (audioCurrentTime / audioDuration) * 100))
    : 0;
  const selectedAudioIndex = Math.max(
    0,
    audioOptions.findIndex((option) => option.url === selectedAudioUrl)
  );
  const hasMultipleAudio = audioOptions.length > 1;

  const handleStopAudio = async () => {
    if (!selectedAudioUrl) return;
    try {
      audioPlayer.pause();
      await audioPlayer.seekTo(0);
      setCurrentAudioUrl(selectedAudioUrl);
    } catch {
      setCurrentAudioUrl(selectedAudioUrl);
    }
  };

  const handleSkipAudio = async (direction) => {
    if (!hasMultipleAudio) return;

    const nextIndex = (selectedAudioIndex + direction + audioOptions.length) % audioOptions.length;
    await handleReplayAudio(audioOptions[nextIndex].url);
  };

  return (
    <View style={[styles.safe, { height }]}>
      {/* Navbar + breadcrumb */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.breadcrumb}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.breadcrumbParent}>Home</Text>
          </TouchableOpacity>
          <Ionicons name="chevron-forward" size={14} color="#CBD5E1" />
          <Text style={styles.breadcrumbCurrent} numberOfLines={1}>
            {entry.word}
          </Text>
        </View>

        <TouchableOpacity style={styles.navBtn} onPress={() => navigation.openDrawer()}>
          <Ionicons name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >

        {/* Word header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.wordTitle} numberOfLines={2} adjustsFontSizeToFit>
              {entry.word}
            </Text>
            {selectedAudioUrl ? (
              <TouchableOpacity
                style={[styles.audioBtn, isPlaying && styles.audioBtnActive]}
                onPress={() => handlePlayAudio(selectedAudioUrl)}
                disabled={audioLoading}
              >
                {audioLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons
                    name={isPlaying ? 'pause' : 'play'}
                    size={20}
                    color="#fff"
                  />
                )}
              </TouchableOpacity>
            ) : null}
          </View>

          {phonetic ? <Text style={styles.phonetic}>{phonetic}</Text> : null}

          {selectedAudioUrl ? (
            <View style={styles.audioPanel}>
              <View style={styles.audioPanelTop}>
                <WaveformBars active={isPlaying} />
                <Text style={styles.audioStatus}>
                  {isPlaying
                    ? `Playing ${selectedAudio?.label || 'pronunciation'}`
                    : `${selectedAudio?.label || 'Pronunciation'} ready`}
                </Text>
              </View>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${audioProgress}%` }]} />
              </View>

              <View style={styles.audioControls}>
                <Text style={styles.timeText}>{formatAudioTime(audioCurrentTime)}</Text>
                <View style={styles.controlGroup}>
                  <TouchableOpacity
                    style={[styles.controlBtn, !hasMultipleAudio && styles.controlBtnDisabled]}
                    onPress={() => handleSkipAudio(-1)}
                    disabled={audioLoading || !hasMultipleAudio}
                  >
                    <Ionicons name="play-skip-back" size={15} color="#E0F2FE" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.controlBtn}
                    onPress={() => handleReplayAudio(selectedAudioUrl)}
                    disabled={audioLoading}
                  >
                    <Ionicons name="refresh" size={16} color="#E0F2FE" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.mainControlBtn, isPlaying && styles.mainControlBtnActive]}
                    onPress={() => handlePlayAudio(selectedAudioUrl)}
                    disabled={audioLoading}
                  >
                    {audioLoading ? (
                      <ActivityIndicator size="small" color="#172554" />
                    ) : (
                      <Ionicons name={isPlaying ? 'pause' : 'play'} size={18} color="#172554" />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.controlBtn}
                    onPress={handleStopAudio}
                    disabled={audioLoading}
                  >
                    <Ionicons name="stop" size={15} color="#E0F2FE" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.controlBtn, !hasMultipleAudio && styles.controlBtnDisabled]}
                    onPress={() => handleSkipAudio(1)}
                    disabled={audioLoading || !hasMultipleAudio}
                  >
                    <Ionicons name="play-skip-forward" size={15} color="#E0F2FE" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.timeText}>{formatAudioTime(audioDuration)}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Extra pronunciations */}
        {audioOptions.length > 1 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Audio accents</Text>
            {audioOptions.map((option) => {
              const isSelected = selectedAudioUrl === option.url;
              const isOptionPlaying = isSelected && audioStatus.playing;

              return (
              <TouchableOpacity
                key={option.label}
                style={[styles.altAudioRow, isSelected && styles.altAudioRowActive]}
                onPress={() => handlePlayAudio(option.url)}
              >
                <Ionicons
                  name={isOptionPlaying ? 'pause-circle' : 'play-circle'}
                  size={22}
                  color={isSelected ? '#2563EB' : '#94A3B8'}
                />
                <View style={styles.altAudioCopy}>
                  <Text style={styles.altAudioText}>{option.label}</Text>
                  {option.phonetic ? (
                    <Text style={styles.altAudioPhonetic}>{option.phonetic}</Text>
                  ) : null}
                </View>
                {isSelected ? (
                  <Text style={styles.altAudioStatus}>
                    {isOptionPlaying ? 'Playing' : 'Ready'}
                  </Text>
                ) : null}
              </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Meanings */}
        {entry.meanings?.map((meaning, mi) => {
          const pos = POS_CONFIG[meaning.partOfSpeech] || DEFAULT_POS;
          return (
            <View key={mi} style={styles.meaningCard}>
              {/* POS tag */}
              <View style={styles.posRow}>
                <View style={[styles.posTag, { backgroundColor: pos.bg }]}>
                  <Text style={[styles.posText, { color: pos.color }]}>
                    {meaning.partOfSpeech}
                  </Text>
                </View>
                <View style={styles.posDivider} />
              </View>

              {/* Definitions */}
              {meaning.definitions?.map((def, di) => (
                <View key={di} style={styles.defItem}>
                  <Text style={[styles.defNum, { color: pos.color }]}>{di + 1}.</Text>
                  <View style={styles.defContent}>
                    <Text style={styles.defText}>{def.definition}</Text>
                    {def.example ? (
                      <View style={styles.exampleWrap}>
                        <Ionicons name="chatbox-ellipses-outline" size={12} color="#94A3B8" style={{ marginTop: 2 }} />
                        <Text style={styles.exampleText}>{def.example}</Text>
                      </View>
                    ) : null}
                    {def.synonyms?.length > 0 && (
                      <View style={styles.synRow}>
                        {def.synonyms.slice(0, 5).map((s, si) => (
                          <TouchableOpacity
                            key={si}
                            style={styles.synChip}
                            onPress={() => handleWordNav(s)}
                          >
                            <Text style={styles.synChipText}>{s}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          );
        })}

        {/* Bottom CTA */}
        <TouchableOpacity style={styles.newSearchBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="search-outline" size={16} color="#1E3A8A" />
          <Text style={styles.newSearchText}>Search another word</Text>
        </TouchableOpacity>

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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F6F8FD',
  },
  loadingText: { marginTop: 14, color: '#64748B', fontSize: 15 },
  stateIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  stateTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  stateMsg: { color: '#64748B', textAlign: 'center', marginBottom: 28, fontSize: 14, lineHeight: 21 },
  primaryBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 13,
    paddingHorizontal: 36,
    borderRadius: 14,
    marginBottom: 12,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  ghostBtnText: { color: '#1E3A8A', fontWeight: '600', fontSize: 14 },

  /* Navbar */
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F6F8FD',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2FF',
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  breadcrumb: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
  },
  breadcrumbParent: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  breadcrumbCurrent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    textTransform: 'capitalize',
    flex: 1,
  },

  scroll: { padding: 16, paddingBottom: 48 },

  /* Word header */
  header: {
    backgroundColor: '#1E3A8A',
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 6,
  },
  wordTitle: {
    fontSize: 38,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
    letterSpacing: -0.8,
    lineHeight: 44,
  },
  audioBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  audioBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  phonetic: {
    fontSize: 17,
    color: '#93C5FD',
    fontStyle: 'italic',
    marginBottom: 12,
  },
  audioPanel: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  audioPanelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  audioStatus: {
    fontSize: 12,
    color: '#DBEAFE',
    fontWeight: '700',
    flex: 1,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FACC15',
  },
  audioControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  controlBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  controlBtnDisabled: {
    opacity: 0.35,
  },
  mainControlBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainControlBtnActive: {
    backgroundColor: '#FACC15',
  },
  timeText: {
    minWidth: 38,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '700',
  },

  /* Extra pronunciations */
  section: { marginBottom: 16 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  altAudioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  altAudioRowActive: {
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  altAudioCopy: {
    flex: 1,
    gap: 2,
  },
  altAudioText: { color: '#1E3A8A', fontSize: 14, fontWeight: '800' },
  altAudioPhonetic: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
  altAudioStatus: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },

  /* Meaning card */
  meaningCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  posRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  posTag: {
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  posText: {
    fontWeight: '700',
    fontSize: 12,
    textTransform: 'capitalize',
    letterSpacing: 0.3,
  },
  posDivider: {
    flex: 1,
    height: 1,
    backgroundColor: '#F1F5F9',
  },

  /* Definition */
  defItem: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  defNum: {
    fontSize: 13,
    fontWeight: '800',
    width: 20,
    marginTop: 2,
  },
  defContent: { flex: 1, gap: 6 },
  defText: { fontSize: 15, color: '#0F172A', lineHeight: 23 },
  exampleWrap: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    alignItems: 'flex-start',
  },
  exampleText: {
    flex: 1,
    fontSize: 13,
    color: '#64748B',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  synRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  synChip: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  synChipText: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '600',
  },

  /* Bottom CTA */
  newSearchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    alignSelf: 'center',
    backgroundColor: '#fff',
    paddingVertical: 13,
    paddingHorizontal: 28,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#DBEAFE',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  newSearchText: { color: '#1E3A8A', fontWeight: '700', fontSize: 14 },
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
