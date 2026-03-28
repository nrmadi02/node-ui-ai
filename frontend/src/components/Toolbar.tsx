export default function Toolbar() {
  return (
    <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 flex gap-4">
      {/* Add Nodes Dock */}
      <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-2 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.5)] flex items-center gap-2">
        <button
          onClick={() => window.addPromptNode()}
          className="flex items-center gap-2 px-4 py-2 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-sm font-medium transition-all group"
          title="Add Prompt (Text Input)"
        >
          <div className="bg-blue-500/20 text-blue-400 p-1.5 rounded-lg group-hover:scale-110 transition-transform">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h13a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </div>
          <span className="hidden md:inline">Prompt</span>
        </button>

        <div className="w-px h-6 bg-white/10 mx-1"></div>

        <button
          onClick={() => window.addImageNode()}
          className="flex items-center gap-2 px-4 py-2 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-sm font-medium transition-all group"
          title="Add Image / Video Input"
        >
          <div className="bg-emerald-500/20 text-emerald-400 p-1.5 rounded-lg group-hover:scale-110 transition-transform">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="hidden md:inline">Image</span>
        </button>

        <div className="w-px h-6 bg-white/10 mx-1"></div>

        <button
          onClick={() => window.addResultNode()}
          className="flex items-center gap-2 px-4 py-2 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-sm font-medium transition-all group"
          title="Add AI Result Node"
        >
          <div className="bg-violet-500/20 text-violet-400 p-1.5 rounded-lg group-hover:scale-110 transition-transform">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="hidden md:inline">Result</span>
        </button>
      </div>

      {/* Clear Button */}
      <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-2 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.5)] flex items-center">
        <button
          onClick={() => window.clearCanvas()}
          className="flex items-center justify-center p-2 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-xl transition-all group"
          title="Clear Canvas"
        >
          <div className="group-hover:rotate-12 transition-transform">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
}
