/**
 * Feature 19: Explainable AI Health Assistant (Multilingual: EN / HI / MR)
 * Includes simple medical glossary, doctor-question preparation, and instant 108 emergency safety bypass.
 */

const { checkEmergencySymptoms } = require('./safetyEngine');

const GLOSSARY = [
  {
    term: 'ECG (Electrocardiogram)',
    en: 'A quick, painless test that records the electrical rhythm of your heart using small stickers on your chest.',
    hi: 'यह एक आसान और दर्द-रहित जांच है जो आपके दिल की धड़कन की विद्युत गति को रिकॉर्ड करती है।',
    mr: 'ही एक सोपी व वेदनारहित चाचणी आहे जी तुमच्या हृदयाच्या ठोक्यांची विद्युत लय मोजते.',
  },
  {
    term: 'Systolic & Diastolic BP',
    en: 'Blood pressure has two numbers. The top (systolic) is pressure when the heart pumps; the bottom (diastolic) is when it rests. Under 120/80 mmHg is generally normal.',
    hi: 'रक्तचाप के दो अंक होते हैं। ऊपर का अंक (सिस्टोलिक) दिल के पंप करने पर और नीचे का (डायस्टोलिक) आराम करने पर दबाव दिखाता है। 120/80 mmHg से कम सामान्य माना जाता है।',
    mr: 'रक्तदाबाचे दोन आकडे असतात. वरचा (सिस्टोलिक) हृदय पंप करताना आणि खालचा (डायस्टोलिक) विश्रांतीच्या वेळी दाब दर्शवतो. 120/80 mmHg पेक्षा कमी साधारणपणे नॉर्मल मानला जातो.',
  },
  {
    term: 'LDL / HDL Cholesterol',
    en: 'LDL is called "bad" cholesterol because extra amounts can narrow arteries. HDL is "good" cholesterol because it helps clear extra fat from the blood.',
    hi: 'LDL को "खराब" कोलेस्ट्रॉल कहते हैं क्योंकि यह धमनियों को संकरा कर सकता है। HDL "अच्छा" कोलेस्ट्रॉल है जो खून से अतिरिक्त चर्बी हटाता है।',
    mr: 'LDL ला "वाईट" कोलेस्ट्रॉल म्हणतात कारण ते रक्तवाहिन्या अरुंद करू शकते. HDL "चांगले" कोलेस्ट्रॉल आहे जे रक्तातील अतिरिक्त चरबी कमी करण्यास मदत करते.',
  },
  {
    term: 'Echo (Echocardiogram)',
    en: 'An ultrasound scan of the heart that shows how well the heart valves and muscles are pumping blood.',
    hi: 'यह दिल का अल्ट्रासाउंड स्कैन है जो दिखाता है कि दिल के वाल्व और मांसपेशियां कितना ठीक से खून पंप कर रही हैं।',
    mr: 'हा हृदयाचा अल्ट्रासाऊंड स्कॅन आहे जो हृदयाचे व्हॉल्व आणि स्नायू किती चांगल्या प्रकारे रक्त पंप करतात हे दाखवतो.',
  },
  {
    term: 'HbA1c / Fasting Sugar',
    en: 'Measures average blood sugar over 2–3 months (HbA1c) or morning sugar before eating (fasting). Good sugar control helps protect heart vessels.',
    hi: 'HbA1c पिछले 2–3 महीने की औसत शुगर बताता है और फास्टिंग शुगर सुबह खाली पेट की शुगर होती है। शुगर नियंत्रण दिल की नसों को सुरक्षित रखता है।',
    mr: 'HbA1c मागील 2–3 महिन्यांची सरासरी साखर दाखवतो तर फास्टिंग शुगर सकाळी उपाशीपोटी मोजली जाते. साखरेवर नियंत्रण हृदयाच्या रक्तवाहिन्या सुरक्षित ठेवते.',
  },
  {
    term: 'Hypertension',
    en: 'Long-term high blood pressure (often 140/90 mmHg or above). It may have no symptoms, so regular checking matters.',
    hi: 'लंबे समय तक रहने वाला उच्च रक्तचाप (अक्सर 140/90 या अधिक)। कई बार इसके कोई लक्षण नहीं दिखते, इसलिए नियमित जांच जरूरी है।',
    mr: 'दीर्घकाळ राहणारा उच्च रक्तदाब (अनेकदा 140/90 किंवा जास्त). याची अनेकदा लक्षणे दिसत नाहीत, म्हणून नियमित तपासणी महत्त्वाची आहे.',
  },
];

