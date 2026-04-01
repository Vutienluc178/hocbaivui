export interface Card {
  id: number;
  front: string;
  back: string;
}

export interface Stats {
  easy: number;
  medium: number;
  hard: number;
  totalReviewed: number;
}

export interface SavedCode {
  code: string;
  name: string;
}

export type StudyMode = 'normal' | 'spaced';
export type Screen = 'setup' | 'loading' | 'study' | 'summary';
export type Rating = 'easy' | 'medium' | 'hard';
