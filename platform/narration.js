// Only authored lesson text belongs here. Callers supply the original copy before personalisation.
const route = new URL('../api/narration', import.meta.url);
const clipCache = new Map();
const cacheLimit = 4 * 1024 * 1024;
const maxClipChars = 480;
let cacheSize = 0;
let current = null;
let context;
let retryCloudAt = 0;

function cacheClip(key, bytes) {
  if (bytes.byteLength > cacheLimit || clipCache.has(key)) return;
  clipCache.set(key, bytes);
  cacheSize += bytes.byteLength;
  while (cacheSize > cacheLimit || clipCache.size > 32) {
    const oldest = clipCache.keys().next().value;
    cacheSize -= clipCache.get(oldest).byteLength;
    clipCache.delete(oldest);
  }
}

function chunks(parts) {
  const result = [];
  for (const part of Array.isArray(parts) ? parts : [parts]) {
    const value = typeof part === 'string' || typeof part === 'number' ? part : part?.text;
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const text = String(value).trim()
      .replace(/\{\{name\}\}|태희/g, '루미').replace(/세희/g, '모모')
      .replace(/\{\{place\}\}/g, '마법마을').replace(/\s+/g, ' ');
    if (!text) continue;
    const lang = /^(en|en[-_])/i.test(part?.lang || '') ? 'en-US' : 'ko-KR';
    for (const word of text.split(' ')) {
      let tail = result[result.length - 1];
      if (!tail || tail.lang !== lang || tail.text.length + word.length + 1 > maxClipChars) {
        for (let start = 0; start < word.length; start += maxClipChars) {
          result.push({ text: word.slice(start, start + maxClipChars), lang });
        }
      } else {
        tail.text += ' ' + word;
      }
    }
    // A period gives adjacent cues a natural pause without changing the words.
    const tail = result[result.length - 1];
    if (!/[.!?…。！？]$/.test(tail.text) && tail.text.length < maxClipChars) tail.text += '.';
  }
  return result;
}

function cancelled() {
  return new DOMException('Playback stopped', 'AbortError');
}

function playUntilFinished(signal, start) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(cancelled());
    let release;
    let done = false;
    function finish(error) {
      if (done) return;
      done = true;
      signal.removeEventListener('abort', onAbort);
      release?.();
      error ? reject(error) : resolve();
    }
    function onAbort() { finish(cancelled()); }
    signal.addEventListener('abort', onAbort, { once: true });
    try { release = start(() => finish(), error => finish(error)); }
    catch (error) { finish(error); }
  });
}

function primePlayer() {
  // iOS requires audio to be unlocked by the original button event, before fetching.
  try {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AudioContext) {
      if (!context || context.state === 'closed') context = new AudioContext();
      void context.resume().catch(() => {});
      return { context };
    }
  } catch { /* HTML audio remains available on some older devices. */ }
  if (!globalThis.Audio) return {};
  const audio = new Audio();
  // A silent one-sample WAV unlocks this element for the subsequent MP3.
  audio.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACA';
  void audio.play().catch(() => {});
  return { audio };
}

async function audioBytes(part, signal) {
  const key = part.lang + '\n' + part.text;
  if (clipCache.has(key)) {
    const bytes = clipCache.get(key);
    clipCache.delete(key);
    clipCache.set(key, bytes);
    return bytes;
  }
  if (Date.now() < retryCloudAt) throw new Error('Narration offline');
  const request = new AbortController();
  const abort = () => request.abort();
  if (signal.aborted) throw cancelled();
  signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 18000);
  try {
    const response = await fetch(route, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(part),
      signal: request.signal
    });
    if (!response.ok || !/^audio\/mpeg\b/i.test(response.headers.get('Content-Type') || '')) {
      if ([401, 403, 404, 405, 503].includes(response.status)) retryCloudAt = Date.now() + 60000;
      if (response.status === 429) retryCloudAt = Date.now() + 30000;
      throw new Error('Narration unavailable');
    }
    const bytes = await response.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > cacheLimit) throw new Error('Invalid clip');
    if (signal.aborted) throw cancelled();
    cacheClip(key, bytes);
    return bytes;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

async function playClip(player, bytes, rate, signal, started) {
  if (player.context) {
    const ctx = player.context;
    const buffer = await ctx.decodeAudioData(bytes.slice(0));
    if (ctx.state !== 'running') throw new Error('Audio suspended');
    return playUntilFinished(signal, (end) => {
      const clip = ctx.createBufferSource();
      clip.buffer = buffer;
      clip.playbackRate.value = rate;
      clip.connect(ctx.destination);
      clip.onended = end;
      clip.start();
      started();
      return () => {
        clip.onended = null;
        try { clip.stop(); } catch { /* Naturally ended. */ }
        clip.disconnect();
      };
    });
  }
  if (!player.audio) throw new Error('Audio unavailable');
  return playUntilFinished(signal, (end, fail) => {
    const audio = player.audio;
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    audio.onended = end;
    audio.onerror = () => fail(new Error('Audio playback failed'));
    audio.src = url;
    audio.playbackRate = rate;
    void audio.play().then(() => { if (!signal.aborted) started(); }, fail);
    return () => {
      audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  });
}

function playDevice(part, slow, signal) {
  const synth = globalThis.speechSynthesis;
  if (!synth || !globalThis.SpeechSynthesisUtterance) throw new Error('Device voice unavailable');
  return playUntilFinished(signal, (end, fail) => {
    const utterance = new SpeechSynthesisUtterance(part.text);
    utterance.lang = part.lang;
    utterance.rate = slow ? 0.72 : 0.9;
    utterance.onend = end;
    utterance.onerror = () => fail(new Error('Device voice unavailable'));
    synth.speak(utterance);
    return () => {
      utterance.onend = utterance.onerror = null;
      if (signal.aborted) synth.cancel();
    };
  });
}

export function stopNarration() {
  if (!current) return;
  const previous = current;
  current = null;
  previous.abort();
}

export async function speakNarration(parts, { onStatus = () => {}, slow = false } = {}) {
  stopNarration();
  const clips = chunks(parts);
  if (!clips.length) return;
  const run = new AbortController();
  current = run;
  const signal = run.signal;
  const onGitHubPages = location.hostname.endsWith('.github.io');
  const player = onGitHubPages ? null : primePlayer();
  const status = text => { if (current === run) onStatus(text); };
  try {
    status('목소리를 준비하고 있어요.');
    let localOnly = onGitHubPages;
    let upcoming = null;
    for (const [index, part] of clips.entries()) {
      if (signal.aborted) return;
      if (!localOnly) {
        try {
          const bytes = await (upcoming || audioBytes(part, signal));
          if (!bytes) throw new Error('Narration unavailable');
          upcoming = null;
          await playClip(player, bytes, slow ? 0.82 : 1, signal, () => {
            status('OpenAI의 AI 음성으로 읽고 있어요.');
            // Fetch just the next cue while the current one is audible.
            if (!signal.aborted && clips[index + 1]) {
              upcoming = audioBytes(clips[index + 1], signal).catch(() => null);
            }
          });
          continue;
        } catch {
          if (signal.aborted) return;
          localOnly = true;
        }
      }
      status('지금은 기기 음성으로 읽고 있어요.');
      await playDevice(part, slow, signal);
    }
    status('');
  } catch {
    if (!signal.aborted) status('소리를 재생할 수 없어요. 읽어주기를 다시 눌러 주세요.');
  } finally {
    if (current === run) current = null;
  }
}
