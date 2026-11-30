/**
 * One-tap delivery shortcuts (all 8 core rider situations + quick customer replies)
 * Each entry contains natural spoken translations and Romanized pronunciation
 * across Hindi, Kannada, Tamil, Telugu, Malayalam, and English.
 */
export const RIDER_SHORTCUTS = [
  {
    id: 'outside',
    icon: 'MapPin',
    english: "I'm outside.",
    translations: {
      en: { text: "I'm outside.", roman: "I'm outside." },
      hi: { text: 'मैं बाहर आ गया हूँ।', roman: 'Main baahar aa gaya hoon.' },
      kn: { text: 'ನಾನು ಹೊರಗೆ ಬಂದಿದ್ದೇನೆ.', roman: 'Naanu horage bandiddene.' },
      ta: { text: 'நான் வெளியே வந்திருக்கிறேன்.', roman: 'Naan veliye vandhirukkiren.' },
      te: { text: 'నేను బయట ఉన్నాను.', roman: 'Nenu bayata unnanu.' },
      ml: { text: 'ഞാൻ പുറത്ത് എത്തിയിട്ടുണ്ട്.', roman: 'Njaan purathu ethiyittundu.' }
    }
  },
  {
    id: 'come_down',
    icon: 'ArrowDownCircle',
    english: 'Please come downstairs.',
    translations: {
      en: { text: 'Please come downstairs.', roman: 'Please come downstairs.' },
      hi: { text: 'कृपया नीचे आ जाइए।', roman: 'Kripya neeche aa jaaiye.' },
      kn: { text: 'ದಯವಿಟ್ಟು ಕೆಳಗೆ ಬನ್ನಿ.', roman: 'Dayavittu kelage banni.' },
      ta: { text: 'தயவுசெய்து கீழே வாருங்கள்.', roman: 'Thayavuseithu keezhe vaarungal.' },
      te: { text: 'దయచేసి కిందికి రండి.', roman: 'Dayachesi kindiki randi.' },
      ml: { text: 'ദയവായി താഴേക്ക് വരൂ.', roman: 'Dayavaayi thaazhekku varoo.' }
    }
  },
  {
    id: 'cant_find_building',
    icon: 'Building2',
    english: 'I cannot find your building.',
    translations: {
      en: { text: 'I cannot find your building.', roman: 'I cannot find your building.' },
      hi: { text: 'मुझे आपकी बिल्डिंग नहीं मिल रही है।', roman: 'Mujhe aapki building nahi mil rahi hai.' },
      kn: { text: 'ನನಗೆ ನಿಮ್ಮ ಕಟ್ಟಡ ಸಿಗುತ್ತಿಲ್ಲ.', roman: 'Nanage nimma kattada siguttilla.' },
      ta: { text: 'உங்கள் கட்டிடத்தை என்னால் கண்டுபிடிக்க முடியவில்லை.', roman: 'Ungal kattidaththai ennaal kandupidikka mudiyavillai.' },
      te: { text: 'మీ బిల్డింగ్ నాకు కనిపించడం లేదు.', roman: 'Mee building naaku kanipinchadam ledu.' },
      ml: { text: 'എനിക്ക് നിങ്ങളുടെ ബിൽഡിംഗ് കണ്ടെത്താൻ കഴിയുന്നില്ല.', roman: 'Enikku ningalude building kandethaan kazhiyunnilla.' }
    }
  },
  {
    id: 'which_gate',
    icon: 'DoorOpen',
    english: 'Which gate should I use?',
    translations: {
      en: { text: 'Which gate should I use?', roman: 'Which gate should I use?' },
      hi: { text: 'मुझे किस गेट से अंदर आना है?', roman: 'Mujhe kis gate se andar aana hai?' },
      kn: { text: 'ನಾನು ಯಾವ ಗೇಟ್ ಮೂಲಕ ಬರಬೇಕು?', roman: 'Naanu yaava gate moolaka barabeku?' },
      ta: { text: 'நான் எந்த கேட் வழியாக வர வேண்டும்?', roman: 'Naan endha gate vazhiyaaga vara vendum?' },
      te: { text: 'నేను ఏ గేట్ నుండి రావాలి?', roman: 'Nenu ye gate nundi raavaali?' },
      ml: { text: 'ഞാൻ ഏത് ഗേറ്റ് വഴിയാണ് വരേണ്ടത്?', roman: 'Njaan ethu gate vazhiyaanu varendathu?' }
    }
  },
  {
    id: 'share_location',
    icon: 'Navigation',
    english: 'Please share your location.',
    translations: {
      en: { text: 'Please share your location.', roman: 'Please share your location.' },
      hi: { text: 'कृपया अपनी लोकेशन भेज दीजिए।', roman: 'Kripya apni location bhej dijiye.' },
      kn: { text: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಲೊಕೇಶನ್ ಹಂಚಿಕೊಳ್ಳಿ.', roman: 'Dayavittu nimma location hanchikolli.' },
      ta: { text: 'தயவுசெய்து உங்கள் லொகேஷனை அனுப்பவும்.', roman: 'Thayavuseithu ungal location-ai anuppavum.' },
      te: { text: 'దయచేసి మీ లొకేషన్ షేర్ చేయండి.', roman: 'Dayachesi mee location share cheyandi.' },
      ml: { text: 'ദയവായി നിങ്ങളുടെ ലൊക്കേഷൻ അയയ്ക്കൂ.', roman: 'Dayavaayi ningalude location ayaykkoo.' }
    }
  },
  {
    id: 'waiting_entrance',
    icon: 'Clock',
    english: "I'm waiting near the entrance.",
    translations: {
      en: { text: "I'm waiting near the entrance.", roman: "I'm waiting near the entrance." },
      hi: { text: 'मैं मेन एंट्रेंस के पास इंतज़ार कर रहा हूँ।', roman: 'Main main entrance ke paas intezaar kar raha hoon.' },
      kn: { text: 'ನಾನು ಪ್ರವೇಶ ದ್ವಾರದ ಹತ್ತಿರ ಕಾಯುತ್ತಿದ್ದೇನೆ.', roman: 'Naanu pravesha dwaarada hattira kaayuttiddene.' },
      ta: { text: 'நான் நுழைவாயில் அருகே காத்திருக்கிறேன்.', roman: 'Naan nuzhaivaayil aruge kaaththirukkiren.' },
      te: { text: 'నేను ఎంట్రన్స్ దగ్గర వేచి ఉన్నాను.', roman: 'Nenu entrance daggara vechi unnanu.' },
      ml: { text: 'ഞാൻ പ്രവേശന കവാടത്തിന് അടുത്ത് കാത്തുനിൽക്കുന്നു.', roman: 'Njaan praveshana kavaadathinu aduthu kaathunilkkunnu.' }
    }
  },
  {
    id: 'guide_me',
    icon: 'Compass',
    english: 'Can you guide me?',
    translations: {
      en: { text: 'Can you guide me?', roman: 'Can you guide me?' },
      hi: { text: 'क्या आप मुझे रास्ता बता सकते हैं?', roman: 'Kya aap mujhe raasta bata sakte hain?' },
      kn: { text: 'ದಯವಿಟ್ಟು ದಾರಿ ತೋರಿಸುತ್ತೀರಾ?', roman: 'Dayavittu daari torisutteera?' },
      ta: { text: 'எனக்கு வழி சொல்ல முடியுமா?', roman: 'Enakku vazhi solla mudiyuma?' },
      te: { text: 'దయచేసి నాకు దారి చెప్తారా?', roman: 'Dayachesi naaku daari cheptara?' },
      ml: { text: 'എനിക്ക് വഴി പറഞ്ഞു തരാമോ?', roman: 'Enikku vazhi paranju tharaamo?' }
    }
  },
  {
    id: 'wrong_entrance',
    icon: 'AlertTriangle',
    english: 'I am at the wrong entrance.',
    translations: {
      en: { text: 'I am at the wrong entrance.', roman: 'I am at the wrong entrance.' },
      hi: { text: 'मैं गलत गेट पर आ गया हूँ।', roman: 'Main galat gate par aa gaya hoon.' },
      kn: { text: 'ನಾನು ತಪ್ಪು ಗೇಟ್ ಹತ್ತಿರ ಬಂದಿದ್ದೇನೆ.', roman: 'Naanu tappu gate hattira bandiddene.' },
      ta: { text: 'நான் தவறான கேட்டுக்கு வந்துவிட்டேன்.', roman: 'Naan thavaraana gate-ukku vandhuvitten.' },
      te: { text: 'నేను తప్పు గేట్ దగ్గరికి వచ్చాను.', roman: 'Nenu thappu gate daggariki vacchanu.' },
      ml: { text: 'ഞാൻ തെറ്റായ ഗേറ്റിലാണ് എത്തിയിരിക്കുന്നത്.', roman: 'Njaan thettaaya gate-ilaanu ethiyirikkunnathu.' }
    }
  }
];

export const CUSTOMER_SHORTCUTS = [
  {
    id: 'cust_gate2',
    icon: 'DoorOpen',
    english: 'Use Gate 2 near the security cabin.',
    translations: {
      en: { text: 'Use Gate 2 near the security cabin.', roman: 'Use Gate 2 near the security cabin.' },
      hi: { text: 'सिक्योरिटी केबिन के पास गेट 2 से आइए।', roman: 'Security cabin ke paas Gate 2 se aaiye.' },
      kn: { text: 'ಸೆಕ್ಯೂರಿಟಿ ಕ್ಯಾಬಿನ್ ಹತ್ತಿರದ ಗೇಟ್ 2 ಮೂಲಕ ಬನ್ನಿ.', roman: 'Security cabin hattirada Gate 2 moolaka banni.' },
      ta: { text: 'செக்யூரிட்டி கேபின் அருகே உள்ள கேட் 2 வழியாக வாருங்கள்.', roman: 'Security cabin aruge ulla Gate 2 vazhiyaaga vaarungal.' },
      te: { text: 'సెక్యూరిటీ క్యాబిన్ దగ్గర ఉన్న గేట్ 2 నుండి రండి.', roman: 'Security cabin daggara unna Gate 2 nundi randi.' },
      ml: { text: 'സെക്യൂരിറ്റി ക്യാബിന് അടുത്തുള്ള ഗേറ്റ് 2 വഴി വരൂ.', roman: 'Security cabin-u aduthulla Gate 2 vazhi varoo.' }
    }
  },
  {
    id: 'cust_coming_2min',
    icon: 'Clock',
    english: 'Coming down in 2 minutes.',
    translations: {
      en: { text: 'Coming down in 2 minutes.', roman: 'Coming down in 2 minutes.' },
      hi: { text: 'मैं 2 मिनट में नीचे आ रहा हूँ।', roman: 'Main 2 minute mein neeche aa raha hoon.' },
      kn: { text: 'ನಾನು 2 ನಿಮಿಷದಲ್ಲಿ ಕೆಳಗೆ ಬರುತ್ತಿದ್ದೇನೆ.', roman: 'Naanu 2 nimishadalli kelage baruttiddene.' },
      ta: { text: 'நான் 2 நிமிடத்தில் கீழே வருகிறேன்.', roman: 'Naan 2 nimidaththil keezhe varugiren.' },
      te: { text: 'నేను 2 నిమిషాల్లో కిందికి వస్తున్నాను.', roman: 'Nenu 2 nimishallo kindiki vastunnanu.' },
      ml: { text: 'ഞാൻ 2 മിനിറ്റിനുള്ളിൽ താഴേക്ക് വരാം.', roman: 'Njaan 2 minittinullil thaazhekku varaam.' }
    }
  },
  {
    id: 'cust_leave_security',
    icon: 'ShieldCheck',
    english: 'Please leave the order with security.',
    translations: {
      en: { text: 'Please leave the order with security.', roman: 'Please leave the order with security.' },
      hi: { text: 'कृपया ऑर्डर सिक्योरिटी गार्ड के पास रख दीजिए।', roman: 'Kripya order security guard ke paas rakh dijiye.' },
      kn: { text: 'ದಯವಿಟ್ಟು ಆರ್ಡರ್ ಅನ್ನು ಸೆಕ್ಯೂರಿಟಿ ಹತ್ತಿರ ಕೊಡಿ.', roman: 'Dayavittu order annu security hattira kodi.' },
      ta: { text: 'தயவுசெய்து ஆர்டரை செக்யூரிட்டியிடம் கொடுத்துவிடுங்கள்.', roman: 'Thayavuseithu order-ai security-yidam koduththuvidungal.' },
      te: { text: 'దయచేసి ఆర్డర్‌ను సెక్యూరిటీ దగ్గర ఇవ్వండి.', roman: 'Dayachesi order-nu security daggara ivvandi.' },
      ml: { text: 'ദയവായി ഓർഡർ സെക്യൂരിറ്റിയെ ഏൽപ്പിക്കൂ.', roman: 'Dayavaayi order security-ye elppikkoo.' }
    }
  },
  {
    id: 'cust_otp',
    icon: 'KeyRound',
    english: 'My delivery OTP is 4829.',
    translations: {
      en: { text: 'My delivery OTP is 4829.', roman: 'My delivery OTP is 4829.' },
      hi: { text: 'मेरा डिलीवरी ओटीपी 4829 है।', roman: 'Mera delivery OTP 4829 hai.' },
      kn: { text: 'ನನ್ನ ಡೆಲಿವರಿ OTP 4829 ಆಗಿದೆ.', roman: 'Nanna delivery OTP 4829 aagide.' },
      ta: { text: 'என் டெலிவரி OTP 4829.', roman: 'En delivery OTP 4829.' },
      te: { text: 'నా డెలివరీ OTP 4829.', roman: 'Naa delivery OTP 4829.' },
      ml: { text: 'എന്റെ ഡെലിവറി OTP 4829 ആണ്.', roman: 'Ente delivery OTP 4829 aanu.' }
    }
  }
];

export const DEMO_SCENARIOS = [
  {
    id: 'bengaluru_gate',
    title: 'Bengaluru: Hindi Rider ↔ Kannada Customer',
    subtitle: 'Rider stuck outside wrong apartment gate with traffic noise',
    riderLang: 'hi',
    customerLang: 'kn',
    turns: [
      {
        role: 'rider',
        spoken: 'Main gate par hoon, aap kahan hain?',
        confidence: 0.94,
        noiseLevel: 'moderate'
      },
      {
        role: 'customer',
        spoken: 'ಬ್ಯಾಕ್ ಗೇಟ್ ಹತ್ತಿರ ಬನ್ನಿ, ಬ್ಲಾಕ್ ಬಿ ಫ್ಲಾಟ್ 304',
        confidence: 0.92,
        noiseLevel: 'quiet'
      },
      {
        role: 'rider',
        spoken: 'Theek hai, Block B Flat 304 aa raha hoon, OTP kya hai?',
        confidence: 0.91,
        noiseLevel: 'moderate'
      },
      {
        role: 'customer',
        spoken: 'OTP 4829',
        confidence: 0.97,
        noiseLevel: 'quiet'
      }
    ]
  },
  {
    id: 'noisy_traffic_confirm',
    title: 'Traffic Noise: Low-Confidence Gate Confirmation',
    subtitle: 'Shows how BoloBridge asks to confirm numbers in heavy traffic instead of guessing',
    riderLang: 'hi',
    customerLang: 'ta',
    turns: [
      {
        role: 'rider',
        spoken: 'Bhaiya gate 3 ya 13 pe aana hai? Tower B?',
        confidence: 0.54,
        noiseLevel: 'loud',
        forceConfirm: true
      }
    ]
  },
  {
    id: 'hyderabad_drop',
    title: 'Hyderabad: Hindi Rider ↔ Telugu Customer',
    subtitle: 'Building search + security dropoff coordination',
    riderLang: 'hi',
    customerLang: 'te',
    turns: [
      {
        role: 'rider',
        spoken: 'Mujhe aapki building nahi mil rahi hai, please location share kijiye',
        confidence: 0.93,
        noiseLevel: 'moderate'
      },
      {
        role: 'customer',
        spoken: 'మెయిన్ గేట్ దగ్గర సెక్యూరిటీకి ఇవ్వండి, OTP 7315',
        confidence: 0.95,
        noiseLevel: 'quiet'
      }
    ]
  }
];
