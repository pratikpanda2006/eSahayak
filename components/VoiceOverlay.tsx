
import React, { useState, useEffect, useRef } from 'react';
import { ai, voiceTools, SYSTEM_INSTRUCTION } from '../services/geminiService';
import { Modality, LiveServerMessage } from '@google/genai';

interface VoiceOverlayProps {
  onClose: () => void;
  onToolCall: (name: string, args: any) => Promise<string>;
  existingProducts?: string[];
  storeData?: { name: string; products: any[]; transactions: any[] };
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}

const VoiceOverlay: React.FC<VoiceOverlayProps> = ({ onClose, onToolCall }) => {
  const [status, setStatus] = useState<"connecting" | "listening" | "processing" | "error">("connecting");
  const [transcript, setTranscript] = useState("");
  
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sessionRef = useRef<any>(null);
  // TRACK PROCESSED IDs TO PREVENT DOUBLE WRITES
  const processedCallIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const startSession = async () => {
      try {
        inputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
            systemInstruction: SYSTEM_INSTRUCTION + " PREFERENCE: Transcribe in English only. Be very fast. When you use a tool, do it once per user instruction.",
            tools: [{ functionDeclarations: voiceTools }],
            inputAudioTranscription: {},
          },
          callbacks: {
            onopen: () => {
              setStatus("listening");
              const source = inputAudioCtxRef.current!.createMediaStreamSource(stream);
              const scriptProcessor = inputAudioCtxRef.current!.createScriptProcessor(4096, 1, 1);
              scriptProcessor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const int16 = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
                const pcmBlob = { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
                sessionPromise.then(s => s.sendRealtimeInput({ media: pcmBlob }));
              };
              source.connect(scriptProcessor);
              scriptProcessor.connect(inputAudioCtxRef.current!.destination);
            },
            onmessage: async (message: LiveServerMessage) => {
              if (message.serverContent?.inputTranscription) {
                setTranscript(message.serverContent.inputTranscription.text);
              }
              const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (base64Audio && outputAudioCtxRef.current) {
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioCtxRef.current.currentTime);
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioCtxRef.current, 24000, 1);
                const source = outputAudioCtxRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioCtxRef.current.destination);
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
              }
              
              if (message.toolCall) {
                for (const fc of message.toolCall.functionCalls) {
                  // DEDUPLICATION: Skip if we already processed this ID
                  if (processedCallIds.current.has(fc.id)) continue;
                  processedCallIds.current.add(fc.id);

                  setStatus("processing");
                  const result = await onToolCall(fc.name, fc.args);
                  sessionPromise.then(s => s.sendToolResponse({ 
                    functionResponses: { id: fc.id, name: fc.name, response: { result } } 
                  }));
                }
                setStatus("listening");
              }
            },
            onclose: onClose,
            onerror: () => setStatus("error")
          },
        });
        sessionRef.current = await sessionPromise;
      } catch (err) { setStatus("error"); }
    };
    startSession();
    return () => {
      if (sessionRef.current) sessionRef.current.close();
      if (inputAudioCtxRef.current) inputAudioCtxRef.current.close();
      if (outputAudioCtxRef.current) outputAudioCtxRef.current.close();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-between py-24 px-6 animate-in fade-in duration-300">
      <button onClick={onClose} className="absolute top-8 right-8 text-white/40 hover:text-white transition-all bg-zinc-900 p-4 rounded-full">✕</button>

      <div className="relative mt-12">
        <div className={`w-72 h-72 rounded-full bg-white flex items-center justify-center shadow-[0_0_120px_rgba(16,185,129,0.4)] transition-all duration-500 ${status === 'listening' ? 'scale-105' : 'scale-100 opacity-50'}`}>
          <div className="w-10 h-10 bg-emerald-500 rounded-full blur-xl animate-pulse"></div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center space-y-12 w-full">
        <h2 className="text-7xl font-black italic tracking-tighter uppercase text-white drop-shadow-2xl">
          {status === "connecting" ? "WAITING..." : status === "listening" ? "LISTENING" : "WORKING"}
        </h2>
        
        <div className="min-h-[120px] max-w-xl text-center">
           <p className="text-5xl font-black text-[#10b981] italic leading-tight tracking-tight px-4">
             {transcript ? `"${transcript}"` : ""}
           </p>
        </div>
      </div>

      <button 
        onClick={onClose} 
        className="w-full max-w-sm bg-[#10b981] text-zinc-950 font-black py-8 rounded-[2.5rem] text-3xl uppercase italic tracking-tighter shadow-[0_0_60px_rgba(16,185,129,0.4)] active:scale-95 transition-all"
      >
        FINISH
      </button>
    </div>
  );
};

export default VoiceOverlay;
