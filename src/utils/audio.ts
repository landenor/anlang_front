export function microphoneError(cause: unknown): string {
  const name = cause instanceof DOMException ? cause.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Разрешите доступ к микрофону в настройках браузера и попробуйте ещё раз.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Микрофон не найден. Подключите его или выберите другой в настройках звука и микрофона.'
    default:
      return 'Не удалось включить микрофон. Проверьте, не занят ли он другим приложением.'
  }
}

export function recordingOptions(): MediaRecorderOptions | undefined {
  const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
    .find((type) => MediaRecorder.isTypeSupported(type))
  return mimeType ? { mimeType } : undefined
}

// selectAudioOutput пока есть не во всех браузерах и версиях типов DOM.
export type AudioOutputDevices = MediaDevices & {
  selectAudioOutput?: (options?: { deviceId?: string }) => Promise<MediaDeviceInfo>
}
