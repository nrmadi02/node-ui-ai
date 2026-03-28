import Canvas from "./components/Canvas";
import Toolbar from "./components/Toolbar";
import ModelSelector from "./components/ModelSelector";

function App() {
  return (
    <div className="w-screen h-screen bg-[#0a0d14] overflow-hidden">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 h-14 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 z-20 flex items-center px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-violet-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <svg
              className="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-100 leading-tight">Node AI Canvas</h1>
            <p className="text-[10px] text-slate-500 leading-tight">Visual AI Workflow Builder</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-4">
          <a
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            API Docs →
          </a>
        </div>
      </header>

      {/* Main Canvas */}
      <main className="pt-14 w-full h-full">
        <Canvas />
      </main>

      {/* Overlay Components */}
      <Toolbar />
      <ModelSelector />
    </div>
  );
}

export default App;
