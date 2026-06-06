/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VocabCard {
  id: string;
  word: string;
  translation: string;
  partOfSpeech: string;
  category: string;
  example?: string;
  exampleTranslation?: string;
  learnedStatus: 'unlearned' | 'practicing' | 'learned';
  forgottenCount: number;
  rememberedCount: number;
  createdAt: string;
}

export interface UserStats {
  totalCards: number;
  learnedCount: number;
  practicingCount: number;
  unlearnedCount: number;
  correctAnswersTotal: number;
  incorrectAnswersTotal: number;
}
