import React, { createContext, useContext, useState } from 'react';

const SearchHistoryContext = createContext();

export const SearchHistoryProvider = ({ children }) => {
  const [history, setHistory] = useState([]);

  const addToHistory = (word) => {
    const normalized = word.trim().toLowerCase();
    setHistory((prev) => {
      if (prev.includes(normalized)) return prev;
      return [normalized, ...prev];
    });
  };

  const clearHistory = () => setHistory([]);

  return (
    <SearchHistoryContext.Provider value={{ history, addToHistory, clearHistory }}>
      {children}
    </SearchHistoryContext.Provider>
  );
};

export const useSearchHistory = () => useContext(SearchHistoryContext);
