import type { LanguageCode } from '../types';

export const INTEREST_CATEGORIES = [
  'Technology',
  'AI',
  'Science',
  'Electronics',
  'Robotics',
  'Art',
  'Design',
  'Music',
  'Photography',
  'Literature',
  'Astronomy',
  'Nature',
  'Entrepreneurship',
  'Business',
  'Crafts',
  'Sports',
  'Travel',
  'Education',
] as const;

export const INDIAN_CITIES = [
  'All India',
  'Kochi',
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Chennai',
  'Hyderabad',
  'Pune',
  'Kolkata',
  'Thiruvananthapuram',
] as const;

export const COVER_PRESETS = [
  { label: 'Origami Courtyard (Kochi)', src: './images/origami-kochi.jpg' },
  { label: 'Spiti Night Sky', src: './images/astrophotography-spiti.jpg' },
  { label: 'Maker Workbench', src: './images/robotics-workbench.jpg' },
  { label: 'Air Quality Node', src: './images/air-quality-sensor.jpg' },
  { label: 'Field Agri-Rover', src: './images/agri-robot.jpg' },
  { label: 'Acoustic Music Studio', src: './images/music-vinyl-session.jpg' },
  { label: 'Mylapore Street Geometry', src: './images/street-photo-chennai.jpg' },
  { label: 'Stoneware Pottery Wheel', src: './images/pottery-ceramics-pune.jpg' },
] as const;

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
];

// Lightweight UI copy preview demonstrating multilingual-readiness across nav & taglines
export const UI_COPY: Record<
  LanguageCode,
  {
    tagline: string;
    home: string;
    discover: string;
    create: string;
    communities: string;
    profile: string;
    searchPlaceholder: string;
  }
> = {
  en: {
    tagline: 'Discover. Connect. Create. Experience.',
    home: 'Home',
    discover: 'Discover',
    create: 'Create',
    communities: 'Communities',
    profile: 'Profile',
    searchPlaceholder: 'Search people, communities, projects, events…',
  },
  hi: {
    tagline: 'खोजें। जुड़ें। बनाएँ। अनुभव करें।',
    home: 'होम',
    discover: 'खोजें',
    create: 'बनाएँ',
    communities: 'समुदाय',
    profile: 'प्रोफ़ाइल',
    searchPlaceholder: 'लोग, समुदाय, प्रोजेक्ट, अनुभव खोजें…',
  },
  ml: {
    tagline: 'കണ്ടെത്തുക. ബന്ധപ്പെടുക. സൃഷ്ടിക്കുക. അനുഭവിക്കുക.',
    home: 'ഹോം',
    discover: 'കണ്ടെത്തുക',
    create: 'സൃഷ്ടിക്കുക',
    communities: 'കൂട്ടായ്മകൾ',
    profile: 'പ്രൊഫൈൽ',
    searchPlaceholder: 'ആളുകൾ, കൂട്ടായ്മകൾ, പ്രോജക്റ്റുകൾ തിരയുക…',
  },
  ta: {
    tagline: 'கண்டறியுங்கள். இணையுங்கள். உருவாக்குங்கள். அனுபவியுங்கள்.',
    home: 'முகப்பு',
    discover: 'கண்டறி',
    create: 'உருவாக்கு',
    communities: 'சமூகங்கள்',
    profile: 'சுயவிவரம்',
    searchPlaceholder: 'மக்கள், சமூகங்கள், திட்டங்கள் தேடுக…',
  },
  kn: {
    tagline: 'ಅನ್ವೇಷಿಸಿ. ಸಂಪರ್ಕಿಸಿ. ಸೃಷ್ಟಿಸಿ. ಅನುಭವಿಸಿ.',
    home: 'ಮುಖಪುಟ',
    discover: 'ಅನ್ವೇಷಿಸಿ',
    create: 'ಸೃಷ್ಟಿಸಿ',
    communities: 'ಸಮುದಾಯಗಳು',
    profile: 'ಪ್ರೊಫೈಲ್',
    searchPlaceholder: 'ಜನರು, ಸಮುದಾಯಗಳು, ಯೋಜನೆಗಳು ಹುಡುಕಿ…',
  },
  bn: {
    tagline: 'খুঁজুন। যুক্ত হোন। গড়ুন। অভিজ্ঞতা নিন।',
    home: 'হোম',
    discover: 'আবিষ্কার',
    create: 'তৈরি করুন',
    communities: 'কমিউনিটি',
    profile: 'প্রোফাইল',
    searchPlaceholder: 'মানুষ, কমিউনিটি, প্রোজেক্ট খুঁজুন…',
  },
  mr: {
    tagline: 'शोधा. जोडा. तयार करा. अनुभवा.',
    home: 'होम',
    discover: 'शोधा',
    create: 'तयार करा',
    communities: 'समुदाय',
    profile: 'प्रोफाइल',
    searchPlaceholder: 'लोक, समुदाय, प्रकल्प शोधा…',
  },
  te: {
    tagline: 'కనుగొనండి. కనెక్ట్ అవ్వండి. సృష్టించండి. అనుభవించండి.',
    home: 'హోమ్',
    discover: 'అన్వేషించండి',
    create: 'సృష్టించండి',
    communities: 'సమాజాలు',
    profile: 'ప్రొఫైల్',
    searchPlaceholder: 'వ్యక్తులు, సమాజాలు, ప్రాజెక్టులు వెతకండి…',
  },
};

export const TRENDING_INTERESTS = [
  { name: 'Origami & Paper Craft', growth: '+42% this week', count: 1480 },
  { name: 'Citizen Weather Tech', growth: '+36% this week', count: 960 },
  { name: 'Astrophotography', growth: '+29% this week', count: 2140 },
  { name: 'Agri-Robotics', growth: '+51% this week', count: 780 },
  { name: 'Regional Indie Music', growth: '+24% this week', count: 1890 },
  { name: 'Street Architecture', growth: '+19% this week', count: 1620 },
  { name: 'Wheel Pottery', growth: '+33% this week', count: 1120 },
  { name: 'Local Ecology', growth: '+27% this week', count: 1340 },
];

export const COMMON_SKILLS = [
  'Embedded Systems',
  'ESP32',
  'Python',
  'PCB Design',
  '3D Printing',
  'Paper Folding',
  'Workshop Facilitation',
  'Industrial Design',
  'Photography',
  'Astrophotography',
  'UI/UX Design',
  'Sound Synthesis',
  'Ceramics',
  'Field Research',
  'Data Visualization',
  'Mechanical Engineering',
  'Community Building',
  'Storytelling',
  'Botany',
  'Tamil / Malayalam Copy',
];

export const formatInr = (amount: number): string => {
  if (amount <= 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};
