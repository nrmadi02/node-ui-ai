import { memo, useState, useCallback } from "react";
import { Handle, Position, useNodes, useEdges, useReactFlow } from "@xyflow/react";
import axios from "axios";
import "@xyflow/react/dist/style.css";

export interface ResultNodeData {
  output?: string | null;
  outputType?: "text" | "image" | "video";
  isGenerating?: boolean;
  error?: string | null;
  label?: string;
  model?: string;
}

interface ResultNodeProps {
  id: string;
  data: ResultNodeData;
  selected?: boolean;
}

interface ApiGenerateRequest {
  model: string;
  content: Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

interface ApiGenerateResponse {
  result: string;
  output_type: "text" | "image" | "video";
}

// ── Model catalogue ───────────────────────────────────────────────────────────
const MODELS = [
  // Vision / Text analysis
  {
    value: "gemini/gemini-2.5-flash",
    label: "👁️ Gemini 2.5 Flash — Analisis Foto (Free)",
    vision: true,
    type: "text" as const,
    group: "Vision & Text",
  },
  {
    value: "gemini/gemini-2.0-flash-exp",
    label: "👁️ Gemini 2.0 Flash Exp — Vision",
    vision: true,
    type: "text" as const,
    group: "Vision & Text",
  },
  // Fast text
  {
    value: "groq/llama-3.1-8b-instant",
    label: "⚡ Groq — Llama 3.1 8B (Text, Free)",
    vision: false,
    type: "text" as const,
    group: "Vision & Text",
  },
  {
    value: "groq/llama-3.3-70b-versatile",
    label: "⚡ Groq — Llama 3.3 70B (Text, Free)",
    vision: false,
    type: "text" as const,
    group: "Vision & Text",
  },
  {
    value: "openrouter/meta-llama/llama-3.1-8b-instruct:free",
    label: "🆓 OpenRouter — Llama 3.1 8B (Free)",
    vision: false,
    type: "text" as const,
    group: "Vision & Text",
  },
  // Image editing (img2img)
  {
    value: "stability/sd3-img2img",
    label: "✏️ Stability AI — Edit Foto (SD3 img2img)",
    vision: true,
    type: "image" as const,
    group: "Image Edit",
  },
  // Image generation
  {
    value: "pollinations",
    label: "🎨 Pollinations — Generate Gambar (Free)",
    vision: false,
    type: "image" as const,
    group: "Image Gen",
  },
  {
    value: "huggingface",
    label: "🎨 HuggingFace SDXL — Generate Gambar",
    vision: false,
    type: "image" as const,
    group: "Image Gen",
  },
  {
    value: "dashscope/qwen-image-v2",
    label: "🎨 Qwen Image 2.0 — Generate + Edit (Alibaba)",
    vision: false,
    type: "image" as const,
    group: "Image Gen",
  },
  // Video generation
  {
    value: "replicate/svd",
    label: "🎬 Replicate SVD — Foto → Video",
    vision: false,
    type: "video" as const,
    group: "Video Gen",
  },
  {
    value: "fal/kling-text2video",
    label: "🎬 Kling — Teks → Video",
    vision: false,
    type: "video" as const,
    group: "Video Gen",
  },
  {
    value: "fal/kling-img2video",
    label: "🎬 Kling — Foto → Video",
    vision: false,
    type: "video" as const,
    group: "Video Gen",
  },
];

const GROUP_ORDER = ["Vision & Text", "Image Edit", "Image Gen", "Video Gen"];

// ── Component ─────────────────────────────────────────────────────────────────
function ResultNode({ id, data }: ResultNodeProps) {
  const [selectedModel, setSelectedModel] = useState(
    data.model || "gemini/gemini-2.5-flash",
  );
  const nodes = useNodes();
  const edges = useEdges();
  const { setNodes, setEdges } = useReactFlow();

  const handleDelete = () => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  };

