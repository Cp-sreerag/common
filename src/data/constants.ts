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

export const formatInr = (amount: number): string => {
  if (amount <= 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};
