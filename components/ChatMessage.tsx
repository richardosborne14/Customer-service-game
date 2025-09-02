import React from 'react';
import { Message, Role } from '../types';

interface ChatMessageProps {
  message: Message;
  assistantInitial: string;
  onPlayAudio: (text: string) => void;
  isSpeaking: boolean;
}

const UserIcon = () => (
    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
        You
    </div>
);

const AssistantIcon: React.FC<{initial: string}> = ({ initial }) => (
    <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
        {initial}
    </div>
);

const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
    </svg>
);

const SpeakingIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 animate-pulse">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
    </svg>
);


const ChatMessage: React.FC<ChatMessageProps> = ({ message, assistantInitial, onPlayAudio, isSpeaking }) => {
  const isUser = message.role === Role.USER;

  return (
    <div className={`flex items-start gap-3 my-4 ${isUser ? 'justify-end' : ''}`}>
      {!isUser && <AssistantIcon initial={assistantInitial} />}
      <div
        className={`max-w-lg p-3 rounded-xl shadow ${
          isUser
            ? 'bg-blue-500 text-white rounded-br-none'
            : 'bg-white text-gray-800 rounded-bl-none'
        }`}
      >
        <p className="text-sm">{message.text}</p>
      </div>
      {!isUser && (
          <button 
            onClick={() => onPlayAudio(message.text)}
            className={`p-2 rounded-full self-center transition-colors duration-200 ${
              isSpeaking 
                ? 'bg-red-100 text-red-600'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            aria-label={isSpeaking ? 'Stop audio' : 'Play audio'}
          >
            {isSpeaking ? <SpeakingIcon /> : <PlayIcon />}
          </button>
      )}
      {isUser && <UserIcon />}
    </div>
  );
};

export default ChatMessage;