/**
 * Fixed, deterministic replies used when the model is bypassed or unavailable.
 * Emergency copy must be reviewed by a clinician and a native Hindi speaker.
 */
type Language = 'en' | 'hi';

export const EMERGENCY_REPLY: Record<Language, string> = {
  en: 'This could be serious. Call 112 now, or press Get Help to call your family. Do not wait for the app.',
  hi: 'यह गंभीर हो सकता है। अभी 112 पर कॉल करें, या परिवार को कॉल करने के लिए "मदद लें" दबाएँ। ऐप का इंतज़ार न करें।',
};

export const FALLBACK_REPLY: Record<Language, string> = {
  en: "Sorry, I can't answer right now. Please try again in a moment. If you feel unwell, press Get Help.",
  hi: 'माफ़ कीजिए, मैं अभी जवाब नहीं दे पा रहा। कृपया थोड़ी देर में फिर कोशिश करें। अगर तबीयत ठीक न लगे, तो "मदद लें" दबाएँ।',
};

export const NO_PROFILE_REPLY: Record<Language, string> = {
  en: 'Please finish setting up your profile first, so I can answer using your own care information.',
  hi: 'कृपया पहले अपनी प्रोफ़ाइल पूरी करें, ताकि मैं आपकी अपनी देखभाल की जानकारी के आधार पर जवाब दे सकूँ।',
};
