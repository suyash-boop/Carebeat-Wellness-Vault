import { createContext, useContext, useState, type ReactNode } from 'react';

import { useVoiceAssistant } from '@/features/assistant/use-voice-assistant';

type VoiceAssistant = ReturnType<typeof useVoiceAssistant> & {
  /** Height of the floating tab bar, so the voice panel can sit just above it. */
  tabBarHeight: number;
  setTabBarHeight: (height: number) => void;
};

const VoiceAssistantContext = createContext<VoiceAssistant | null>(null);

/** One voice conversation shared by the tab bar mic, the Home card and the voice panel. */
export function VoiceAssistantProvider({ children }: { children: ReactNode }) {
  const assistant = useVoiceAssistant();
  const [tabBarHeight, setTabBarHeight] = useState(0);
  return (
    <VoiceAssistantContext value={{ ...assistant, tabBarHeight, setTabBarHeight }}>
      {children}
    </VoiceAssistantContext>
  );
}

export function useVoiceAssistantContext(): VoiceAssistant {
  const value = useContext(VoiceAssistantContext);
  if (!value)
    throw new Error('useVoiceAssistantContext must be used inside VoiceAssistantProvider');
  return value;
}
