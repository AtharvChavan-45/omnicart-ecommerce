const STORAGE_KEY = 'omnicart_search_history';

export const getSearchHistory = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const addSearchHistory = (term) => {
  if (!term || typeof term !== 'string') return;
  const clean = term.trim();
  if (!clean) return;

  try {
    let history = getSearchHistory();
    // Remove if already exists to push to front
    history = history.filter((item) => item.toLowerCase() !== clean.toLowerCase());
    history.unshift(clean);
    // Keep max 8 recent items
    if (history.length > 8) {
      history = history.slice(0, 8);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (err) {
    console.error('Failed to save search history:', err);
  }
};

export const removeSearchHistoryItem = (term) => {
  try {
    let history = getSearchHistory();
    history = history.filter((item) => item.toLowerCase() !== term.toLowerCase());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return history;
  } catch {
    return [];
  }
};

export const clearSearchHistory = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  } catch {
    return [];
  }
};

export const POPULAR_SEARCHES = [
  'ProBook Laptop',
  'Apex Smartphone',
  'Wireless Headphones',
  'Running Shoes',
  'Smart Desk Lamp',
  'Mechanical Keyboard',
  'Bluetooth Speaker'
];
