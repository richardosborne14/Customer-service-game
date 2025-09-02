interface VoiceConfig {
    languageCode: string;
    name: string;
}

// Using high-quality WaveNet voices for a more natural sound
const getVoiceConfig = (language: string): VoiceConfig => {
    switch (language.toLowerCase()) {
        case 'french':
            return { languageCode: 'fr-FR', name: 'fr-FR-Wavenet-A' }; // Female
        case 'spanish':
            return { languageCode: 'es-ES', name: 'es-ES-Wavenet-A' }; // Female
        case 'german':
            return { languageCode: 'de-DE', name: 'de-DE-Wavenet-A' }; // Female
        case 'english':
        default:
            return { languageCode: 'en-US', name: 'en-US-Wavenet-F' }; // Female
    }
};

type ErrorListener = (error: string | null) => void;
const errorListeners = new Set<ErrorListener>();

const notifyListeners = (error: string | null) => {
    errorListeners.forEach(listener => listener(error));
};


let audio: HTMLAudioElement | null = null;
let currentOnEnd: (() => void) | null = null;

// Initialize a single audio element to be reused for playback
const initializeAudio = () => {
    if (typeof window === 'undefined') return;
    if (!audio) {
        audio = new Audio();
        audio.onended = () => {
            if (currentOnEnd) {
                currentOnEnd();
                currentOnEnd = null;
            }
        };
        audio.onerror = (e) => {
             console.error('Audio playback error:', e);
             if (currentOnEnd) {
                currentOnEnd();
                currentOnEnd = null;
            }
        };
    }
}

const playWithBrowserTTS = (text: string, language: string, onEnd: () => void) => {
    if ('speechSynthesis' in window && window.speechSynthesis) {
        const utterance = new SpeechSynthesisUtterance(text);
        const voiceConfig = getVoiceConfig(language);
        utterance.lang = voiceConfig.languageCode;
        
        // Find a matching voice if possible, which can improve quality on some browsers
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
            const specificVoice = voices.find(v => v.lang === utterance.lang || v.lang.startsWith(utterance.lang.split('-')[0]));
            if (specificVoice) {
                utterance.voice = specificVoice;
            }
        }
        
        utterance.onend = onEnd;
        utterance.onerror = (e) => {
            console.error('SpeechSynthesis Utterance Error:', e);
            onEnd();
        };
        // Ensure any previous speech is stopped before starting new speech.
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
    } else {
        console.error("Browser does not support speech synthesis.");
        onEnd();
    }
};


const speak = async (text: string, language: string, apiKey: string | null, onEnd: () => void): Promise<void> => {
    initializeAudio();
    
    // Prefer Google Text-to-Speech API if API_KEY is available
    if (apiKey && audio) {
        const API_URL = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`;
        const voiceConfig = getVoiceConfig(language);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    input: { text },
                    voice: voiceConfig,
                    audioConfig: { audioEncoding: 'MP3' },
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                // Construct a more informative error message
                const message = errorData?.error?.message || `${response.status} ${response.statusText}`;
                throw new Error(message);
            }

            const data = await response.json();
            if (data.audioContent) {
                 // Clear any previous errors on successful playback
                notifyListeners(null);
                // Stop any currently playing audio before starting new playback
                audio.pause();
                audio.currentTime = 0;
                
                currentOnEnd = onEnd;
                audio.src = `data:audio/mp3;base64,${data.audioContent}`;
                await audio.play();
                return; // Success, exit the function
            } else {
                throw new Error("No audio content received from API.");
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            console.error('Error fetching or playing speech:', error);
            console.warn("Falling back to browser's built-in speech synthesis due to API error.");
            notifyListeners(errorMessage);
            // Fallback to browser TTS on API error
            playWithBrowserTTS(text, language, onEnd);
        }
    } else {
        // Use browser TTS if no API key or audio element failed to initialize
        if (!apiKey) {
            // This is an expected state, so we don't notify an error, just log a warning.
            console.warn("API_KEY not found. Using browser's built-in speech synthesis.");
        } else if (!audio) {
             console.error("Audio could not be initialized. Using browser's built-in speech synthesis.");
        }
        playWithBrowserTTS(text, language, onEnd);
    }
};

const cancel = (): void => {
    // Cancel browser TTS
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
         window.speechSynthesis.cancel();
    }

    // Cancel HTMLAudioElement playback
    if (audio && !audio.paused) {
        audio.pause();
        audio.currentTime = 0;
        // Manually trigger the onEnd callback if one is registered, to reset UI state
        if (currentOnEnd) {
            currentOnEnd();
            currentOnEnd = null;
        }
    }
};

export const speechService = {
    speak,
    cancel,
    subscribe(listener: ErrorListener) {
        errorListeners.add(listener);
        return () => { // Unsubscribe function
            errorListeners.delete(listener);
        };
    },
};