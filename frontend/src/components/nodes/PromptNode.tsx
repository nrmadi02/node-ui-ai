import { memo } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  useNodes,
  useEdges,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

export interface PromptNodeData {
  prompt: string;
  label?: string;
}

interface PromptNodeProps {
  id: string;
  data: PromptNodeData;
  selected?: boolean;
}

function PromptNode({ id, data }: PromptNodeProps) {
  const { setNodes, setEdges } = useReactFlow();
  const nodes = useNodes();
  const edges = useEdges();

  const handleDelete = () => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  };

  // Process incoming connections automatically
  const incomingTexts = edges
    .filter((e) => e.target === id)
    .map((e) => nodes.find((n) => n.id === e.source))
    .filter(
      (n) =>
        n?.type === "result" &&
        n.data &&
        (n.data as Record<string, unknown>).outputType === "text" &&
        (n.data as Record<string, unknown>).output,
    );

  const incomingTextString = incomingTexts
    .map((n) => (n?.data as Record<string, unknown>).output)
    .join("\n\n");

  const displayPrompt = [incomingTextString, data.prompt]
    .filter(Boolean)
    .join("\n\n---\n\n");

  return (
    <div className="w-72 bg-[#12121a]/80 backdrop-blur-lg rounded-2xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.6)] group transition-all duration-300 hover:shadow-[0_8px_32px_rgba(99,102,241,0.15)] ring-1 ring-white/5">
      {/* Header */}
      <div className="relative px-4 py-3 flex items-center justify-between border-b border-white/5 bg-gradient-to-r from-blue-500/10 to-transparent rounded-t-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h13a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </div>
          <h3 className="text-white/80 font-medium text-sm tracking-wide">
            Prompt
          </h3>
        </div>

        {/* Delete button (shows on hover) */}
        <button
          onClick={handleDelete}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-white/40 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 relative">
        {incomingTextString && (
          <div className="absolute top-2 right-6 bg-blue-500/20 text-blue-400 text-[9px] px-2 py-0.5 rounded-full z-10 mx-2 pointer-events-none">
            Receiving {incomingTexts.length} input(s)
          </div>
        )}
        <textarea
          className="nodrag nowheel w-full h-28 p-3 text-sm bg-black/40 text-white/90 border border-white/10 rounded-xl resize-none focus:outline-none focus:ring-1 focus:ring-blue-500/50 focus:border-blue-500/50 placeholder-white/20 transition-all leading-relaxed custom-scrollbar"
          placeholder="Type your instruction here..."
          value={displayPrompt}
          onChange={(e) => {
            // Remove the incoming text portion if they edit it, or just let them edit the pure prompt
            // Actually, if they type, we should only update `data.prompt`.
            // But doing it robustly: just update data.prompt and we'll append incomingText dynamically.
            const userText =
              e.target.value.split("\n\n---\n\n").pop() || e.target.value;
            window.updateNodeData(id, { prompt: userText });
          }}
        />
      </div>

      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-blue-500 border-2 border-[#12121a]"
        id="input"
      />

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-blue-500 border-2 border-[#12121a]"
        id="output"
      />
    </div>
  );
}

export default memo(PromptNode);
