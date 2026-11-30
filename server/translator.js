import { RIDER_SHORTCUTS, CUSTOMER_SHORTCUTS } from '../shared/shortcuts.js';
import { getLanguage } from '../shared/languages.js';
import { cleanTranscript, extractEntities, evaluateClarity } from './nlu.js';

const ALL_SHORTCUTS = [...RIDER_SHORTCUTS, ...CUSTOMER_SHORTCUTS];

const normalizeForMatch = (s = '') =>
  s
    .toLowerCase()
    .replace(/[?.!,।|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Tier 0: Match against known one-tap delivery shortcuts (across all 6 scripts & Romanized forms)
 */
function matchShortcut(cleanedText, sourceLang, targetLang) {
  const norm = normalizeForMatch(cleanedText);
  if (!norm) return null;

  for (const sc of ALL_SHORTCUTS) {
    for (const [langCode, entry] of Object.entries(sc.translations)) {
      if (
        normalizeForMatch(entry.text) === norm ||
        normalizeForMatch(entry.roman) === norm
      ) {
        const targetEntry = sc.translations[targetLang] || sc.translations.en;
        const sourceEntry = sc.translations[sourceLang] || sc.translations.en;
        return {
          translatedText: targetEntry.text,
          translatedRoman: targetEntry.roman,
          sourceDisplay: sourceEntry.text,
          provider: 'shortcut-phrasebook',
          matchedShortcutId: sc.id
        };
      }
    }
  }
  return null;
}

/**
 * Rich offline Indian delivery phrase & clause templates.
 * Handles Hindi/Hinglish, Kannada, Tamil, Telugu, Malayalam, and English
 * delivery scenarios even with zero internet or API keys.
 */
const DELIVERY_INTENTS = [
  {
    id: 'at_main_gate_where',
    patterns: [
      /main gate.*(?:kahan|where|ellidd|eng[ae]|ekkad|evide)/i,
      /(?:मेन|मुख्य)\s*गेट.*(?:कहाँ|कहां)/i,
      /main gate (?:par|pe|hattira|aruge|daggara|aduthu)/i
    ],
    outputs: {
      en: { text: 'I am at the main gate. Where are you?', roman: 'I am at the main gate. Where are you?' },
      hi: { text: 'मैं मेन गेट पर हूँ, आप कहाँ हैं?', roman: 'Main main gate par hoon, aap kahan hain?' },
      kn: { text: 'ನಾನು ಮುಖ್ಯ ಗೇಟ್ ಹತ್ತಿರ ಇದ್ದೇನೆ, ನೀವು ಎಲ್ಲಿದ್ದೀರಿ?', roman: 'Naanu mukhya gate hattira iddene, neevu elliddiri?' },
      ta: { text: 'நான் மெயின் கேட் அருகில் இருக்கிறேன், நீங்கள் எங்கே இருக்கிறீர்கள்?', roman: 'Naan main gate aruge irukkiren, neengal enge irukkireergal?' },
      te: { text: 'నేను మెయిన్ గేట్ దగ్గర ఉన్నాను, మీరు ఎక్కడ ఉన్నారు?', roman: 'Nenu main gate daggara unnanu, meeru ekkada unnaru?' },
      ml: { text: 'ഞാൻ മെയിൻ ഗേറ്റിന് അടുത്താണ്, നിങ്ങൾ എവിടെയാണ്?', roman: 'Njaan main gate-inu aduthaanu, ningal evideyaanu?' }
    }
  },
  {
    id: 'come_back_gate_flat',
    patterns: [
      /ಬ್ಯಾಕ್ ಗೇಟ್.*(?:ಬನ್ನಿ|ಬಾ)/i,
      /back gate.*(?:banni|vaanga|randi|varoo|aaiye|come)/i,
      /पीछे.*गेट.*आइए/i
    ],
    outputs: {
      en: { text: 'Please come near the back gate.', roman: 'Please come near the back gate.' },
      hi: { text: 'कृपया बैक गेट के पास आ जाइए।', roman: 'Kripya back gate ke paas aa jaaiye.' },
      kn: { text: 'ದಯವಿಟ್ಟು ಬ್ಯಾಕ್ ಗೇಟ್ ಹತ್ತಿರ ಬನ್ನಿ.', roman: 'Dayavittu back gate hattira banni.' },
      ta: { text: 'தயவுசெய்து பேக் கேட் அருகே வாருங்கள்.', roman: 'Thayavuseithu back gate aruge vaarungal.' },
      te: { text: 'దయచేసి బ్యాక్ గేట్ దగ్గరికి రండి.', roman: 'Dayachesi back gate daggariki randi.' },
      ml: { text: 'ദയവായി ബാക്ക് ഗേറ്റിന് അടുത്തേക്ക് വരൂ.', roman: 'Dayavaayi back gate-inu aduthekku varoo.' }
    }
  },
  {
    id: 'coming_with_otp_ask',
    patterns: [
      /(?:aa raha|aaraha|coming|vastunna|baruttiddene|varugiren|varunnu).*(?:otp|pin)/i,
      /(?:otp|ओटीपी).*(?:kya|what|enu|enna|enti|enthu|bata|tell)/i
    ],
    outputs: {
      en: { text: 'Okay, I am coming. Please share your delivery OTP.', roman: 'Okay, I am coming. Please share your delivery OTP.' },
      hi: { text: 'ठीक है, मैं आ रहा हूँ। कृपया डिलीवरी ओटीपी बता दीजिए।', roman: 'Theek hai, main aa raha hoon. Kripya delivery OTP bata dijiye.' },
      kn: { text: 'ಸರಿ, ನಾನು ಬರುತ್ತಿದ್ದೇನೆ. ದಯವಿಟ್ಟು ಡೆಲಿವರಿ OTP ಹೇಳಿ.', roman: 'Sari, naanu baruttiddene. Dayavittu delivery OTP heli.' },
      ta: { text: 'சரி, நான் வருகிறேன். தயவுசெய்து டெலிவரி OTP சொல்லுங்கள்.', roman: 'Sari, naan varugiren. Thayavuseithu delivery OTP sollungal.' },
      te: { text: 'సరే, నేను వస్తున్నాను. దయచేసి డెలివరీ OTP చెప్పండి.', roman: 'Sare, nenu vastunnanu. Dayachesi delivery OTP cheppandi.' },
      ml: { text: 'ശരി, ഞാൻ വരുകയാണ്. ദയവായി ഡെലിവറി OTP പറയൂ.', roman: 'Shari, njaan varukayaanu. Dayavaayi delivery OTP parayoo.' }
    }
  },
  {
    id: 'cant_find_building_location',
    patterns: [
      /(?:building|ghar|flat|address|बिल्डिंग).*(?:nahi mil|not found|siguttilla|kanipinchadam|kandethaan|kandupidikka)/i,
      /location\s*(?:share|bhej|send|kalisi|anuppu)/i
    ],
    outputs: {
      en: { text: 'I cannot find your building, please share your location.', roman: 'I cannot find your building, please share your location.' },
      hi: { text: 'मुझे आपकी बिल्डिंग नहीं मिल रही है, कृपया अपनी लोकेशन भेज दीजिए।', roman: 'Mujhe aapki building nahi mil rahi hai, kripya apni location bhej dijiye.' },
      kn: { text: 'ನನಗೆ ನಿಮ್ಮ ಕಟ್ಟಡ ಸಿಗುತ್ತಿಲ್ಲ, ದಯವಿಟ್ಟು ನಿಮ್ಮ ಲೊಕೇಶನ್ ಹಂಚಿಕೊಳ್ಳಿ.', roman: 'Nanage nimma kattada siguttilla, dayavittu nimma location hanchikolli.' },
      ta: { text: 'உங்கள் கட்டிடம் கண்டுபிடிக்க முடியவில்லை, தயவுசெய்து லொகேஷன் அனுப்பவும்.', roman: 'Ungal kattidam kandupidikka mudiyavillai, thayavuseithu location anuppavum.' },
      te: { text: 'మీ బిల్డింగ్ కనిపించడం లేదు, దయచేసి మీ లొకేషన్ షేర్ చేయండి.', roman: 'Mee building kanipinchadam ledu, dayachesi mee location share cheyandi.' },
      ml: { text: 'എനിക്ക് നിങ്ങളുടെ ബിൽഡിംഗ് കണ്ടെത്താൻ കഴിയുന്നില്ല, ദയവായി ലൊക്കേഷൻ അയയ്ക്കൂ.', roman: 'Enikku ningalude building kandethaan kazhiyunnilla, dayavaayi location ayaykkoo.' }
    }
  },
  {
    id: 'leave_with_security',
    patterns: [
      /(?:security|guard|ಸೆಕ್ಯೂರಿಟಿ|செக்யூரிட்டி|సెక్యూరిటీ|സെക്യൂരിറ്റി|सिक्योरिटी).*(?:rakh|de|give|leave|kodi|ivvandi|kodunga|elppikkoo)/i,
      /(?:मेन|main)\s*गेट.*(?:ಸೆಕ್ಯೂರಿಟಿ|security|guard|సెక్యూరిటీ)/i
    ],
    outputs: {
      en: { text: 'Please leave the order with security at the gate.', roman: 'Please leave the order with security at the gate.' },
      hi: { text: 'कृपया ऑर्डर गेट पर सिक्योरिटी गार्ड के पास दे दीजिए।', roman: 'Kripya order gate par security guard ke paas de dijiye.' },
      kn: { text: 'ದಯವಿಟ್ಟು ಆರ್ಡರ್ ಅನ್ನು ಗೇಟ್ ಹತ್ತಿರ ಸೆಕ್ಯೂರಿಟಿಗೆ ಕೊಡಿ.', roman: 'Dayavittu order annu gate hattira security-ge kodi.' },
      ta: { text: 'தயவுசெய்து ஆர்டரை கேட் அருகே செக்யூரிட்டியிடம் கொடுங்கள்.', roman: 'Thayavuseithu order-ai gate aruge security-yidam kodungal.' },
      te: { text: 'దయచేసి ఆర్డర్‌ను గేట్ దగ్గర సెక్యూరిటీకి ఇవ్వండి.', roman: 'Dayachesi order-nu gate daggara security-ki ivvandi.' },
      ml: { text: 'ദയവായി ഓർഡർ ഗേറ്റിലെ സെക്യൂരിറ്റിയെ ഏൽപ്പിക്കൂ.', roman: 'Dayavaayi order gate-ile security-ye elppikkoo.' }
    }
  },
  {
    id: 'lift_not_working',
    patterns: [
      /lift.*(?:kharab|band|not working|stopped|kaam nahi|illa|pani cheyatam)/i,
      /लिफ्ट.*(?:खराब|बंद)/i
    ],
    outputs: {
      en: { text: 'The lift is not working, could you please come downstairs?', roman: 'The lift is not working, could you please come downstairs?' },
      hi: { text: 'लिफ्ट काम नहीं कर रही है, क्या आप नीचे आ सकते हैं?', roman: 'Lift kaam nahi kar rahi hai, kya aap neeche aa sakte hain?' },
      kn: { text: 'ಲಿಫ್ಟ್ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ, ದಯವಿಟ್ಟು ಕೆಳಗೆ ಬರಬಹುದೇ?', roman: 'Lift kelasa maaduttilla, dayavittu kelage barabahude?' },
      ta: { text: 'லிஃப்ட் வேலை செய்யவில்லை, தயவுசெய்து கீழே வர முடியுமா?', roman: 'Lift velai seiyavillai, thayavuseithu keezhe vara mudiyuma?' },
      te: { text: 'లిఫ్ట్ పని చేయడం లేదు, దయచేసి కిందికి రాగలరా?', roman: 'Lift pani cheyadam ledu, dayachesi kindiki raagalara?' },
      ml: { text: 'ലിഫ്റ്റ് പ്രവർത്തിക്കുന്നില്ല, ദയവായി താഴേക്ക് വരാൻ കഴിയുമോ?', roman: 'Lift pravarthikkunnilla, dayavaayi thaazhekku varaan kazhiyumo?' }
    }
  },
  {
    id: 'security_stopped_me',
    patterns: [
      /(?:security|guard).*(?:roka|rok|allow nahi|nahi jaane|stopped|entry)/i,
      /अंदर जाने नहीं दे रहे/i
    ],
    outputs: {
      en: { text: 'Security is asking for approval at the gate. Please confirm my entry.', roman: 'Security is asking for approval at the gate. Please confirm my entry.' },
      hi: { text: 'सिक्योरिटी गार्ड गेट पर रोक रहे हैं, कृपया अंदर आने की अनुमति दें।', roman: 'Security guard gate par rok rahe hain, kripya andar aane ki anumati dein.' },
      kn: { text: 'ಸೆಕ್ಯೂರಿಟಿ ಗೇಟ್‌ನಲ್ಲಿ ತಡೆಯುತ್ತಿದ್ದಾರೆ, ದಯವಿಟ್ಟು ಅನುಮತಿ ನೀಡಿ.', roman: 'Security gate-nalli tadeyuttiddare, dayavittu anumati needi.' },
      ta: { text: 'செக்யூரிட்டி கேட்டில் தடுக்கிறார்கள், தயவுசெய்து அனுமதி அளியுங்கள்.', roman: 'Security gate-il thadukkiraargal, thayavuseithu anumadhi aliyungal.' },
      te: { text: 'సెక్యూరిటీ గేట్ వద్ద ఆపుతున్నారు, దయచేసి అనుమతి ఇవ్వండి.', roman: 'Security gate vadda aaputunnaru, dayachesi anumati ivvandi.' },
      ml: { text: 'സെക്യൂരിറ്റി ഗേറ്റിൽ തടയുന്നുണ്ട്, ദയവായി പ്രവേശനാനുമതി നൽകൂ.', roman: 'Security gate-il thadayunnundu, dayavaayi praveshanaanumathi nalkoo.' }
    }
  },
  {
    id: 'arriving_in_minutes',
    patterns: [
      /(\d+)\s*(?:min|mins|minute|minutes|मिनट).*(?:aa raha|coming|baruttiddene|vastunna|varugiren|varunnu)/i,
      /(?:5|2|do|paanch|two|five)\s*(?:min|minute|मिनट)/i
    ],
    outputs: {
      en: { text: 'I will be there in a few minutes.', roman: 'I will be there in a few minutes.' },
      hi: { text: 'मैं कुछ ही मिनटों में वहाँ पहुँच रहा हूँ।', roman: 'Main kuch hi minaton mein wahan pahunch raha hoon.' },
      kn: { text: 'ನಾನು ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ಅಲ್ಲಿಗೆ ಬರುತ್ತಿದ್ದೇನೆ.', roman: 'Naanu kelave nimishagalalli allige baruttiddene.' },
      ta: { text: 'நான் இன்னும் சில நிமிடங்களில் அங்கே வருகிறேன்.', roman: 'Naan innum sila nimidangalil ange varugiren.' },
      te: { text: 'నేను కొద్ది నిమిషాల్లో అక్కడికి వస్తున్నాను.', roman: 'Nenu koddi nimishallo akkadiki vastunnanu.' },
      ml: { text: 'ഞാൻ ഏതാനും മിനിറ്റിനുള്ളിൽ അവിടെ എത്താം.', roman: 'Njaan ethaanum minittinullil avide ethaam.' }
    }
  },
  {
    id: 'otp_only',
    patterns: [/^\s*(?:otp|pin|ओटीपी)?\s*(?:is|hai|:)?\s*\d{4,6}\s*$/i],
    outputs: {
      en: { text: 'The delivery OTP is __OTP__.', roman: 'The delivery OTP is __OTP__.' },
      hi: { text: 'डिलीवरी ओटीपी __OTP__ है।', roman: 'Delivery OTP __OTP__ hai.' },
      kn: { text: 'ಡೆಲಿವರಿ OTP __OTP__ ಆಗಿದೆ.', roman: 'Delivery OTP __OTP__ aagide.' },
      ta: { text: 'டெலிவரி OTP __OTP__.', roman: 'Delivery OTP __OTP__.' },
      te: { text: 'డెలివరీ OTP __OTP__.', roman: 'Delivery OTP __OTP__.' },
      ml: { text: 'ഡെലിവറി OTP __OTP__ ആണ്.', roman: 'Delivery OTP __OTP__ aanu.' }
    }
  },
  {
    id: 'greeting_hello',
    patterns: [
      /^\s*(?:hello|hi|hey|namaste|namaskara|namaskaram|vanakkam|हैलो|नमस्ते|नमस्कार|ಹಲೋ|ನಮಸ್ಕಾರ|ஹலோ|வணக்கம்|హలో|నమస్కారం|ഹലോ|നമസ്കാരം)[।.!\s]*$/i
    ],
    outputs: {
      en: { text: 'Hello! I am your delivery partner.', roman: 'Hello! I am your delivery partner.' },
      hi: { text: 'नमस्ते! मैं आपका डिलीवरी पार्टनर हूँ।', roman: 'Namaste! Main aapka delivery partner hoon.' },
      kn: { text: 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಡೆಲಿವರಿ ಪಾರ್ಟ್ನರ್.', roman: 'Namaskara! Naanu nimma delivery partner.' },
      ta: { text: 'வணக்கம்! நான் உங்கள் டெலிவரி பார்ட்னர்.', roman: 'Vanakkam! Naan ungal delivery partner.' },
      te: { text: 'నమస్కారం! నేను మీ డెలివరీ పార్ట్‌నర్.', roman: 'Namaskaram! Nenu mee delivery partner.' },
      ml: { text: 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ ഡെലിവറി പാർട്ണർ ആണ്.', roman: 'Namaskaram! Njaan ningalude delivery partner aanu.' }
    }
  },
  {
    id: 'thank_you_delivered',
    patterns: [
      /\b(?:thank|thanks|dhanyavaad|dhanyawad|shukriya|nandri|dhanyavadalu|nanni)\b/i
    ],
    outputs: {
      en: { text: 'Thank you! Have a great day.', roman: 'Thank you! Have a great day.' },
      hi: { text: 'धन्यवाद! आपका दिन शुभ हो।', roman: 'Dhanyavaad! Aapka din shubh ho.' },
      kn: { text: 'ಧನ್ಯವಾದಗಳು! ಶುಭ ದಿನವಾಗಲಿ.', roman: 'Dhanyavaadagalu! Shubha dinavaagali.' },
      ta: { text: 'நன்றி! இனிய நாளாக அமையட்டும்.', roman: 'Nandri! Iniya naalaaga amaiyattum.' },
      te: { text: 'ధన్యవాదాలు! మీ రోజు శుభప్రదంగా ఉండాలి.', roman: 'Dhanyavaadaalu! Mee roju shubhapradanga undaali.' },
      ml: { text: 'നന്ദി! നല്ലൊരു ദിവസം ആശംസിക്കുന്നു.', roman: 'Nandi! Nalloru divasam aashamsikkunnu.' }
    }
  }
];

const LOCALIZED_ENTITY_WORDS = {
  en: { main: 'Main', back: 'Back', gate: 'Gate', flat: 'Flat', block: 'Block', tower: 'Tower' },
  hi: { main: 'मेन', back: 'बैक', gate: 'गेट', flat: 'फ्लैट', block: 'ब्लॉक', tower: 'टावर' },
  kn: { main: 'ಮುಖ್ಯ', back: 'ಬ್ಯಾಕ್', gate: 'ಗೇಟ್', flat: 'ಫ್ಲಾಟ್', block: 'ಬ್ಲಾಕ್', tower: 'ಟವರ್' },
  ta: { main: 'மெயின்', back: 'பேக்', gate: 'கேட்', flat: 'ஃபிளாட்', block: 'பிளாக்', tower: 'டவர்' },
  te: { main: 'మెయిన్', back: 'బ్యాక్', gate: 'గేట్', flat: 'ఫ్లాట్', block: 'బ్లాక్', tower: 'టవర్' },
  ml: { main: 'മെയിൻ', back: 'ബാക്ക്', gate: 'ഗേറ്റ്', flat: 'ഫ്ലാറ്റ്', block: 'ബ്ലോക്ക്', tower: 'ടവർ' }
};

function localizeEntityForTarget(val, targetLang) {
  const dict = LOCALIZED_ENTITY_WORDS[targetLang] || LOCALIZED_ENTITY_WORDS.en;
  // Normalize known Indic/English entity keywords into targetLang so two scripts never mix
  let out = val
    .replace(/(?:ಮುಖ್ಯ|ಮೇನ್|मुख्य|मेन|மெயின்|మెయిన్|മെയിൻ|\bmain\b)/gi, dict.main)
    .replace(/(?:ಬ್ಯಾಕ್|पीछे|बैक|பேக்|బ్యాక్|ബാക്ക്|\bback\b)/gi, dict.back)
    .replace(/(?:ಗೇಟ್|गेट|கேட்|గేట్|ഗേറ്റ്|\bgate\b)/gi, dict.gate)
    .replace(/(?:ಫ್ಲಾಟ್|फ्लैट|ஃபிளாட்|ఫ్లాట్|ഫ്ലാറ്റ്|\bflat\b)/gi, dict.flat)
    .replace(/(?:ಬ್ಲಾಕ್|ब्लॉक|பிளாக்|బ్లాక్|ബ്ലോക്ക്|\bblock\b)/gi, dict.block)
    .replace(/(?:ಟವರ್|टावर|டவர்|టవర్|ടവർ|\btower\b)/gi, dict.tower)
    .replace(/\s+/g, ' ')
    .trim();

  // If any foreign Indic script character still remains when target is another language, drop non-target Indic chars
  if (targetLang !== 'en') {
    const targetRe = TARGET_SCRIPT_REGEX[targetLang];
    const hasForeignIndic = Object.entries(TARGET_SCRIPT_REGEX).some(
      ([code, re]) => code !== targetLang && re.test(out)
    );
    if (hasForeignIndic) {
      const codeOnly = out.match(/[A-Za-z0-9-]+/g)?.join(' ').trim();
      return codeOnly || '';
    }
    if (targetRe && !targetRe.test(out) && /[^\u0000-\u007F]/.test(out)) {
      return '';
    }
  }
  return out;
}

function appendEntitySummary(baseText, entities, targetLang) {
  const details = [];
  const candidates = [
    ...entities.gates,
    ...entities.towers,
    ...entities.flats,
    ...entities.otps
  ];

  for (const rawItem of candidates) {
    const localized = localizeEntityForTarget(rawItem, targetLang);
    if (!localized) continue;
    const digits = localized.match(/\d{2,6}/)?.[0];
    const alreadyInText =
      baseText.toLowerCase().includes(localized.toLowerCase()) ||
      (digits && baseText.includes(digits));
    if (!alreadyInText && !details.includes(localized)) {
      details.push(localized);
    }
  }

  if (details.length === 0) return baseText;

  const prefixByLang = {
    en: 'Details',
    hi: 'विवरण',
    kn: 'ವಿವರ',
    ta: 'விவரம்',
    te: 'వివరాలు',
    ml: 'വിവരങ്ങൾ'
  };
  return `${baseText} (${prefixByLang[targetLang] || 'Details'}: ${details.join(', ')})`;
}

/**
 * Lock ONLY ASCII alphanumeric codes/numbers (e.g. "OTP 4829", "Gate 2", "304")
 * so non-ASCII regional words (e.g. "ಬ್ಯಾಕ್ ಗೇಟ್", "ಫ್ಲಾಟ್") are translated cleanly
 * instead of leaking source script into the target sentence.
 */
function lockEntities(text, entities) {
  const tokens = [];
  let masked = text;
  const allVals = [
    ...entities.otps,
    ...entities.flats,
    ...entities.towers,
    ...entities.gates,
    ...entities.floors
  ];

  allVals.forEach((val, idx) => {
    // Only lock pure-ASCII entities (e.g. "Gate 2", "Tower B", "OTP 4829");
    // for Indic-script entities like "ಬ್ಯಾಕ್ ಗೇಟ್" or "ಫ್ಲಾಟ್ 304", let translator convert the word!
    if (!/^[\u0000-\u007F]+$/.test(val)) {
      return;
    }
    const token = `XENT${idx}X`;
    const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    if (re.test(masked)) {
      masked = masked.replace(re, token);
      tokens.push({ token, val });
    }
  });
  return { masked, tokens };
}

function unlockEntities(text, tokens) {
  let restored = text;
  for (const { token, val } of tokens) {
    restored = restored.replace(new RegExp(token, 'gi'), val);
  }
  return restored;
}

/**
 * Tier 1: Optional Gemini / OpenAI translation when API key is configured
 */
async function translateWithLLM({ text, sourceLang, targetLang, entities }) {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return null;

  const srcName = getLanguage(sourceLang).name;
  const tgtName = getLanguage(targetLang).name;

  const prompt = [
    `Translate this Indian food-delivery voice message from ${srcName} (may include Hinglish or regional code-mixing) to natural spoken ${tgtName}.`,
    `Preserve exact gate numbers, flat numbers, block/tower names, and OTP codes verbatim.`,
    `Return ONLY valid JSON: {"translatedText":"...","translatedRoman":"Romanized pronunciation in Latin letters"}`,
    `Message: ${JSON.stringify(text)}`
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
        }),
        signal: controller.signal
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.translatedText) {
      return {
        translatedText: parsed.translatedText,
        translatedRoman: parsed.translatedRoman || parsed.translatedText,
        provider: 'gemini-llm'
      };
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
  return null;
}

const TARGET_SCRIPT_REGEX = {
  hi: /[\u0900-\u097F]/,
  kn: /[\u0C80-\u0CFF]/,
  ta: /[\u0B80-\u0BFF]/,
  te: /[\u0C00-\u0C7F]/,
  ml: /[\u0D00-\u0D7F]/
};

async function fetchWithTimeout(url, options = {}, timeoutMs = 2200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tier 2: Free HTTPS translation fallback with strict entity-locking (works online with zero keys)
 */
async function translateWithWeb({ text, sourceLang, targetLang, entities }) {
  if (process.env.BOLOBRIDGE_OFFLINE_ONLY === '1') return null;

  // Let deterministic greeting intent handle simple greetings cleanly without noisy web TMs
  if (
    /^\s*(?:hello|hi|hey|namaste|namaskara|namaskaram|vanakkam|हैलो|नमस्ते|नमस्कार|ಹಲೋ|ನಮಸ್ಕಾರ|ஹலோ|வணக்கம்|హలో|నమస్కారం|ഹലോ|നമസ്കാരം)[।.!\s]*$/i.test(
      text
    )
  ) {
    return null;
  }

  const { masked, tokens } = lockEntities(text, entities);

  // If speaker's STT produced Latin/Hinglish while sourceLang is Indic (e.g. hi), use auto-detect
  const isAsciiOnly = /^[\u0000-\u007F]+$/.test(masked);
  const effectiveSource = sourceLang !== 'en' && isAsciiOnly ? 'auto' : sourceLang;

  // 1) Google Chrome-extension translate endpoint (fast & reliable from cloud hosts)
  try {
    const c5Url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(
      effectiveSource
    )}&tl=${encodeURIComponent(targetLang)}&q=${encodeURIComponent(masked)}`;
    const c5Res = await fetchWithTimeout(
      c5Url,
      { headers: { 'User-Agent': 'Mozilla/5.0' } },
      2400
    );
    if (c5Res.ok) {
      const c5Data = await c5Res.json();
      const c5Text = Array.isArray(c5Data)
        ? c5Data
            .map((item) => (typeof item === 'string' ? item : Array.isArray(item) ? item[0] : ''))
            .filter(Boolean)
            .join(' ')
        : null;
      if (typeof c5Text === 'string' && c5Text.trim()) {
        const unlocked = unlockEntities(c5Text.trim(), tokens);
        const hasSourceLeak =
          sourceLang !== targetLang &&
          sourceLang !== 'en' &&
          TARGET_SCRIPT_REGEX[sourceLang]?.test(unlocked);
        if (!hasSourceLeak && (targetLang === 'en' || TARGET_SCRIPT_REGEX[targetLang]?.test(unlocked))) {
          return {
            translatedText: unlocked,
            translatedRoman: null,
            provider: 'live-web-translate-c5'
          };
        }
      }
    }
  } catch {
    // Try secondary Google endpoint
  }

  // 2) Google gtx endpoint (includes transliteration)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      effectiveSource
    )}&tl=${encodeURIComponent(targetLang)}&dt=t&dt=rm&q=${encodeURIComponent(masked)}`;
    const res = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'Mozilla/5.0' } },
      2400
    );
    if (res.ok) {
      const data = await res.json();
      const chunks = Array.isArray(data?.[0]) ? data[0] : [];
      const translatedRaw = chunks
        .map((c) => (Array.isArray(c) && typeof c[0] === 'string' ? c[0] : ''))
        .join('')
        .trim();

      if (translatedRaw) {
        const translatedText = unlockEntities(translatedRaw, tokens);
        const romanParts = chunks
          .map((c) => (Array.isArray(c) && typeof c[2] === 'string' ? c[2] : ''))
          .filter(Boolean)
          .join(' ')
          .trim();

        if (targetLang === 'en' || TARGET_SCRIPT_REGEX[targetLang]?.test(translatedText)) {
          return {
            translatedText,
            translatedRoman: romanParts ? unlockEntities(romanParts, tokens) : null,
            provider: 'live-web-translate'
          };
        }
      }
    }
  } catch {
    // Try MyMemory fallback
  }

  // 3) MyMemory fallback - reject if it echoes untranslated Latin text when target is Indic
  try {
    const mmSource = effectiveSource === 'auto' ? 'en' : effectiveSource;
    if (mmSource !== targetLang) {
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        masked
      )}&langpair=${encodeURIComponent(`${mmSource}|${targetLang}`)}`;
      const mmRes = await fetchWithTimeout(mmUrl, {}, 2400);
      if (mmRes.ok) {
        const mmData = await mmRes.json();
        const mmText = mmData?.responseData?.translatedText;
        if (mmText && typeof mmText === 'string' && !/MYMEMORY WARNING/i.test(mmText)) {
          const unlocked = unlockEntities(mmText.trim(), tokens);
          if (targetLang === 'en' || TARGET_SCRIPT_REGEX[targetLang]?.test(unlocked)) {
            return {
              translatedText: unlocked,
              translatedRoman: null,
              provider: 'mymemory-web-translate'
            };
          }
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Tier 3: Deterministic Offline Indian Delivery NLU + Compositional Translator
 */
export function translateOffline({ text, sourceLang, targetLang, entities }) {
  if (sourceLang === targetLang) {
    return {
      translatedText: text,
      translatedRoman: text,
      provider: 'same-language'
    };
  }

  for (const intent of DELIVERY_INTENTS) {
    if (intent.patterns.some((p) => p.test(text))) {
      const target = intent.outputs[targetLang] || intent.outputs.en;
      let outText = target.text;
      let outRoman = target.roman;

      if (intent.id === 'otp_only') {
        const otpMatch = text.match(/\b(\d{4,6})\b/);
        const otpVal = otpMatch ? otpMatch[1] : '____';
        outText = outText.replace('__OTP__', otpVal);
        outRoman = outRoman.replace('__OTP__', otpVal);
      } else {
        outText = appendEntitySummary(outText, entities, targetLang);
        outRoman = appendEntitySummary(outRoman, entities, 'en');
      }

      return {
        translatedText: outText,
        translatedRoman: outRoman,
        provider: 'offline-delivery-nlu'
      };
    }
  }

  // Word/clause-level fallback for Hinglish/English delivery phrases + preserved entities
  const entityDetails = [
    ...entities.gates,
    ...entities.towers,
    ...entities.flats,
    ...entities.floors,
    ...entities.otps,
    ...entities.landmarks
  ];

  const fallbackPrefix = {
    en: 'Delivery message',
    hi: 'डिलीवरी संदेश',
    kn: 'ಡೆಲಿವರಿ ಸಂದೇಶ',
    ta: 'டெலிவரி செய்தி',
    te: 'డెలివరీ సందేశం',
    ml: 'ഡെലിവറി സന്ദേശം'
  };

  if (entityDetails.length > 0) {
    const summaryText = `${fallbackPrefix[targetLang] || 'Message'}: ${entityDetails.join(' • ')}`;
    return {
      translatedText: summaryText,
      translatedRoman: `Details: ${entityDetails.join(' • ')}`,
      provider: 'offline-entity-bridge'
    };
  }

  return {
    translatedText: text,
    translatedRoman: text,
    provider: 'passthrough-fallback'
  };
}

/**
 * Full voice processing & translation pipeline:
 * 1. Clean traffic/filler noise
 * 2. Extract critical delivery entities (Gate, Flat, Tower, Floor, OTP)
 * 3. Evaluate clarity/confidence (ask to repeat/confirm if noisy or ambiguous)
 * 4. Translate via Tier 0 (shortcuts) -> Tier 1 (LLM) -> Tier 2 (Live Web) -> Tier 3 (Offline NLU)
 */
export async function processAndTranslate({
  rawText,
  sourceLang = 'hi',
  targetLang = 'kn',
  confidence = 0.92,
  noiseLevel = 'quiet',
  forceConfirm = false,
  skipConfirm = false
}) {
  const cleanedText = cleanTranscript(rawText);
  const entities = extractEntities(cleanedText);
  const clarity = skipConfirm
    ? { needsConfirmation: false, severity: 'clear', reason: null, promptLocal: null, promptEn: null, hasCriticalEntity: false }
    : evaluateClarity({
        rawText,
        cleanedText,
        confidence,
        noiseLevel,
        entities,
        sourceLang,
        forceConfirm
      });

  // Always compute translation preview even if confirmation is requested so the user can verify!
  let translation = matchShortcut(cleanedText, sourceLang, targetLang);

  if (!translation && sourceLang === targetLang) {
    translation = {
      translatedText: cleanedText,
      translatedRoman: cleanedText,
      provider: 'same-language'
    };
  }

  if (!translation) {
    translation = await translateWithLLM({ text: cleanedText, sourceLang, targetLang, entities });
  }

  if (!translation) {
    translation = await translateWithWeb({ text: cleanedText, sourceLang, targetLang, entities });
  }

  if (!translation) {
    translation = translateOffline({ text: cleanedText, sourceLang, targetLang, entities });
  }

  return {
    rawText,
    cleanedText,
    sourceLang,
    targetLang,
    confidence,
    noiseLevel,
    entities,
    clarity,
    translatedText: translation.translatedText,
    translatedRoman: translation.translatedRoman,
    provider: translation.provider,
    matchedShortcutId: translation.matchedShortcutId || null
  };
}