  const getNode = useCallback(
    (nodeId: string) => nodes.find((n) => n.id === nodeId),
    [nodes],
  );

  const selectedModelInfo = MODELS.find((m) => m.value === selectedModel);

  const handleGenerate = async () => {
    const incomingEdges = edges.filter((e) => e.target === id);
    const incomingNodes = incomingEdges
      .map((edge) => getNode(edge.source))
      .filter((n): n is NonNullable<typeof n> => n !== undefined)
      .sort((a, b) => (a.position?.y ?? 0) - (b.position?.y ?? 0));

    if (incomingNodes.length === 0) {
      window.updateNodeData(id, {
        error:
          "Hubungkan minimal satu input node (Prompt, Image, atau Result).",
        isGenerating: false,
      });
      return;
    }

    const contentParts: Array<{
      type: string;
      text?: string;
      image_url?: { url: string };
    }> = [];

    for (const src of incomingNodes) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const nodeData = src.data as any;
      if (src.type === "prompt" && nodeData.prompt) {
        contentParts.push({ type: "text", text: nodeData.prompt });
      } else if (src.type === "image" && nodeData.base64) {
        contentParts.push({
          type: "image_url",
          image_url: { url: nodeData.base64 },
        });
      } else if (src.type === "result" && nodeData.output) {
        // Fix: Chaining correctly identifies model outputs!
        if (nodeData.outputType === "image") {
          contentParts.push({
            type: "image_url",
            image_url: { url: nodeData.output },
          });
        } else {
          contentParts.push({ type: "text", text: nodeData.output });
        }
      }
    }

    // Block text-only models when image input is present
    const hasImage = contentParts.some((p) => p.type === "image_url");
    if (
      hasImage &&
      selectedModelInfo?.type === "text" &&
      !selectedModelInfo.vision
    ) {
      window.updateNodeData(id, {
        error: `Model "${selectedModelInfo.label}" tidak support gambar. Gunakan Gemini atau Stability AI.`,
        isGenerating: false,
      });
      return;
    }

    window.updateNodeData(id, {
      isGenerating: true,
      error: null,
      output: null,
    });

