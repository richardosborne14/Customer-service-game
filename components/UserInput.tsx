import React, { useState, useRef, useEffect } from 'react';
import { useLocalization } from '../contexts/LocalizationContext';
import { transcribeAudio } from '../services/speechToTextService';

interface UserInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  isConversationOver: boolean;
  language: string;
  apiKey: string | null;
  onError: (message: string) => void;
}

// --- Icon Components ---
const MicrophoneIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4z" />
        <path fillRule="evenodd" d="M5.5 8.5A.5.5 0 016 8v1a4 4 0 004 4 .5.5 0 010 1 5 5 0 01-5-5V8.5A.5.5 0 015.5 8.5zM10 18a5 5 0 005-5 .5.5 0 011 0 6 6 0 01-6 6 .5.5 0 010-1z" clipRule="evenodd" />
    </svg>
);

const StopIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M5 5a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V6a1 1 0 00-1-1H5z" clipRule="evenodd" />
    </svg>
);

const LoadingSpinner: React.FC = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const UserInput: React.FC<UserInputProps> = ({ onSendMessage, isLoading, isConversationOver, language, apiKey, onError }) => {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { t } = useLocalization();
  
  // State for voice recording
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isLoading && !isConversationOver) {
      onSendMessage(text.trim());
      setText('');
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e as unknown as React.FormEvent);
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [text]);

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    if (!apiKey) {
      onError("API Key is not set. Please add it in settings to use voice input.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onError("Voice recording is not supported by your browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setIsRecording(true);
      audioChunksRef.current = [];
      
      const options = { mimeType: 'audio/webm;codecs=opus' };
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
          }
      };

      mediaRecorder.onstop = async () => {
        // Stop the stream tracks here to ensure all audio is captured before the source is closed.
        // This also turns off the browser's microphone indicator.
        mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());

        setIsTranscribing(true);
        const audioBlob = new Blob(audioChunksRef.current, { type: options.mimeType });

        try {
          if (audioBlob.size === 0) {
            onError("No audio was recorded. Please try again.");
            return;
          }
          const transcript = await transcribeAudio(audioBlob, language, apiKey);
          if (transcript) {
            onSendMessage(transcript);
          } else {
            onError("No speech was detected. Please try again.");
          }
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : "An unknown transcription error occurred.";
          onError(errorMessage);
        } finally {
          setIsTranscribing(false);
          audioChunksRef.current = [];
        }
      };
      
      mediaRecorder.start();
    } catch (err) {
      console.error("Error accessing microphone:", err);
      onError("Microphone access was denied. Please grant permission in your browser settings.");
      setIsRecording(false);
    }
  };
  
  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };
  
  const isInputDisabled = isLoading || isConversationOver || isRecording || isTranscribing;

  return (
    <div className="bg-white border-t p-4">
      <form onSubmit={handleSubmit} className="flex items-end space-x-3 max-w-4xl mx-auto">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isRecording ? "Recording..." : (isConversationOver ? t.conversationEnded : t.typeResponsePlaceholder)}
          disabled={isInputDisabled}
          rows={1}
          className="flex-1 p-3 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:outline-none resize-none max-h-40 disabled:opacity-70 disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={handleMicClick}
          disabled={isLoading || isConversationOver || isTranscribing}
          className={`p-3 rounded-lg text-white font-semibold transition-colors duration-200 flex-shrink-0 ${
            isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-500 hover:bg-blue-600'
          } disabled:bg-gray-400 disabled:cursor-not-allowed`}
          aria-label={isRecording ? 'Stop recording' : 'Start recording'}
        >
          {isTranscribing ? <LoadingSpinner /> : (isRecording ? <StopIcon /> : <MicrophoneIcon />)}
        </button>
        <button
          type="submit"
          disabled={isInputDisabled || !text.trim()}
          className="px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200"
        >
          {isLoading ? (
            <LoadingSpinner />
          ) : t.send}
        </button>
      </form>
    </div>
  );
};

export default UserInput;