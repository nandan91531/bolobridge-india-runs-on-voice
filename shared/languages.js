/**
 * Extensible Indian language registry for BoloBridge.
 * Adding a new language only requires appending a descriptor here
 * and adding phrase entries in shortcuts.js / translator rules.
 */
export const LANGUAGES = [
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    speechLocale: 'hi-IN',
    ttsLang: 'hi',
    cities: 'Pan-India / NCR / Mumbai',
    accentColor: '#f97316',
    samplePhrase: 'Main gate par hoon, aap kahan hain?',
    uiLabels: {
      tapToSpeak: 'बोलने के लिए दबाएं',
      listening: 'सुन रहा हूँ...',
      repeatPlease: 'साफ़ सुनाई नहीं दिया, कृपया फिर से बोलें',
      confirmBeforeSend: 'भेजने से पहले जांचें',
      send: 'भेजें',
      retry: 'फिर बोलें',
      customerSpeaking: 'ग्राहक बोल रहे हैं...'
    }
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    speechLocale: 'kn-IN',
    ttsLang: 'kn',
    cities: 'Bengaluru / Mysuru',
    accentColor: '#eab308',
    samplePhrase: 'ನಾನು ಮುಖ್ಯ ಗೇಟ್ ಹತ್ತಿರ ಇದ್ದೇನೆ',
    uiLabels: {
      tapToSpeak: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ',
      listening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ...',
      repeatPlease: 'ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ, ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ',
      confirmBeforeSend: 'ಕಳುಹಿಸುವ ಮೊದಲು ದೃಢೀಕರಿಸಿ',
      send: 'ಕಳುಹಿಸಿ',
      retry: 'ಮತ್ತೆ ಹೇಳಿ',
      customerSpeaking: 'ಗ್ರಾಹಕರು ಮಾತನಾಡುತ್ತಿದ್ದಾರೆ...'
    }
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    speechLocale: 'ta-IN',
    ttsLang: 'ta',
    cities: 'Chennai / Coimbatore',
    accentColor: '#10b981',
    samplePhrase: 'நான் மெயின் கேட் அருகில் இருக்கிறேன்',
    uiLabels: {
      tapToSpeak: 'பேச தட்டவும்',
      listening: 'கேட்கிறேன்...',
      repeatPlease: 'தெளிவாக கேட்கவில்லை, மீண்டும் சொல்லவும்',
      confirmBeforeSend: 'அனுப்புவதற்கு முன் சரிபார்க்கவும்',
      send: 'அனுப்பு',
      retry: 'மீண்டும் பேசு',
      customerSpeaking: 'வாடிக்கையாளர் பேசுகிறார்...'
    }
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    speechLocale: 'te-IN',
    ttsLang: 'te',
    cities: 'Hyderabad / Vijayawada',
    accentColor: '#06b6d4',
    samplePhrase: 'నేను మెయిన్ గేట్ దగ్గర ఉన్నాను',
    uiLabels: {
      tapToSpeak: 'మాట్లాడటానికి నొక్కండి',
      listening: 'వింటున్నాను...',
      repeatPlease: 'స్పష్టంగా వినిపించలేదు, దయచేసి మళ్లీ చెప్పండి',
      confirmBeforeSend: 'పంపే ముందు నిర్ధారించండి',
      send: 'పంపండి',
      retry: 'మళ్లీ చెప్పండి',
      customerSpeaking: 'కస్టమర్ మాట్లాడుతున్నారు...'
    }
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    speechLocale: 'ml-IN',
    ttsLang: 'ml',
    cities: 'Kochi / Thiruvananthapuram',
    accentColor: '#8b5cf6',
    samplePhrase: 'ഞാൻ മെയിൻ ഗേറ്റിന് അടുത്താണ്',
    uiLabels: {
      tapToSpeak: 'സംസാരിക്കാൻ അമർത്തുക',
      listening: 'ശ്രദ്ധിക്കുന്നു...',
      repeatPlease: 'വ്യക്തമായി കേട്ടില്ല, ദയവായി വീണ്ടും പറയൂ',
      confirmBeforeSend: 'അയയ്ക്കുന്നതിന് മുമ്പ് ഉറപ്പാക്കുക',
      send: 'അയയ്ക്കുക',
      retry: 'വീണ്ടും പറയുക',
      customerSpeaking: 'ഉപഭോക്താവ് സംസാരിക്കുന്നു...'
    }
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English (IN)',
    speechLocale: 'en-IN',
    ttsLang: 'en',
    cities: 'All Indian Cities',
    accentColor: '#3b82f6',
    samplePhrase: "I'm at the main gate, where are you?",
    uiLabels: {
      tapToSpeak: 'Tap to Speak',
      listening: 'Listening...',
      repeatPlease: 'Audio was unclear, please repeat',
      confirmBeforeSend: 'Confirm before sending',
      send: 'Send',
      retry: 'Speak Again',
      customerSpeaking: 'Customer is speaking...'
    }
  }
];

export const LANGUAGE_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

export function getLanguage(code) {
  return LANGUAGE_MAP[code] || LANGUAGE_MAP.en;
}
