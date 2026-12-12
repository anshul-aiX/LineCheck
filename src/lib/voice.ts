// Spoken coaching, using the voices already installed in the browser. Free, works offline, nothing is sent anywhere.

export type VoiceChoice = 'off' | 'a' | 'b';

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// Names of good voices on different devices, best first. A is a woman's voice, B a man's.
const PREFER = {
  a: [/Natural.*(Aria|Jenny|Sonia|Libby)|(Aria|Jenny|Sonia|Libby).*Natural/i, /Google UK English Female/i, /Google US English/i, /Samantha|Serena|Karen|Moira/i, /Zira|Hazel|Susan/i, /female/i],
  b: [/Natural.*(Guy|Ryan|Davis|Brian)|(Guy|Ryan|Davis|Brian).*Natural/i, /Google UK English Male/i, /Daniel|Alex|Oliver|Fred/i, /David|Mark|George/i, /male/i],
};

let cached: SpeechSynthesisVoice[] = [];
const english = () => {
  if (!supported()) return [];
  const all = window.speechSynthesis.getVoices();
  if (all.length) cached = all;
  // Australian voices are left out: they sound out of place for most players.
  return cached.filter((v) => /^en(-|_|$)/i.test(v.lang) && !/^en[-_]AU/i.test(v.lang) && !/Australia/i.test(v.name));
};

if (supported()) window.speechSynthesis.addEventListener?.('voiceschanged', () => english());

export function voiceFor(choice: 'a' | 'b'): SpeechSynthesisVoice | undefined {
  const list = english();
  for (const pattern of PREFER[choice]) {
    const found = list.find((v) => pattern.test(v.name) && !(choice === 'b' && /female/i.test(v.name)));
    if (found) return found;
  }
  // Nothing matched: use different voices for A and B when the device has more than one.
  return list[choice === 'a' ? 0 : Math.min(1, list.length - 1)];
}

/** "Nf3" becomes "Knight f3", "Qxe5+" becomes "Queen takes e5, check". */
export function sayMoves(text: string): string {
  const names: Record<string, string> = { K: 'King', Q: 'Queen', R: 'Rook', B: 'Bishop', N: 'Knight' };
  return text
    .replace(/\bO-O-O\b/g, 'castles long')
    .replace(/\bO-O\b/g, 'castles')
    .replace(/\b([KQRBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(=[QRBN])?([+#])?(?![\w])/g, (match, piece, from, take, to, promo, mark) => {
      if (!piece && !take && !promo && !/^[a-h][1-8]$/.test(match.replace(/[+#]$/, ''))) return match;
      const parts = [piece ? names[piece] : '', from, take ? 'takes' : '', to, promo ? `promotes to ${names[promo[1]]}` : '', mark === '#' ? 'checkmate' : mark === '+' ? 'check' : ''];
      return parts.filter(Boolean).join(' ');
    })
    .replace(/\b\d+\s*(\.{3}|…|\.)\s*(?=[A-Za-z])/g, '')
    .replace(/…/g, '')
    .replace(/\?\?/g, ' blunder ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopSpeaking() {
  if (supported()) window.speechSynthesis.cancel();
}

export function speak(text: string, choice: VoiceChoice) {
  if (!supported() || choice === 'off' || !text.trim()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(sayMoves(text));
  const voice = voiceFor(choice);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-US';
  }
  utterance.rate = 1.3;
  utterance.pitch = choice === 'a' ? 1.02 : 0.95;
  window.speechSynthesis.speak(utterance);
}

export const voiceName = (choice: 'a' | 'b') => voiceFor(choice)?.name;
export const voiceSupported = supported;
