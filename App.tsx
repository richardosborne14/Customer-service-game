import React, { useState, useEffect, useRef } from 'react';
import { Message, Role, SavedConversation, Scenario, ConversationStatus } from './types';
import { getAiResponse, getInitialAiMessage } from './services/geminiService';
import Header from './components/Header';
import UserInput from './components/UserInput';
import ChatMessage from './components/ChatMessage';
import FeedbackCard from './components/FeedbackCard';
import AngerMeter from './components/AngerMeter';
import HistorySidebar from './components/HistorySidebar';
import ScenarioSetup from './components/ScenarioSetup';
import ConversationEndCard from './components/ConversationEndCard';
import SettingsModal from './components/SettingsModal';
import { LocalizationContext, LocalizationContextType } from './contexts/LocalizationContext';
import { getTranslations } from './services/translations';
import { speechService } from './services/speechService';


// --- Reusable Notification Components ---
interface NotificationProps {
  message: string;
  onDismiss: () => void;
}

const GeneralErrorNotification: React.FC<NotificationProps> = ({ message, onDismiss }) => {
  return (
    <div className="bg-red-100 border-l-4 border-red-500 text-red-800 p-4 rounded-r-lg shadow-md my-4" role="alert">
      <div className="flex">
        <div className="py-1">
          <svg className="fill-current h-6 w-6 text-red-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zM9 5v6h2V5H9zm0 8v2h2v-2H9z" />
          </svg>
        </div>
        <div>
          <p className="font-bold">An Error Occurred</p>
          <p className="text-sm">{message}</p>
        </div>
        <div className="ml-auto pl-3">
          <button onClick={onDismiss} aria-label="Dismiss" className="text-red-600 hover:text-red-800">
             <svg className="fill-current h-6 w-6" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

const AudioErrorNotification: React.FC<NotificationProps & { onOpenSettings: () => void; }> = ({ message, onDismiss, onOpenSettings }) => {
  return (
    <div className="bg-orange-100 border-l-4 border-orange-500 text-orange-800 p-4 rounded-r-lg shadow-md my-4" role="alert">
      <div className="flex">
        <div className="py-1">
          <svg className="fill-current h-6 w-6 text-orange-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zM9 5v6h2V5H9zm0 8v2h2v-2H9z" />
          </svg>
        </div>
        <div>
          <p className="font-bold">High-Quality Audio Unavailable</p>
          <p className="text-sm">
            The premium text-to-speech service failed: "{message}".
            The app has fallen back to the standard browser voice.
          </p>
          <button onClick={onOpenSettings} className="mt-2 text-sm font-semibold text-orange-700 hover:underline">
            Update API Key
          </button>
        </div>
        <div className="ml-auto pl-3">
          <button onClick={onDismiss} aria-label="Dismiss" className="text-orange-600 hover:text-orange-800">
             <svg className="fill-current h-6 w-6" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
          </button>
        </div>
      </div>
    </div>
  );
};


const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [savedConversations, setSavedConversations] = useState<SavedConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [language, setLanguage] = useState('English');
  const [currentlySpeakingText, setCurrentlySpeakingText] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);


  const activeConversation = savedConversations.find(c => c.id === activeConversationId);
  const conversation = activeConversation?.messages ?? [];
  const angerLevel = activeConversation?.angerLevel ?? 6;
  const scenario = activeConversation?.scenario;

  const t = getTranslations(language);
  const localizationContextValue: LocalizationContextType = { t, setLanguage };

  useEffect(() => {
    // Load API key from local storage on initial load
    const storedApiKey = localStorage.getItem('google-api-key');
    if (storedApiKey) {
      setApiKey(storedApiKey);
    }
  }, []);

  useEffect(() => {
    if (activeConversation?.scenario.language) {
      setLanguage(activeConversation.scenario.language);
    } else if (!activeConversation) {
      setLanguage('English'); // Default to english for new scenario screen
    }
  }, [activeConversation]);

  // --- Speech Service Error Subscription ---
  useEffect(() => {
    const unsubscribe = speechService.subscribe((error) => {
      // Only set the error if it's a new one to avoid re-renders
      if (error) {
        setAudioError(error);
      }
    });
    return () => unsubscribe(); // Cleanup on unmount
  }, []);

  // --- LocalStorage Effects ---
  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem('mcdonalds-chat-history');
      const storedActiveId = localStorage.getItem('active-conversation-id');
      const initialHistory: SavedConversation[] = storedHistory ? JSON.parse(storedHistory) : [];

      // Data migration for old format
      const migratedHistory = initialHistory.map(conv => {
        const needsScenarioUpdate = !conv.scenario || !conv.scenario.language; // Check for new language field
        const needsStatus = !conv.status;
        if (needsScenarioUpdate || needsStatus) {
            return {
                ...conv,
                scenario: {
                    company: conv.scenario?.company || "McDonald's",
                    customerProblem: conv.scenario?.customerProblem || "Excuse me! My burger is cold and the fries are soggy. I am not happy with this.",
                    customerLanguageLevel: conv.scenario?.customerLanguageLevel || 'B1',
                    language: conv.scenario?.language || 'English',
                },
                title: conv.title || "Old Conversation",
                status: conv.status || 'active'
            };
        }
        return conv;
      });

      setSavedConversations(migratedHistory);

      if (migratedHistory.length > 0) {
        // Ensure the active ID from storage is valid
        const activeExists = migratedHistory.some(c => c.id === storedActiveId);
        setActiveConversationId(activeExists ? storedActiveId : migratedHistory[0].id);
      } else {
        setActiveConversationId(null); // Show setup screen if no history
      }
    } catch (e) {
      console.error("Failed to parse from localStorage", e);
      setActiveConversationId(null);
    }
  }, []);

  useEffect(() => {
    if (savedConversations.length > 0) {
      localStorage.setItem('mcdonalds-chat-history', JSON.stringify(savedConversations));
    } else {
        localStorage.removeItem('mcdonalds-chat-history');
    }
  }, [savedConversations]);

  useEffect(() => {
    if (activeConversationId) {
      localStorage.setItem('active-conversation-id', activeConversationId);
    } else {
        localStorage.removeItem('active-conversation-id');
    }
  }, [activeConversationId]);
  
  // --- API Key Management ---
  const handleSaveApiKey = (newKey: string) => {
    const trimmedKey = newKey.trim();
    setApiKey(trimmedKey);
    localStorage.setItem('google-api-key', trimmedKey);
    setIsSettingsModalOpen(false);
    // Clear previous errors as the user is trying a new key
    setError(null);
    setAudioError(null);
  };

  // --- Speech Synthesis ---
  const handleStopAudio = () => {
    speechService.cancel();
    setCurrentlySpeakingText(null);
  };
    
  const handlePlayAudio = (text: string, lang?: string) => {
    const languageToSpeak = lang || activeConversation?.scenario?.language;
    if (!languageToSpeak) {
      console.warn("Could not determine language for speech synthesis.");
      return;
    }

    if (text === currentlySpeakingText) {
      handleStopAudio();
    } else {
      speechService.cancel(); // Stop any previous speech
      setCurrentlySpeakingText(text);
      speechService.speak(text, languageToSpeak, apiKey, () => {
        setCurrentlySpeakingText(null);
      });
    }
  };


  // --- Chat Management ---
  const handleNewChat = () => {
    handleStopAudio();
    setActiveConversationId(null); // This will trigger the ScenarioSetup screen
    setIsSidebarOpen(false);
  };

  const handleStartScenario = async (newScenario: Scenario) => {
    setIsLoading(true);
    setError(null);
    setAudioError(null); // Clear audio error on new scenario
    try {
      setLanguage(newScenario.language);
      const { customerOpeningLine, initialAngerLevel } = await getInitialAiMessage(newScenario, apiKey);
      
      const newId = Date.now().toString();
      const initialMessage: Message = {
        role: Role.ASSISTANT,
        text: customerOpeningLine,
      };
      const newConversation: SavedConversation = {
        id: newId,
        title: newScenario.customerProblem.substring(0, 40) + (newScenario.customerProblem.length > 40 ? '...' : ''),
        timestamp: Date.now(),
        messages: [initialMessage],
        angerLevel: initialAngerLevel,
        scenario: newScenario,
        status: 'active',
      };
      setSavedConversations(prev => [newConversation, ...prev]);
      setActiveConversationId(newId);
      
      // Autoplay first message
      // Pass language directly as activeConversation state may not be updated yet
      setTimeout(() => handlePlayAudio(initialMessage.text, newScenario.language), 100);

    } catch (err) {
       const errorMessage = err instanceof Error ? err.message : "An unknown error occurred while starting the scenario.";
       setError(errorMessage);
       console.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSelectChat = (id: string) => {
    handleStopAudio();
    setAudioError(null);
    setActiveConversationId(id);
    setIsSidebarOpen(false);
  };

  const handleDeleteChat = (id: string) => {
    handleStopAudio();
    const newConversations = savedConversations.filter(c => c.id !== id);
    setSavedConversations(newConversations);
    if (activeConversationId === id) {
      if (newConversations.length > 0) {
        setActiveConversationId(newConversations[0].id);
      } else {
        setActiveConversationId(null); // Show setup screen if last chat is deleted
      }
    }
  };

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(scrollToBottom, [conversation]);

  const handleSendMessage = async (userText: string) => {
    if (!activeConversationId || !activeConversation || !scenario || activeConversation.status !== 'active') return;
    setError(null);
    
    // Stop any currently playing audio from a previous turn
    if (currentlySpeakingText) {
        handleStopAudio();
    }

    setIsLoading(true);

    const userMessage: Message = { role: Role.USER, text: userText };
    const updatedMessages = [...conversation, userMessage];

    // Optimistic update for UI responsiveness
    setSavedConversations(prev =>
      prev.map(c => c.id === activeConversationId ? { ...c, messages: updatedMessages } : c)
    );

    try {
      const aiResponse = await getAiResponse(updatedMessages, angerLevel, scenario, apiKey);

      let finalStatus: ConversationStatus = 'active';
      let finalCustomerResponse = aiResponse.customerResponse;
      let finalAngerLevel = aiResponse.newAngerLevel;

      if (finalAngerLevel <= 0) {
        finalStatus = 'success';
        finalCustomerResponse = t.finalSuccessResponse;
        finalAngerLevel = 0;
      } else if (finalAngerLevel >= 10) {
        finalStatus = 'failed';
        finalCustomerResponse = t.finalFailureResponse;
        finalAngerLevel = 10;
      }
      
      const assistantMessage: Message = {
        role: Role.ASSISTANT,
        text: finalCustomerResponse,
      };
      
      const messagesWithFeedback = updatedMessages.map((msg, index) => 
        index === updatedMessages.length - 1 ? { ...msg, feedback: aiResponse.feedback } : msg
      );

      setSavedConversations(prev =>
        prev.map(c => 
          c.id === activeConversationId 
            ? { ...c, messages: [...messagesWithFeedback, assistantMessage], angerLevel: finalAngerLevel, status: finalStatus } 
            : c
        )
      );

      // Autoplay the new message
      if (finalStatus === 'active') {
        // Use a small delay for smoother UX
        setTimeout(() => handlePlayAudio(assistantMessage.text), 100);
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(errorMessage);
       const errorResponseMessage: Message = {
        role: Role.ASSISTANT,
        text: t.errorMessage(errorMessage),
      };
      setSavedConversations(prev =>
        prev.map(c => c.id === activeConversationId ? { ...c, messages: [...c.messages, errorResponseMessage] } : c)
      );
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <LocalizationContext.Provider value={localizationContextValue}>
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        onSave={handleSaveApiKey}
        currentApiKey={apiKey || ''}
      />
      {!activeConversation ? (
         <ScenarioSetup 
            onStartScenario={handleStartScenario} 
            isLoading={isLoading} 
            error={error} 
            hasApiKey={!!apiKey}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
         />
      ) : (
        <div className="flex flex-col h-screen font-sans bg-gray-100">
          <Header onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} onOpenSettings={() => setIsSettingsModalOpen(true)} companyName={scenario?.company ?? 'Customer Service'} />
          <div className="flex flex-1 overflow-hidden">
            <HistorySidebar
              isOpen={isSidebarOpen}
              onClose={() => setIsSidebarOpen(false)}
              conversations={savedConversations}
              activeConversationId={activeConversationId}
              onSelect={handleSelectChat}
              onDelete={handleDeleteChat}
              onNew={handleNewChat}
            />
            <main className="flex-1 flex flex-col bg-white">
              <div className="flex-1 overflow-y-auto">
                <div className="w-full max-w-4xl mx-auto p-4">
                  <AngerMeter level={angerLevel} />
                   {error && (
                    <GeneralErrorNotification message={error} onDismiss={() => setError(null)} />
                  )}
                  {audioError && (
                    <AudioErrorNotification 
                        message={audioError} 
                        onDismiss={() => setAudioError(null)} 
                        onOpenSettings={() => setIsSettingsModalOpen(true)}
                    />
                  )}
                  {conversation.map((msg, index) => (
                    <div key={index}>
                      <ChatMessage 
                        message={msg} 
                        assistantInitial={(scenario?.company?.charAt(0) ?? 'A').toUpperCase()}
                        onPlayAudio={() => handlePlayAudio(msg.text)}
                        isSpeaking={currentlySpeakingText === msg.text}
                      />
                      {msg.role === Role.USER && msg.feedback && (
                        <FeedbackCard feedback={msg.feedback} />
                      )}
                    </div>
                  ))}
                  {isLoading && (
                      <div className="flex items-start gap-3 my-4">
                        <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {(scenario?.company?.charAt(0) ?? 'M').toUpperCase()}
                        </div>
                        <div className="max-w-lg p-3 rounded-xl shadow bg-white text-gray-800 rounded-bl-none">
                          <div className="flex items-center space-x-2">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-0"></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-200"></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-400"></div>
                          </div>
                        </div>
                      </div>
                  )}
                  {activeConversation.status !== 'active' && (
                    <ConversationEndCard 
                      status={activeConversation.status} 
                      onNewScenario={handleNewChat} 
                    />
                  )}
                  <div ref={chatEndRef} />
                </div>
              </div>
              <UserInput 
                onSendMessage={handleSendMessage} 
                isLoading={isLoading} 
                isConversationOver={activeConversation.status !== 'active'}
                language={scenario?.language ?? 'English'}
                apiKey={apiKey}
                onError={(msg) => {
                  setError(msg);
                  // also scroll to show the error
                  setTimeout(scrollToBottom, 100);
                }}
              />
            </main>
          </div>
        </div>
      )}
    </LocalizationContext.Provider>
  );
};

export default App;