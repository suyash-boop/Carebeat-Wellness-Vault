import {
  RecordingPresets,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  type RecordingOptions,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { askAssistant } from '@/features/assistant/assistant-api';
import { detectEmergency } from '@/features/assistant/emergency-gate';
import type { AssistantMessage, ChatMessage } from '@/features/assistant/messages';
import { synthesizeSpeech, transcribeRecording } from '@/features/voice/voice-api';
import { useLanguage } from '@/hooks/use-language';
import { ApiRequestError } from '@/lib/api/client';
import { createId } from '@/lib/id';

/** Mono 16 kHz speech is what Sarvam works best with; metering drives end-of-speech detection. */
const RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16_000,
  numberOfChannels: 1,
  bitRate: 32_000,
  isMeteringEnabled: true,
};

const METER_INTERVAL_MS = 100;
/** The first moments set the room's noise floor. */
const CALIBRATION_MS = 400;
/** Speech is this much louder than the noise floor… */
const SPEECH_ABOVE_FLOOR_DB = 10;
/** …but never quieter than this, so a silent room does not count every rustle. */
const MIN_SPEECH_DB = -50;
/** This long a pause after speaking ends the question. */
const END_OF_SPEECH_MS = 1_500;
/** Nobody spoke: stop listening rather than keep the microphone open. */
const NO_SPEECH_MS = 8_000;
const MAX_QUESTION_MS = 30_000;
/** Let the loudspeaker go quiet before listening again, so the mic does not hear the answer. */
const RELISTEN_DELAY_MS = 400;

export type VoicePhase = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';

export type VoiceNotice =
  | 'permission' // microphone access denied
  | 'not_heard' // nothing intelligible was said
  | 'voice_unavailable' // speech service down or offline
  | 'mic_failed'; // the recorder could not start

type ListenResult = 'speech' | 'silence' | 'cancelled';

/** Recordings and spoken answers are only kept until they have been used. */
function discard(uri: string | null) {
  if (!uri) return;
  try {
    if (Platform.OS === 'web') {
      if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
    } else {
      new File(uri).delete();
    }
  } catch {
    // Already gone; the OS also clears the cache directory.
  }
}

