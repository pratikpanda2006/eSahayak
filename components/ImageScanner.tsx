
import React, { useState, useRef } from 'react';

interface ImageScannerProps {
  onClose: () => void;
  onAnalyze: (base64: string, mimeType: string) => Promise<void>;
  loading: boolean;
}

const ImageScanner: React.FC<ImageScannerProps> = ({ onClose, onAnalyze, loading }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMimeType(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProcess = () => {
    if (preview) {
      const base64 = preview.split(',')[1];
      onAnalyze(base64, mimeType);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
      <div className="bg-[#121214] w-full max-w-lg rounded-[3.5rem] p-10 space-y-10 relative border border-zinc-800 shadow-4xl text-center">
        <button 
          onClick={onClose} 
          className="absolute top-8 right-8 text-zinc-600 hover:text-white transition-colors"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="space-y-4">
          <h2 className="text-4xl font-black text-[#10b981] italic uppercase tracking-tighter leading-tight">
            DOCUMENT SCANNER
          </h2>
          <p className="text-zinc-500 font-bold uppercase text-[10px] tracking-widest italic opacity-80">
            UPLOAD PHOTO OF YOUR RECORDS
          </p>
        </div>

        <div 
          onClick={() => fileInputRef.current?.click()}
          className={`w-full aspect-square bg-[#1c1c1e] rounded-[3rem] border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group ${preview ? 'border-[#10b981]' : 'border-zinc-800 hover:border-zinc-700'}`}
        >
          {preview ? (
            <>
              <img src={preview} alt="Record Preview" className="w-full h-full object-contain" />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <p className="text-white font-black uppercase text-xs">TAP TO CHANGE</p>
              </div>
            </>
          ) : (
            <div className="space-y-6 text-center">
              <span className="text-6xl text-zinc-800">📸</span>
              <p className="text-zinc-500 font-black text-xs uppercase tracking-widest px-8">
                SELECT IMAGE FROM GALLERY OR TAKE PHOTO
              </p>
            </div>
          )}
        </div>

        <input 
          type="file" 
          accept="image/*" 
          capture="environment" 
          ref={fileInputRef} 
          className="hidden" 
          onChange={handleFileChange} 
        />

        <div className="space-y-6">
          <button 
            onClick={handleProcess}
            disabled={!preview || loading}
            className="w-full py-8 bg-[#10b981] text-zinc-950 font-black rounded-[2.8rem] text-2xl uppercase italic tracking-tighter shadow-[0_25px_60px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 disabled:opacity-30 transition-all flex items-center justify-center gap-4"
          >
            {loading ? (
              <div className="w-8 h-8 border-4 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>ANALYZE RECORD <span className="text-3xl">✨</span></>
            )}
          </button>
          
          <p className="text-[10px] font-black text-zinc-700 uppercase tracking-[0.4em]">
            STOCK & SALES WILL BE UPDATED AUTOMATICALLY
          </p>
        </div>
      </div>
    </div>
  );
};

export default ImageScanner;
