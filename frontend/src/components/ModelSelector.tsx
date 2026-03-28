export default function ModelSelector() {
  const providers = [
    { name: "Gemini / Groq", desc: "Text & Vision", color: "bg-blue-400", isFree: true },
    { name: "Pollinations", desc: "Image Generation", color: "bg-emerald-400", isFree: true },
    { name: "Stability AI", desc: "Image Edit (img2img)", color: "bg-amber-400", isFree: false },
    { name: "HuggingFace", desc: "Image Gen (SDXL)", color: "bg-yellow-400", isFree: false },
    { name: "Replicate / Fal", desc: "Video Generation", color: "bg-violet-400", isFree: false },
  ];

  return (
    <div className="absolute top-[88px] right-4 z-10 pointer-events-none">
      <div className="bg-[#12121a]/80 backdrop-blur-xl rounded-2xl border border-white/10 p-4 shadow-[0_8px_32px_rgba(0,0,0,0.6)] ring-1 ring-white/5 w-60">
        <h3 className="text-[10px] font-semibold text-white/40 mb-3 uppercase tracking-widest flex items-center gap-2">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Active Providers
        </h3>
        <div className="space-y-2.5">
          {providers.map((p, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <span className={`w-2 h-2 rounded-full ${p.color} shadow-[0_0_8px_currentColor] flex-shrink-0 opacity-80`} />
              <div className="flex flex-col">
                <span className="text-xs font-medium text-white/90">{p.name}</span>
                <span className="text-[9px] text-white/40">{p.desc}</span>
              </div>
              {p.isFree && (
                <span className="ml-auto text-[8px] font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded-full uppercase tracking-wider border border-emerald-400/20">
                  Free
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
