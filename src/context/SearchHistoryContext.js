import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

const SearchHistoryContext = createContext();
const WEB_HISTORY_KEY = 'lexisearch.searchHistory';
let dbPromise;

const getDatabase = async () => {
  if (Platform.OS === 'web') return null;
  if (!dbPromise) {
    const SQLite = await import('expo-sqlite');
    dbPromise = SQLite.openDatabaseAsync('lexisearch.db');
  }
  return dbPromise;
};

const initHistoryTable = async () => {
  const db = await getDatabase();
  if (!db) return null;

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS search_history (
      word TEXT PRIMARY KEY NOT NULL,
      searched_at INTEGER NOT NULL
    );
  `);
  return db;
};

const loadHistory = async () => {
  if (Platform.OS === 'web') {
    const stored = window.localStorage.getItem(WEB_HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  }

  const db = await initHistoryTable();
  if (!db) return [];

  const rows = await db.getAllAsync(
    'SELECT word FROM search_history ORDER BY searched_at DESC LIMIT 30;'
  );
  return rows.map((row) => row.word);
};

const saveWebHistory = (nextHistory) => {
  if (Platform.OS !== 'web') return;
  window.localStorage.setItem(WEB_HISTORY_KEY, JSON.stringify(nextHistory));
};

export const SearchHistoryProvider = ({ children }) => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    let isMounted = true;

    loadHistory()
      .then((storedHistory) => {
        if (isMounted) setHistory(storedHistory);
      })
      .catch(() => {
        if (isMounted) setHistory([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const addToHistory = async (word) => {
    const normalized = word.trim().toLowerCase();
    if (!normalized) return;

    let nextHistory = [];
    setHistory((prev) => {
      const withoutDuplicate = prev.filter((item) => item !== normalized);
      nextHistory = [normalized, ...withoutDuplicate].slice(0, 30);
      saveWebHistory(nextHistory);
      return nextHistory;
    });

    if (Platform.OS === 'web') return;

    try {
      const db = await initHistoryTable();
      if (!db) return;
      await db.runAsync(
        'INSERT OR REPLACE INTO search_history (word, searched_at) VALUES (?, ?);',
        [normalized, Date.now()]
      );
    } catch {
      // Keep in-memory history available if SQLite is temporarily unavailable.
    }
  };

  const clearHistory = async () => {
    setHistory([]);
    saveWebHistory([]);

    if (Platform.OS === 'web') return;

    try {
      const db = await initHistoryTable();
      if (!db) return;
      await db.runAsync('DELETE FROM search_history;');
    } catch {
      // The visible state is already cleared; persistence will retry on next write.
    }
  };

  return (
    <SearchHistoryContext.Provider value={{ history, addToHistory, clearHistory }}>
      {children}
    </SearchHistoryContext.Provider>
  );
};

export const useSearchHistory = () => useContext(SearchHistoryContext);
