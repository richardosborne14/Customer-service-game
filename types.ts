export enum Role {
  USER = 'user',
  ASSISTANT = 'assistant',
  SYSTEM = 'system',
}

export interface Message {
  role: Role;
  text: string;
  feedback?: Feedback;
}

export interface Feedback {
  register: string;
  politeness: string;
  grammarAndVocab: string;
  improvements: string;
}

export interface GeminiResponse {
  customerResponse: string;
  feedback: Feedback;
  newAngerLevel: number;
}

export interface Scenario {
  company: string;
  customerProblem: string;
  language: string;
  customerLanguageLevel: string;
}

export type ConversationStatus = 'active' | 'success' | 'failed';

export interface SavedConversation {
  id: string;
  title: string;
  timestamp: number;
  messages: Message[];
  angerLevel: number;
  scenario: Scenario;
  status: ConversationStatus;
}