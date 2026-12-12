import { chessSounds } from './chessSounds';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface Settings {
  theme: 'light' | 'dark' | 'forest' | 'slate';
  pieces: 'simple' | 'cburnett';
  board: 'classic' | 'walnut' | 'honey' | 'green' | 'grey' | 'mint' | 'soft';
  tone: 'normal' | 'soft';
  coordinates: boolean;
  sounds: boolean;
  soundStyle: 'natural' | 'classic';
  haptics: boolean;
  engineLines: 1 | 2 | 3;
  strength: 'fast' | 'normal' | 'deep';
  chesscom: string;
  lichess: string;
  /** What opening a game does: train then review, train only, or review only. */
  flow: 'both' | 'train' | 'review';
  /** Spoken coaching: off, or one of two voices. */
  voice: 'off' | 'a' | 'b';
}

const DEFAULTS: Settings = {
  theme: 'slate', pieces: 'cburnett', board: 'grey', tone: 'normal', coordinates: true, sounds: true, soundStyle: 'natural', haptics: true,
  engineLines: 3, strength: 'normal', chesscom: '', lichess: '', flow: 'both', voice: 'a',
};
const KEY = 'linecheck.settings';

function load(): Settings {
  try {
    const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    // The black and white board was removed.
    if ((saved.board as string) === 'mono') saved.board = 'grey';
    // The engraved Classic piece set was removed.
    if ((saved.pieces as string) === 'classic') saved.pieces = 'cburnett';
    return saved;
  } catch {
    return DEFAULTS;
  }
}

interface Value {
  settings: Settings;
  update: (change: Partial<Settings>) => void;
  reset: () => void;
}

const Context = createContext<Value>({ settings: DEFAULTS, update: () => {}, reset: () => {} });
export const useSettings = () => useContext(Context);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(load);

  useEffect(() => {
    chessSounds.enabled = settings.sounds;
    document.documentElement.dataset.theme = settings.theme === 'slate' ? 'forest' : settings.theme;
    document.documentElement.dataset.palette = settings.theme === 'slate' ? 'slate' : '';
    document.documentElement.dataset.board = settings.board;
    document.documentElement.dataset.tone = settings.tone;
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Storage can be blocked; settings then last until the tab closes.
    }
  }, [settings]);

  const update = (change: Partial<Settings>) => setSettings((s) => ({ ...s, ...change }));
  return <Context.Provider value={{ settings, update, reset: () => setSettings(DEFAULTS) }}>{children}</Context.Provider>;
}