    try {
      const response = await axios.post<ApiGenerateResponse>(
        "http://localhost:8000/api/generate",
        { model: selectedModel, content: contentParts } as ApiGenerateRequest,
      );

      window.updateNodeData(id, {
        output: response.data.result,
        outputType: response.data.output_type,
        isGenerating: false,
        error: null,
        model: selectedModel,
      });
    } catch (err: unknown) {
      let errorMsg = "Terjadi kesalahan.";
      if (axios.isAxiosError(err)) {
        errorMsg =
          (err.response?.data as { detail?: string })?.detail ??
          err.message ??
          errorMsg;
      } else if (err instanceof Error) {
        errorMsg = err.message;
      }
      window.updateNodeData(id, { error: errorMsg, isGenerating: false });
    }
  };

  // Group models for optgroup rendering
  const grouped = GROUP_ORDER.map((g) => ({
    group: g,
    models: MODELS.filter((m) => m.group === g),
  }));

  return (
    <div className="w-[340px] bg-[#12121a]/80 backdrop-blur-xl rounded-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.6)] group transition-all duration-300 hover:shadow-[0_8px_32px_rgba(139,92,246,0.15)] ring-1 ring-white/5 relative">
      
      {/* Animated Gradient Border Layer if Generating */}
      {data.isGenerating && (
        <div className="absolute inset-0 bg-gradient-to-r from-violet-500/0 via-violet-500/50 to-violet-500/0 opacity-30 animate-[spin_2s_linear_infinite] blur-xl rounded-2xl" />
      )}

      {/* Header */}
      <div className="relative px-4 py-3 flex items-center justify-between border-b border-white/5 bg-gradient-to-r from-violet-500/10 to-transparent rounded-t-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center text-violet-400">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h3 className="text-white/80 font-medium text-sm tracking-wide">
            AI Result
          </h3>
          {selectedModelInfo && (
            <span className="ml-2 text-[9px] px-2 py-0.5 rounded-full bg-black/40 text-white/40 font-mono ring-1 ring-white/10 shadow-inner">
              {selectedModelInfo.type === "image"
                ? "→ IMG"
                : selectedModelInfo.type === "video"
                  ? "→ VID"
                  : "→ TXT"}
            </span>
          )}
        </div>
        
        {/* Delete button */}
        <button
          onClick={handleDelete}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-white/40 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all z-10"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 relative z-10">
        {/* Model selector */}
        <div>
          <label className="block text-[10px] font-medium text-white/50 mb-1.5 uppercase tracking-wider">
            Model
          </label>
          <div className="relative">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="nodrag w-full pl-3 pr-8 py-2.5 text-xs bg-black/40 text-white/90 border border-white/10 rounded-xl appearance-none focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500/50 transition-colors custom-scrollbar"
            >
              {grouped.map(({ group, models }) => (
                <optgroup
                  key={group}
                  label={`―― ${group} ――`}
                  className="bg-[#1a1a24] text-violet-400/70 font-semibold"
                >
                  {models.map((m) => (
                    <option
                      key={m.value}
                      value={m.value}
                      className="bg-[#12121a] text-white/80 font-normal"
                    >
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={data.isGenerating}
          className={`relative w-full py-2.5 px-4 rounded-xl text-xs font-semibold overflow-hidden transition-all duration-300 ${
            data.isGenerating
              ? "bg-white/5 text-white/30 border border-white/5 shadow-inner cursor-wait"
              : "bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white border border-violet-500/50 shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.5)]"
          }`}
        >
          {data.isGenerating && (
            <div className="absolute inset-0 bg-white/5 animate-pulse" />
          )}
          <div className="relative flex items-center justify-center gap-2">
            {data.isGenerating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-violet-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="tracking-wide">
                  {selectedModelInfo?.type === "video"
                    ? "Generating Video..."
                    : "Processing..."}
                </span>
              </>
            ) : (
              <span className="tracking-widest uppercase">Generate</span>
            )}
          </div>
        </button>

        {/* Error */}
        {data.error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex gap-2 items-start shadow-inner">
            <svg className="w-4 h-4 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-xs text-red-300/90 leading-relaxed font-medium">
              {data.error}
            </p>
          </div>
        )}

        {/* Output */}
        {data.output && !data.error && (
          <div className="rounded-xl overflow-hidden border border-white/10 bg-black/40 shadow-inner">
            <div className="bg-white/5 py-1.5 px-3 border-b border-white/5 flex justify-between items-center">
              <span className="text-[9px] uppercase tracking-widest text-white/40 font-semibold">Output</span>
            </div>
            
            {data.outputType === "image" ? (
              <div className="relative group/output">
                <img
                  src={data.output}
                  alt="AI Generated"
                  className="w-full object-cover transition-transform duration-500 group-hover/output:scale-[1.02]"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/output:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                  <a
                    href={data.output}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg px-3 py-1.5 backdrop-blur-md border border-white/20 transition-all font-medium text-xs shadow-xl"
                  >
                    View Original
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>
            ) : data.outputType === "video" ? (
              <video
                src={data.output}
                controls
                className="nodrag nowheel w-full bg-black"
                style={{ maxHeight: "240px" }}
              />
            ) : (
              <div className="nodrag nowheel p-3 max-h-56 overflow-y-auto custom-scrollbar">
                <p className="text-xs text-white/80 whitespace-pre-wrap leading-relaxed font-sans cursor-text selection:bg-violet-500/30">
                  {data.output}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-violet-500 border-2 border-[#12121a]"
        id="input"
      />

      {/* Output handle — for chaining */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-fuchsia-500 border-2 border-[#12121a]"
        id="output"
      />
    </div>
  );
}

export default memo(ResultNode);
