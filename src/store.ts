import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { EMPTY, toKey, type Data } from './model';

const KEY = 'chorelendar';

/** All the app's data, saved on this device after every change. */
export function useData() {
  const [data, setData] = useState<Data>(EMPTY);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unsaved'>('loading');

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setData({ ...EMPTY, ...parsed, settings: { ...EMPTY.settings, ...parsed.settings } });
          } catch {
            await AsyncStorage.setItem(`${KEY}.backup`, saved); // unreadable: keep a copy, start fresh
          }
        }
        setStatus('ready');
      } catch {
        setStatus('unsaved');
      }
    })();
  }, []);

  // Never write before loading has finished, or it would erase what's saved.
  useEffect(() => {
    if (status === 'ready') AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => setStatus('unsaved'));
  }, [data, status]);

  return { data, update: setData, status };
}

/** Today's date, which rolls over at midnight and when the app is reopened. */
export function useToday() {
  const [today, setToday] = useState(() => toKey(new Date()));
  useEffect(() => {
    const check = () => setToday(toKey(new Date()));
    const timer = setInterval(check, 30000);
    const sub = AppState.addEventListener('change', check);
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return today;
}
