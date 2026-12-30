/** Trivia helpers (§§23-30). */

export type TriviaQuestion = {
  id: string;
  question: string;
  choices: string[];
  answerIndex: number;
  category: string;
};

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  { id: 'q1', question: 'What is the capital of the Philippines?', choices: ['Manila', 'Cebu', 'Davao', 'Quezon City'], answerIndex: 0, category: 'geography' },
  { id: 'q2', question: 'Which fruit is known as the king of fruits?', choices: ['Mango', 'Durian', 'Banana', 'Pineapple'], answerIndex: 1, category: 'food' },
  { id: 'q3', question: 'What is the Filipino word for "thank you"?', choices: ['Salamat', 'Kumusta', 'Paalam', 'Mabuhay'], answerIndex: 0, category: 'language' },
];

export function questionById(id: string): TriviaQuestion | undefined {
  return TRIVIA_QUESTIONS.find((q) => q.id === id);
}

export function isCorrect(q: TriviaQuestion, choiceIndex: number): boolean {
  return q.answerIndex === choiceIndex;
}

export function scoreAnswers(answers: { questionId: string; choiceIndex: number }[]): { correct: number; total: number; points: number } {
  let correct = 0;
  for (const a of answers) {
    const q = questionById(a.questionId);
    if (q && isCorrect(q, a.choiceIndex)) correct++;
  }
  return { correct, total: answers.length, points: correct * 10 };
}