/** Web plays a data: URI; native players need a file. */
function playableUri(audio: string, contentType: string): string {
  if (Platform.OS === 'web') return `data:${contentType};base64,${audio}`;
  const file = new File(Paths.cache, `carebeat-answer-${Date.now()}.mp3`);
  file.create({ overwrite: true });
  file.write(audio, { encoding: 'base64' });
  return file.uri;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Set once the microphone is allowed, so later turns never ask again this session. */
let micAllowed = false;

/**
 * Checks for microphone access without prompting, and asks only when it is
 * not already allowed. On the web the request itself opens the microphone and
 * can show the browser's prompt again, so it must not run on every turn.
 */
async function ensureMicrophone(): Promise<boolean> {
  if (micAllowed) return true;
  const current = await getRecordingPermissionsAsync().catch(() => null);
  const permission = current?.granted
    ? current
    : await requestRecordingPermissionsAsync().catch(() => null);
  micAllowed = permission?.granted ?? false;
  return micAllowed;
}

function forgetMicrophone() {
  micAllowed = false;
}

/**
 * A spoken conversation with the assistant:
 * listen → Sarvam speech-to-text → emergency gate → assistant → Sarvam
 * text-to-speech → listen again. Every turn also stays on screen as text.
 *
 * Every async step checks a session token, so closing the panel or tapping
 * the mic cancels whatever was in flight. Lives above the tabs, so a
 * conversation carries on while the patient moves between screens.
 */
export function useVoiceAssistant() {
  const { t } = useTranslation();
  const language = useLanguage();
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const player = useAudioPlayer(null);

  /** Whether the voice panel is showing. */
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [turns, setTurns] = useState<ChatMessage[]>([]);
  const [notice, setNotice] = useState<VoiceNotice | null>(null);
  /** 0–1 loudness while listening, for the orb animation. */
  const [level, setLevel] = useState(0);

  const session = useRef(0);
  const finishListening = useRef<((result: ListenResult) => void) | null>(null);
  const finishSpeaking = useRef<(() => void) | null>(null);
  const answerUri = useRef<string | null>(null);

  const isCurrent = (token: number) => token === session.current;
  const append = (message: ChatMessage) => setTurns((current) => [...current, message]);

  // The recorder can already be released (unmount, fast refresh): treat that as stopped.
  const stopRecorder = async () => {
    try {
      await recorder.stop();
    } catch {
      // Already stopped or released.
    }
  };
  const recordingUri = (): string | null => {
    try {
      return recorder.uri;
    } catch {
      return null;
    }
  };

  /** Records one question. Resolves with the file, or null if nobody spoke. */
  const listen = async (token: number): Promise<string | null> => {
    const allowed = await ensureMicrophone();
    if (!isCurrent(token)) return null;
    if (!allowed) {
      setNotice('permission');
      return null;
    }

    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      // Access may have been withdrawn in settings: check again next time.
      forgetMicrophone();
      setNotice('mic_failed');
      return null;
    }
    if (!isCurrent(token)) {
      await stopRecorder();
      return null;
    }
    setPhase('listening');

    const result = await new Promise<ListenResult>((resolve) => {
      const startedAt = Date.now();
      const calibration: number[] = [];
      let floor: number | null = null;
      let heardAt: number | null = null;
      let quietSince: number | null = null;

      const finish = (outcome: ListenResult) => {
        clearInterval(timer);
        finishListening.current = null;
        // A manual stop before any detected speech still sends: metering may be unavailable.
        resolve(outcome);
      };
      finishListening.current = finish;

      const timer = setInterval(() => {
        if (!isCurrent(token)) return finish('cancelled');
        const now = Date.now();
        const elapsed = now - startedAt;
        if (elapsed > MAX_QUESTION_MS) return finish(heardAt ? 'speech' : 'silence');

        const db = recorder.getStatus().metering;
        if (db === undefined) return; // no metering on this device: wait for a tap or the limit
        setLevel(Math.min(1, Math.max(0, (db + 60) / 50)));

        if (elapsed < CALIBRATION_MS) {
          calibration.push(db);
          return;
        }
        floor ??= Math.min(...calibration, db);
        if (db > Math.max(floor + SPEECH_ABOVE_FLOOR_DB, MIN_SPEECH_DB)) {
          heardAt ??= now;
          quietSince = null;
        } else if (heardAt) {
          quietSince ??= now;
          if (now - quietSince > END_OF_SPEECH_MS) finish('speech');
        } else if (elapsed > NO_SPEECH_MS) {
          finish('silence');
        }
      }, METER_INTERVAL_MS);
    });

    setLevel(0);
    await stopRecorder();
    // Leave recording mode so answers play through the loudspeaker on iOS.
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(
      () => undefined,
    );
    const uri = recordingUri();
    if (result !== 'speech') {
      discard(uri);
      if (result === 'silence' && isCurrent(token)) setNotice('not_heard');
      return null;
    }
    return uri;
  };

  /** Speaks `text`; resolves when it finishes, fails or is interrupted. Text stays on screen regardless. */
  const speak = async (text: string, token: number): Promise<void> => {
    let speech;
    try {
      speech = await synthesizeSpeech(text, language);
    } catch {
      return;
    }
    if (!isCurrent(token)) return;

    discard(answerUri.current);
    answerUri.current = playableUri(speech.audio, speech.contentType);
    setPhase('speaking');

    await new Promise<void>((resolve) => {
      const subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) done();
      });
      // Long answers are under a minute; never hang the conversation on a lost event.
      const safety = setTimeout(() => done(), 90_000);
      function done() {
        subscription.remove();
        clearTimeout(safety);
        finishSpeaking.current = null;
        resolve();
      }
      finishSpeaking.current = done;
      try {
        player.replace({ uri: answerUri.current ?? '' });
        player.play();
      } catch {
        done();
      }
    });
  };

  const toMessage = (
    reply: Awaited<ReturnType<typeof askAssistant>>,
    question: string,
  ): AssistantMessage => {
    const id = createId('msg');
    switch (reply.type) {
      case 'emergency':
        return { id, role: 'assistant', kind: 'emergency', text: reply.text };
      case 'action':
        return {
          id,
          role: 'assistant',
          kind: 'action',
          text: reply.text,
          sources: reply.sources,
          action: reply.action,
        };
      case 'answer':
        return { id, role: 'assistant', kind: 'answer', text: reply.text, sources: reply.sources };
      default:
        return {
          id,
          role: 'assistant',
          kind: 'fallback',
          text: reply.text,
          retryQuestion: reply.retryable ? question : undefined,
        };
    }
  };

  /** Answers one question, by voice. Returns whether the conversation should keep listening. */
  const respond = async (question: string, token: number): Promise<boolean> => {
    let message: AssistantMessage;

    // 1. On-device emergency gate: Get Help opens first, with no network needed.
    if (detectEmergency(question)) {
      message = {
        id: createId('msg'),
        role: 'assistant',
        kind: 'emergency',
        text: t('ask.emergency'),
      };
    } else {
      setPhase('thinking');
      try {
        // 2. The server repeats the gate, then asks the model.
        message = toMessage(await askAssistant(question, language), question);
      } catch {
        // 3. Never a made-up answer.
        message = {
          id: createId('msg'),
          role: 'assistant',
          kind: 'fallback',
          text: t('ask.offline'),
          retryQuestion: question,
        };
      }
      if (!isCurrent(token)) return false;
    }

    if (message.kind === 'emergency') {
      router.push({ pathname: '/sos', params: { trigger: 'assistant' } });
    }
    append(message);
    await speak(message.text, token);
    // Keep the conversation going only after a normal answer; actions wait for a tap.
    return message.kind === 'answer';
  };

  /** One full turn, repeated while the patient keeps talking. */
  const converse = async (token: number) => {
    while (isCurrent(token)) {
      setNotice(null);
      const uri = await listen(token);
      if (!uri || !isCurrent(token)) break;

      setPhase('transcribing');
      let transcript = '';
      try {
        transcript = (await transcribeRecording(uri)).transcript;
      } catch (error) {
        if (isCurrent(token)) {
          setNotice(
            error instanceof ApiRequestError && error.code === 'VOICE_REJECTED'
              ? 'not_heard'
              : 'voice_unavailable',
          );
        }
        break;
      } finally {
        discard(uri);
      }
      if (!isCurrent(token)) return;
      if (!transcript) {
        setNotice('not_heard');
        break;
      }

      append({ id: createId('msg'), role: 'user', text: transcript });
      const keepListening = await respond(transcript, token);
      if (!keepListening || !isCurrent(token)) break;
      await sleep(RELISTEN_DELAY_MS);
    }
    if (isCurrent(token)) setPhase('idle');
  };

  /** Stops anything in flight and returns a token for the next piece of work. */
  const interrupt = () => {
    session.current += 1;
    finishListening.current?.('cancelled');
    finishSpeaking.current?.();
    try {
      player.pause();
    } catch {
      // On unmount (or a fast refresh) expo-audio releases the native player
      // before this runs; a released player has nothing left to stop.
    }
    return session.current;
  };

  /** Starts listening now, interrupting any answer being spoken. */
  const startTalking = () => {
    setOpen(true);
    void converse(interrupt());
  };

  /**
   * The mic button: open the assistant and listen; while listening, send now;
   * while an answer is spoken, interrupt it and listen.
   */
  const tapMic = () => {
    if (!open || phase === 'idle' || phase === 'speaking') {
      startTalking();
    } else if (phase === 'listening') {
      finishListening.current?.('speech');
    }
  };

  /** Asks again after a failure, without speaking the question. */
  const retry = (question: string) => {
    if (phase === 'thinking' || phase === 'transcribing') return;
    const token = interrupt();
    void respond(question, token).then(() => {
      if (isCurrent(token)) setPhase('idle');
    });
  };

  /** Stops listening and speaking, and hides the conversation. */
  const close = () => {
    interrupt();
    setOpen(false);
    setPhase('idle');
    setNotice(null);
    setTurns([]);
  };

  // Nothing may keep listening or speaking after the app section unmounts.
  useEffect(
    () => () => {
      interrupt();
      discard(answerUri.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return { open, phase, turns, notice, level, tapMic, retry, close };
}
