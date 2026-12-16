// Vorlesefunktion über die Sprachausgabe des Geräts (Web Speech API).
// Es wird nichts ins Internet gesendet; iPads nutzen die eingebaute deutsche Stimme.

let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (typeof speechSynthesis === 'undefined') return;
  const voices = speechSynthesis.getVoices();
  voice =
    voices.find((v) => v.lang === 'de-DE' && /anna|petra|helena|katja|google/i.test(v.name)) ??
    voices.find((v) => v.lang?.startsWith('de')) ??
    null;
}
if (typeof speechSynthesis !== 'undefined') {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

export const speechAvailable = () => typeof speechSynthesis !== 'undefined';

/** Emojis und Sonderzeichen werden nicht mit vorgelesen. */
function clean(text: string) {
  return text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}]/gu, ' ')
    .replace(/→/g, ', dann ')
    .replace(/P(\d+)/g, 'P $1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speak(text: string) {
  if (!speechAvailable() || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  u.lang = 'de-DE';
  u.rate = 0.9;
  u.pitch = 1.05;
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (speechAvailable()) speechSynthesis.cancel();
}
