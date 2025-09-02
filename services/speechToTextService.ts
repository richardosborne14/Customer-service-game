// Helper to convert a Blob to a Base64 string for the API
const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result as string;
            // Remove the data URL prefix (e.g., "data:audio/webm;base64,")
            resolve(base64data.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

// Maps the app's language names to the BCP-47 codes required by the Google STT API
const getLanguageCode = (language: string): string => {
    switch (language.toLowerCase()) {
        case 'french': return 'fr-FR';
        case 'spanish': return 'es-ES';
        case 'german': return 'de-DE';
        case 'english':
        default: return 'en-US';
    }
};

/**
 * Transcribes an audio blob using Google's Speech-to-Text API.
 * @param audioBlob The audio data recorded in the browser.
 * @param language The language of the audio.
 * @param apiKey The user's Google API key.
 * @returns A promise that resolves to the transcribed text.
 */
export async function transcribeAudio(audioBlob: Blob, language: string, apiKey: string): Promise<string> {
    const API_URL = `https://speech.googleapis.com/v1/speech:recognize?key=${apiKey}`;
    const base64Audio = await blobToBase64(audioBlob);

    const requestBody = {
        config: {
            // MediaRecorder in modern browsers often produces WEBM with OPUS codec.
            encoding: 'WEBM_OPUS',
            sampleRateHertz: 48000, // A common sample rate for this format.
            languageCode: getLanguageCode(language),
            // Using a model optimized for command and search can improve accuracy for short phrases.
            model: 'default', 
        },
        audio: {
            content: base64Audio,
        },
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        const data = await response.json();

        if (!response.ok) {
            const message = data?.error?.message || `Speech-to-Text API error: ${response.status}`;
            throw new Error(message);
        }

        if (data.results && data.results.length > 0 && data.results[0].alternatives && data.results[0].alternatives.length > 0) {
            // Return the most likely transcript from the alternatives provided by the API.
            return data.results[0].alternatives[0].transcript;
        } else {
            // Return an empty string if the API returns no results (e.g., silence).
            return '';
        }
    } catch (error) {
        console.error("Error in transcribeAudio service:", error);
        if (error instanceof Error) {
            throw error; // Re-throw the original error to be handled by the UI component.
        }
        throw new Error("An unknown error occurred during transcription.");
    }
}
