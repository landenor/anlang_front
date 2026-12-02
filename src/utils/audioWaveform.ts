const BAR_COUNT = 48

/** Амплитуда последовательных участков записи, включая все звуковые каналы. */
export async function loadAudioWaveform(src: string, signal: AbortSignal) {
  const response = await fetch(src, { signal })
  if (!response.ok) throw new Error('Не удалось загрузить звуковую волну.')
  const data = await response.arrayBuffer()
  signal.throwIfAborted()

  const context = new AudioContext()
  const close = () => { void context.close().catch(() => undefined) }
  signal.addEventListener('abort', close, { once: true })
  try {
    const audio = await context.decodeAudioData(data)
    signal.throwIfAborted()
    const channels = Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index))
    const amplitudes = Array.from({ length: BAR_COUNT }, (_, index) => {
      const start = Math.floor(index * audio.length / BAR_COUNT)
      const end = Math.min(audio.length, Math.max(start + 1, Math.floor((index + 1) * audio.length / BAR_COUNT)))
      let energy = 0
      for (const channel of channels) {
        for (let sample = start; sample < end; sample++) energy += channel[sample]! ** 2
      }
      return Math.sqrt(energy / Math.max(1, (end - start) * channels.length))
    })
    // Нижний порог нормализации не превращает тихий фоновый шум в громкую речь.
    const maximum = Math.max(0.02, ...amplitudes)
    return { amplitudes: amplitudes.map((value) => Math.sqrt(value / maximum)), duration: audio.duration }
  } finally {
    signal.removeEventListener('abort', close)
    if (context.state !== 'closed') close()
  }
}
