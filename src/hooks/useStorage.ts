import { useState, useEffect } from 'react';

export interface HistoryItem {
  id: string;
  label: string;
  content: string;
  savedAt: number;
  size: string;
}

const STORAGE_KEY = 'json-formatter-history';
const THEME_KEY = 'json-formatter-theme';
const MAX_HISTORY = 20;

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const saveToHistory = (content: string, label?: string) => {
    const bytes = new Blob([content]).size;
    const size = bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
    const item: HistoryItem = {
      id: crypto.randomUUID(),
      label: label || `JSON ${new Date().toLocaleTimeString('id-ID')}`,
      content,
      savedAt: Date.now(),
      size,
    };
    setHistory(prev => [item, ...prev].slice(0, MAX_HISTORY));
    return item.id;
  };

  const removeFromHistory = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => setHistory([]);

  const renameItem = (id: string, label: string) => {
    setHistory(prev => prev.map(item => item.id === id ? { ...item, label } : item));
  };

  return { history, saveToHistory, removeFromHistory, clearHistory, renameItem };
}

export function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem(THEME_KEY) as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return { theme, toggleTheme };
}
