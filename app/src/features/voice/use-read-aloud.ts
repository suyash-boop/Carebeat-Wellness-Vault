import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { synthesizeSpeech } from '@/features/voice/voice-api';
import type { Language } from '@/i18n/languages';

export type ReadAloudState = 'idle' | 'loading' | 'playing';

/** Web plays a data: URI; native players need a file. */
function playableUri(audio: string, contentType: string): string {
  if (Platform.OS === 'web') return `data:${contentType};base64,${audio}`;
  const file = new File(Paths.cache, `carebeat-read-${Date.now()}.mp3`);
  file.create({ overwrite: true });
  file.write(audio, { encoding: 'base64' });
  return file.uri;
}

function discard(uri: string | null) {
  if (!uri || Platform.OS === 'web') return;
  try {
    new File(uri).delete();
  } catch {
    // The OS clears the cache directory eventually.
  }
}

/**
 * Reads a piece of text aloud with Sarvam text-to-speech. The audio for the
 * last text is kept so pressing Listen again replays instantly, and is deleted
 * when the screen closes. Speech is an extra: the text always stays on screen.
 */
export function useReadAloud() {
  const player = useAudioPlayer(null);
  const [state, setState] = useState<ReadAloudState>('idle');
  const [failed, setFailed] = useState(false);
  const cached = useRef<{ key: string; uri: string } | null>(null);
  const request = useRef(0);

  useEffect(() => {
    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) setState('idle');
    });
    return () => subscription.remove();
  }, [player]);

  // Stop and clean up when the screen closes.
  useEffect(
    () => () => {
      request.current += 1;
      try {
        player.pause();
      } catch {
        // Already released by expo-audio.
      }
      discard(cached.current?.uri ?? null);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const stop = () => {
    request.current += 1;
    try {
      player.pause();
    } catch {
      // Already released.
    }
    setState('idle');
  };

  const play = async (text: string, language: Language) => {
    const current = ++request.current;
    setFailed(false);
    const key = `${language}:${text}`;
    let uri = cached.current?.key === key ? cached.current.uri : null;

    if (!uri) {
      setState('loading');
      try {
        const speech = await synthesizeSpeech(text, language);
        if (current !== request.current) return;
        discard(cached.current?.uri ?? null);
        uri = playableUri(speech.audio, speech.contentType);
        cached.current = { key, uri };
      } catch {
        if (current === request.current) {
          setFailed(true);
          setState('idle');
        }
        return;
      }
    }

    try {
      // Requested by the patient, so play even with the ringer off.
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      if (current !== request.current) return;
      player.replace({ uri });
      player.play();
      setState('playing');
    } catch {
      setFailed(true);
      setState('idle');
    }
  };

  return {
    state,
    failed,
    toggle: (text: string, language: Language) => {
      if (state === 'idle') void play(text, language);
      else stop();
    },
    stop,
  };
}
