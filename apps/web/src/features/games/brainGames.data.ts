export type BrainGameCategory = 'Memory' | 'Mathematics' | 'Logic' | 'Focus' | 'Reflexes';

export interface BrainGameRecommendation {
  id: string;
  name: string;
  category: BrainGameCategory;
  description: string;
  skills: string[];
  playUrl: string;
  storeUrl: string;
  storeName: string;
  alternativeStoreUrl?: string;
  alternativeStoreName?: string;
  extensionNote: string;
  accentBg: string;
  accentText: string;
}

export const BRAIN_GAME_CATEGORIES: BrainGameCategory[] = [
  'Memory',
  'Mathematics',
  'Logic',
  'Focus',
  'Reflexes',
];

export const BRAIN_GAMES: BrainGameRecommendation[] = [
  {
    id: 'mega-match-memory',
    name: 'Mega Match Memory Game',
    category: 'Memory',
    description:
      'A memory-training puzzle where students find matching pairs and improve visual memory, concentration and pattern recognition.',
    skills: ['Memory', 'Focus', 'Pattern Recognition'],
    playUrl:
      'https://microsoftedge.microsoft.com/addons/detail/mega-match-memory-game/jkjeajfmffefodcdkfaemdlmncmlkeba',
    storeUrl:
      'https://microsoftedge.microsoft.com/addons/detail/mega-match-memory-game/jkjeajfmffefodcdkfaemdlmncmlkeba',
    storeName: 'Microsoft Edge Add-ons',
    alternativeStoreUrl:
      'https://chromewebstore.google.com/detail/mega-match-memory-game/pjnjjcojikandimfjmpanbgmaifcjhcd',
    alternativeStoreName: 'Chrome Web Store',
    extensionNote:
      'External browser extension listing (optional to install; Focusly does not track in-game scores).',
    accentBg: 'from-[#E6F4EA] to-[#D2ECE0]',
    accentText: '#14532D',
  },
  {
    id: 'breakcove-arcade',
    name: 'Breakcove – Office Break Arcade',
    category: 'Reflexes',
    description:
      'A collection of short brain-training games, including Math Dash, Pair Up, Echo Pattern, Reflex Test and Four in a Row.',
    skills: [
      'Mental Mathematics',
      'Memory',
      'Reaction Speed',
      'Logical Reasoning',
      'Concentration',
    ],
    playUrl: 'https://microsoftedge.microsoft.com/addons/detail/jkeighfmbkffdnajbnlafkdkodepjdjh',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/detail/jkeighfmbkffdnajbnlafkdkodepjdjh',
    storeName: 'Microsoft Edge Add-ons',
    extensionNote:
      'External browser extension listing (optional to install; Focusly does not track in-game scores).',
    accentBg: 'from-[#FFEDD5] to-[#FED7AA]',
    accentText: '#7C2D12',
  },
  {
    id: 'crossmath-challenge',
    name: 'Crossmath Challenge',
    category: 'Mathematics',
    description:
      'A mathematical crossword puzzle where students arrange numbers and mathematical operators to complete equations horizontally and vertically.',
    skills: ['Arithmetic', 'Numerical Reasoning', 'Problem-Solving'],
    playUrl: 'https://microsoftedge.microsoft.com/addons/search/Crossmath%20Challenge%20Game',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/search/Crossmath%20Challenge%20Game',
    storeName: 'Microsoft Edge Add-ons',
    extensionNote:
      'External browser extension search listing (optional to install; Focusly does not track in-game scores).',
    accentBg: 'from-[#E0F2FE] to-[#BAE6FD]',
    accentText: '#0C4A6E',
  },
  {
    id: 'daily-brain-test',
    name: 'Daily Brain Test Games',
    category: 'Focus',
    description: 'A collection of daily brain-training puzzles and mental challenges.',
    skills: ['Mental Sharpness', 'Logical Thinking', 'Reasoning'],
    playUrl: 'https://microsoftedge.microsoft.com/addons/search/Daily%20Brain%20Test%20Games',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/search/Daily%20Brain%20Test%20Games',
    storeName: 'Microsoft Edge Add-ons',
    extensionNote:
      'External browser extension search listing (optional to install; Focusly does not track in-game scores).',
    accentBg: 'from-[#F3E8FF] to-[#E9D5FF]',
    accentText: '#4C1D95',
  },
  {
    id: 'game-2048',
    name: '2048',
    category: 'Logic',
    description:
      'A number-combination puzzle where students merge matching tiles to reach higher numbers.',
    skills: ['Strategic Planning', 'Numerical Patterns', 'Logical Thinking'],
    playUrl: 'https://microsoftedge.microsoft.com/addons/collections/gaming_extensions',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/collections/gaming_extensions',
    storeName: 'Microsoft Edge Add-ons',
    extensionNote:
      'External browser extension collection (optional to install; Focusly does not track in-game scores).',
    accentBg: 'from-[#FEF3C7] to-[#FDE68A]',
    accentText: '#78350F',
  },
];
