export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakKorean(text: string, rate = 0.9): void {
  if (!isSpeechSupported() || !text.trim()) return;

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text.trim());
  utterance.lang = 'ko-KR';
  utterance.rate = rate;

  const voices = synth.getVoices();
  const koreanVoice =
    voices.find((v) => v.lang.toLowerCase() === 'ko-kr') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('ko'));

  if (koreanVoice) {
    utterance.voice = koreanVoice;
  }

  synth.speak(utterance);
}
