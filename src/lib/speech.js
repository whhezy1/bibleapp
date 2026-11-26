let queue = []

function available() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

function flush() {
  if (!available()) return
  window.speechSynthesis.cancel()
  queue = []
}

function speakNext(onEnd) {
  if (!available() || queue.length === 0) {
    onEnd?.()
    return
  }
  const text = queue.shift()
  const utterance = new window.SpeechSynthesisUtterance(text)
  utterance.rate = 0.92
  utterance.pitch = 1
  utterance.lang = 'en-US'
  utterance.onend = () => speakNext(onEnd)
  utterance.onerror = () => speakNext(onEnd)
  window.speechSynthesis.speak(utterance)
}

export function narrate(text, onEnd) {
  if (!available()) {
    onEnd?.()
    return false
  }
  flush()
  const chunks = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .match(/[\s\S]{1,220}(?:\s|$)/g) || []
  queue = chunks.length ? chunks : [String(text || '')]
  speakNext(onEnd)
  return true
}

export function stopNarration() {
  flush()
}

export function narrationSupported() {
  return available()
}
