import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

interface LiveVoiceAgentProps {
    onClose: () => void;
}

const LiveVoiceAgent: React.FC<LiveVoiceAgentProps> = ({ onClose }) => {
    const [status, setStatus] = useState<'connecting' | 'listening' | 'speaking' | 'error'>('connecting');
    const [volume, setVolume] = useState(0);
    const [errorMsg, setErrorMsg] = useState<string>('');
    
    // Audio Context Refs
    const audioContextRef = useRef<AudioContext | null>(null);
    const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const outputContextRef = useRef<AudioContext | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const sessionRef = useRef<any>(null);

    useEffect(() => {
        startSession();
        return () => stopSession();
    }, []);

    // --- ENCODING / DECODING HELPERS (From Google GenAI SDK Docs) ---
    const encode = (bytes: Uint8Array) => {
        let binary = '';
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    };

    const decode = (base64: string) => {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    };

    const createBlob = (data: Float32Array) => {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        return {
            data: encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000',
        };
    };

    const decodeAudioData = async (
        data: Uint8Array,
        ctx: AudioContext,
        sampleRate: number,
        numChannels: number,
    ): Promise<AudioBuffer> => {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = buffer.getChannelData(channel);
            for (let i = 0; i < frameCount; i++) {
                channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
            }
        }
        return buffer;
    };

    // --- SESSION MANAGEMENT ---
    const startSession = async () => {
        try {
            // SAFE API KEY ACCESS
            let apiKey = '';
            try {
                // @ts-ignore
                if (typeof process !== 'undefined' && process.env) {
                    // @ts-ignore
                    apiKey = process.env.API_KEY;
                }
            } catch (e) { console.warn("process.env access failed"); }
            
            if (!apiKey) {
                // Try fallback for Vite env if available, otherwise fail gracefully
                try {
                     // @ts-ignore
                     apiKey = import.meta.env.VITE_API_KEY || '';
                } catch(e) {}
            }

            if (!apiKey) {
                // Fallback for demo mode without key
                setStatus('error');
                setErrorMsg("API Key Missing. Set VITE_API_KEY or process.env.API_KEY.");
                return;
            }

            const ai = new GoogleGenAI({ apiKey });
            
            // 1. Setup Audio Inputs
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            inputSourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
            processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
            
            // 2. Setup Audio Output
            outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            // 3. Connect to Gemini Live
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }, // Kore is a good tutor voice
                    },
                    systemInstruction: "You are a friendly, concise, and encouraging study tutor. Keep answers short and conversational.",
                },
                callbacks: {
                    onopen: () => {
                        console.log("Gemini Live Connected");
                        setStatus('listening');
                        
                        // Start Processing Input Audio
                        if (!processorRef.current || !inputSourceRef.current || !audioContextRef.current) return;
                        
                        processorRef.current.onaudioprocess = (e) => {
                            const inputData = e.inputBuffer.getChannelData(0);
                            
                            // Visualizer Volume
                            let sum = 0;
                            for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                            setVolume(Math.sqrt(sum / inputData.length) * 10);

                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then(session => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        inputSourceRef.current.connect(processorRef.current);
                        processorRef.current.connect(audioContextRef.current.destination);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        const base64Audio = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputContextRef.current) {
                            setStatus('speaking');
                            
                            const audioBuffer = await decodeAudioData(
                                decode(base64Audio),
                                outputContextRef.current,
                                24000,
                                1
                            );
                            
                            const source = outputContextRef.current.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputContextRef.current.destination);
                            
                            const currentTime = outputContextRef.current.currentTime;
                            if (nextStartTimeRef.current < currentTime) {
                                nextStartTimeRef.current = currentTime;
                            }
                            
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            
                            source.onended = () => {
                                // If no more audio is queued nearby, switch back to listening
                                if (outputContextRef.current && outputContextRef.current.currentTime >= nextStartTimeRef.current - 0.1) {
                                     setStatus('listening');
                                }
                            };
                        }
                    },
                    onclose: () => {
                        console.log("Gemini Live Closed");
                        setStatus('connecting'); // Or close modal
                    },
                    onerror: (e) => {
                        console.error("Gemini Live Error", e);
                        setStatus('error');
                    }
                }
            });
            
            sessionRef.current = sessionPromise;

        } catch (e: any) {
            console.error("Failed to start live session", e);
            setStatus('error');
            setErrorMsg(e.message || "Connection Failed");
        }
    };

    const stopSession = () => {
        if (sessionRef.current) {
            sessionRef.current.then((s: any) => s.close());
        }
        if (inputSourceRef.current) inputSourceRef.current.disconnect();
        if (processorRef.current) processorRef.current.disconnect();
        if (audioContextRef.current) audioContextRef.current.close();
        if (outputContextRef.current) outputContextRef.current.close();
    };

    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center animate-fade-in">
            <button 
                onClick={onClose} 
                className="absolute top-10 right-10 text-white/50 hover:text-white text-4xl font-light"
            >
                &times;
            </button>

            <div className="relative">
                {/* Visualizer Orb */}
                <div 
                    className={`w-40 h-40 rounded-full bg-gradient-to-br from-theme-primary to-theme-secondary blur-md transition-all duration-100 ease-out`}
                    style={{ 
                        transform: `scale(${1 + Math.min(volume, 1)})`,
                        opacity: status === 'speaking' ? 0.8 : 0.4
                    }}
                ></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-6xl">
                        {status === 'connecting' && '⏳'}
                        {status === 'listening' && '👂'}
                        {status === 'speaking' && '🤖'}
                        {status === 'error' && '⚠️'}
                    </div>
                </div>
            </div>

            <div className="mt-12 text-center">
                <h2 className="text-2xl font-light text-white mb-2 tracking-[5px] uppercase">
                    {status === 'connecting' && 'Establishing Uplink...'}
                    {status === 'listening' && 'Listening...'}
                    {status === 'speaking' && 'Tutor Speaking...'}
                    {status === 'error' && 'Connection Failed'}
                </h2>
                <p className="text-white/40 text-sm">
                    {status === 'error' ? errorMsg : "Gemini Live Audio Channel"}
                </p>
            </div>
        </div>
    );
};

export default LiveVoiceAgent;