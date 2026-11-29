import React, { createContext, useContext, useReducer, useEffect } from 'react';

export const ReadingListContext = createContext();

const STORAGE_KEY = 'library_reading_list';

function getInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error('Failed to load reading list from localStorage:', error);
    return [];
  }
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const bookToAdd = action.payload;
      if (!bookToAdd || !bookToAdd.id) return state;
      // Prevent duplicates by book id
      if (state.some((b) => b.id === bookToAdd.id)) {
        return state;
      }
      return [...state, bookToAdd];
    }

    case 'REMOVE_BOOK': {
      const targetId = typeof action.payload === 'object' && action.payload !== null
        ? action.payload.id
        : action.payload;
      return state.filter((b) => b.id !== targetId);
    }

    case 'CLEAR_LIST': {
      return [];
    }

    case 'SET_LIST': {
      return Array.isArray(action.payload) ? action.payload : [];
    }

    case 'MERGE_LIST': {
      const newBooks = Array.isArray(action.payload) ? action.payload : [];
      const map = new Map();
      state.forEach((b) => map.set(b.id, b));
      newBooks.forEach((b) => {
        if (b && b.id) map.set(b.id, b);
      });
      return Array.from(map.values());
    }

    default:
      return state;
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(readingListReducer, [], getInitialState);

  // Persist reading list to localStorage on every state change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList));
    } catch (error) {
      console.error('Failed to save reading list to localStorage:', error);
    }
  }, [readingList]);

  // Action helpers
  const addBook = (book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
  };

  const removeBook = (id) => {
    dispatch({ type: 'REMOVE_BOOK', payload: id });
  };

  const clearList = () => {
    dispatch({ type: 'CLEAR_LIST' });
  };

  const mergeList = (books) => {
    dispatch({ type: 'MERGE_LIST', payload: books });
  };

  const isInReadingList = (id) => {
    return readingList.some((b) => b.id === id);
  };

  const value = {
    readingList,
    items: readingList,
    count: readingList.length,
    dispatch,
    addBook,
    removeBook,
    clearList,
    mergeList,
    isInReadingList,
  };

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return context;
}