function answerHealthQuery(question = '', lang = 'en', patientContext = null) {
  const emergency = checkEmergencySymptoms(question);
  if (emergency.isEmergency) {
    const localized = emergency.messages[lang] || emergency.messages.en;
    return {
      isEmergency: true,
      emergency,
      answer: `⚠️ ${localized.title}\n\n${localized.body}`,
      suggestedQuestions: [],
      disclaimer: 'Emergency bypass triggered — do not rely on AI during warning symptoms.',
    };
  }

  const q = question.toLowerCase();
  let answer = '';
  let suggestedQuestions = [];

  if (/cholesterol|ldl|hdl|कोलेस्ट्रॉल|चरबी/.test(q)) {
    answer =
      lang === 'hi'
        ? 'कोलेस्ट्रॉल खून में पाया जाने वाला वसा है। बढ़ा हुआ LDL धमनियों में जमा हो सकता है। कम तेल, तले हुए भोजन से बचाव, रेशेदार आहार (दाल, साग, ओट्स), नियमित पैदल चलना और डॉक्टर की सलाह से दवा इसमें मदद करती है।'
        : lang === 'mr'
        ? 'कोलेस्ट्रॉल ही रक्तातील चरबी आहे. वाढलेले LDL रक्तवाहिन्यांमध्ये साचू शकते. कमी तेलकट व तळलेले पदार्थ टाळणे, भाज्या-डाळी-धान्य खाणे, नियमित चालणे आणि डॉक्टरांच्या सल्ल्याने औषधे घेणे उपयुक्त ठरते.'
        : 'Cholesterol is a fatty substance in your blood. High LDL ("bad") cholesterol can gradually narrow arteries, while HDL ("good") helps clear it. Limiting deep-fried foods, eating more dal/vegetables/whole grains, doctor-approved walking, and following prescribed medicines help keep it in range.';
    suggestedQuestions = [
      'What should my target LDL level be based on my heart risk?',
      'Do I need a repeat lipid profile in 3 or 6 months?',
    ];
  } else if (/bp|blood pressure|रक्तचाप|बीपी|रक्तदाब/.test(q)) {
    answer =
      lang === 'hi'
        ? 'स्वस्थ रक्तचाप आमतौर पर 120/80 mmHg के आसपास रहता है। नमक कम करें (पापड़, अचार, पैकेट फूड कम), रोजाना हल्की सैर करें, तनाव कम रखें और डॉक्टर से पूछे बिना BP की दवा बंद न करें।'
        : lang === 'mr'
        ? 'निरोगी रक्तदाब साधारणपणे 120/80 mmHg च्या आसपास असतो. मीठ कमी करा (पापड, लोणचे, पॅकेटमधील अन्न टाळा), नियमित चाला, ताण कमी करा आणि डॉक्टरांना विचारल्याशिवाय बीपीचे औषध बंद करू नका.'
        : 'Healthy blood pressure is usually below 120/80 mmHg. Helpful daily habits include reducing salt (limiting pickles, papad, packaged snacks), regular gentle walking, managing stress, and never stopping prescribed BP medicine without consulting your cardiologist.';
    suggestedQuestions = [
      'How often should I measure my blood pressure at home?',
      'Should I bring a 7-day BP log to my next visit?',
    ];
  } else if (/scheme|mjpjay|pmjay|ayushman|योजना|आयुष्मान|महात्मा/.test(q)) {
    answer =
      lang === 'hi'
        ? 'महाराष्ट्र में MJPJAY और आयुष्मान भारत PM-JAY मिलकर पात्र परिवारों को प्रति वर्ष ₹5 लाख तक का कैशलेस इलाज कवर देते हैं। आप "सरकारी योजनाएं" टैब में पात्रता की शर्तें और दस्तावेज़ चेकलिस्ट देख सकते हैं। अंतिम स्वीकृति सरकारी पोर्टल/अधिकारियों द्वारा होती है।'
        : lang === 'mr'
        ? 'महाराष्ट्रात MJPJAY व आयुष्मान भारत PM-JAY एकत्रितपणे पात्र कुटुंबांना दरवर्षी ₹5 लाखांपर्यंत कॅशलेस उपचार सहाय्य देतात. "सरकारी योजना" टॅबमध्ये तुम्ही कागदपत्रांची चेकलिस्ट पाहू शकता. अंतिम पात्रता व मंजुरी सरकारी अधिकाऱ्यांकडे असते.'
        : 'Maharashtra’s MJPJAY is delivered together with Ayushman Bharat PM-JAY, with reported coverage up to ₹5 lakh per family per year for eligible families. Open the Schemes tab to check the simple Scheme Readiness document checklist. Final eligibility and approval always remain with official government authorities.';
    suggestedQuestions = [
      'Which documents are missing for my MJPJAY / PM-JAY application?',
      'Does my chosen hospital accept cashless cardiology packages?',
    ];
  } else if (/diet|food|eat|खाना|आहार|जेवण/.test(q)) {
    answer =
      lang === 'hi'
        ? 'दिल के लिए अच्छा भारतीय आहार: मौसमी फल, हरी सब्जियां, दालें, कम नमक, मूंगफली या सरसों का सीमित तेल, भुने चने/बादाम और पर्याप्त पानी। तले हुए नाश्ते, ज़्यादा घी/मक्खन और मीठे पेय से बचें। डॉक्टर द्वारा दिए गए केयर प्लान का पालन करें।'
        : lang === 'mr'
        ? 'हृदयासाठी चांगला भारतीय आहार: हंगामी फळे, हिरव्या भाज्या, डाळी, कमी मीठ, मर्यादित तेल, भाजलेले चणे किंवा मूठभर सुकामेवा आणि पुरेसे पाणी. तळलेले पदार्थ, जास्त तूप आणि गोड पेये टाळा. डॉक्टरांनी दिलेल्या केअर प्लॅनचे पालन करा.'
        : 'A heart-friendly Indian meal pattern focuses on seasonal vegetables, dals, whole grains (jowar, bajra, oats, whole wheat), limited oil & salt, and avoiding deep-fried snacks, excess sugar, and trans fats. Always adjust diet to your cardiologist’s care plan, especially if you have diabetes or kidney concerns.';
    suggestedQuestions = [
      'What low-salt breakfast options suit my health profile?',
      'How much daily walking is safe for me right now?',
    ];
  } else if (/doctor|question|prepare|प्रश्न|डॉक्टर/.test(q)) {
    answer =
      lang === 'hi'
        ? 'कार्डियोलॉजिस्ट से मिलने से पहले ये सवाल तैयार रखें: (1) मेरी रिपोर्ट में कौन सी संख्या सबसे महत्वपूर्ण है? (2) क्या मेरी दवाइयाँ और समय सही हैं? (3) मुझे कौन से लक्षण होने पर तुरंत अस्पताल आना चाहिए? (4) अगला चेक-अप कब करवाना है?'
        : lang === 'mr'
        ? 'हृदयरोगतज्ज्ञांना भेटण्यापूर्वी हे प्रश्न तयार ठेवा: (1) माझ्या अहवालातील कोणता आकडा सर्वात महत्त्वाचा आहे? (2) माझी औषधे आणि वेळा योग्य आहेत का? (3) कोणती लक्षणे दिसल्यास तात्काळ रुग्णालयात यावे? (4) पुढील तपासणी कधी करायची?'
        : 'Here are 4 useful questions to ask your cardiologist: (1) Which value in my latest report needs the most attention? (2) Are my medicine timings and doses right for me? (3) Which warning symptoms mean I should seek urgent care? (4) When should I book my next ECG or blood test?';
    suggestedQuestions = [
      'Can you explain my latest WHO 10-year risk result simply?',
      'Is my current exercise level safe?',
    ];
  } else {
    const bpNote = patientContext?.systolicBP ? ` (Your latest recorded BP is ${patientContext.systolicBP} mmHg.)` : '';
    answer =
      lang === 'hi'
        ? `मैं कार्डियोगार्ड AI सहायक हूँ। मैं दिल की सेहत, ब्लड प्रेशर, कोलेस्ट्रॉल, ECG/Echo रिपोर्ट, आहार, दवाइयों की याद और सरकारी स्वास्थ्य योजनाओं (MJPJAY / PM-JAY) को सरल भाषा में समझाने में मदद कर सकता हूँ। कृपया ध्यान दें: यह जानकारी केवल सहायता के लिए है, डॉक्टर के निदान का विकल्प नहीं है।`
        : lang === 'mr'
        ? `मी कार्डिओगार्ड AI सहाय्यक आहे. मी हृदयाची काळजी, रक्तदाब, कोलेस्ट्रॉल, ECG/Echo अहवाल, आहार आणि सरकारी आरोग्य योजना (MJPJAY / PM-JAY) सोप्या भाषेत समजावतो. लक्षात ठेवा: ही माहिती केवळ मार्गदर्शनासाठी आहे, डॉक्टरांच्या निदानाचा पर्याय नाही.`
        : `I am the CARDIOGUARD AI Health Assistant.${bpNote} I can explain blood pressure, cholesterol, ECG/Echo terms, heart-healthy diet, government schemes (MJPJAY / PM-JAY), and help prepare questions for your cardiologist. Remember: I provide educational decision support and do not replace professional medical advice or diagnosis.`;
    suggestedQuestions = [
      'Explain my blood pressure numbers simply',
      'What is an ECG and why is it done?',
      'Help me prepare questions for my doctor',
      'Which government schemes can help cover heart treatment?',
    ];
  }

  return {
    isEmergency: false,
    answer,
    suggestedQuestions,
    disclaimer:
      lang === 'hi'
        ? 'AI जानकारी केवल शैक्षिक सहायता है — यह चिकित्सा निदान नहीं है।'
        : lang === 'mr'
        ? 'AI माहिती केवळ शैक्षणिक मदतीसाठी आहे — हे वैद्यकीय निदान नाही.'
        : 'AI guidance is educational decision support only — it does not replace a cardiologist’s diagnosis or emergency care (108).',
  };
}

module.exports = { GLOSSARY, answerHealthQuery };
