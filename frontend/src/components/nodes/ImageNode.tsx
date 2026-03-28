import { memo, useCallback, useState, useEffect } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  useNodes,
  useEdges,
} from "@xyflow/react";
import { useDropzone } from "react-dropzone";
import "@xyflow/react/dist/style.css";

export interface ImageNodeData {
  imageFile?: File | null;
  base64?: string | null;
  preview?: string | null;
  label?: string;
}

interface ImageNodeProps {
  id: string;
  data: ImageNodeData;
  selected?: boolean;
}

function ImageNode({ id, data }: ImageNodeProps) {
  const [preview, setPreview] = useState<string | null>(data.preview || null);

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        const base64 = await convertToBase64(file);
        setPreview(base64);
        window.updateNodeData(id, { imageFile: file, base64, preview: base64 });
      }
    },
    [id],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp"],
      "video/*": [".mp4", ".webm", ".mov"],
    },
    multiple: false,
  });

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    window.updateNodeData(id, { imageFile: null, base64: null, preview: null });
  };

  const { setNodes, setEdges } = useReactFlow();
  const nodes = useNodes();
  const edges = useEdges();

  const handleDelete = () => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  };

  const incomingImages = edges
    .filter((e) => e.target === id)
    .map((e) => nodes.find((n) => n.id === e.source))
    .filter(
      (n) =>
        n?.type === "result" &&
        n.data &&
        (n.data as Record<string, unknown>).outputType === "image" &&
        (n.data as Record<string, unknown>).output,
    );

  const incomingUrl =
    incomingImages.length > 0 ? ((incomingImages[0]?.data as Record<string, unknown>).output as string) : null;

  useEffect(() => {
    // If we have an incoming line with an image, auto-assign it to this node's data
    // so it acts as a pass-through/holder for downstream nodes
    if (incomingUrl && incomingUrl !== preview) {
      window.updateNodeData(id, {
        base64: incomingUrl,
        preview: incomingUrl,
        imageFile: null,
      });
    }
  }, [incomingUrl, preview, id]);

  const displayPreview = incomingUrl || preview;

  return (
    <div className="w-72 bg-[#12121a]/80 backdrop-blur-lg rounded-2xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.6)] group transition-all duration-300 hover:shadow-[0_8px_32px_rgba(16,185,129,0.15)] ring-1 ring-white/5">
      {/* Header */}
      <div className="relative px-4 py-3 flex items-center justify-between border-b border-white/5 bg-gradient-to-r from-emerald-500/10 to-transparent rounded-t-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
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
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h3 className="text-white/80 font-medium text-sm tracking-wide">
            Image / Video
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
      <div className="p-4">
        {displayPreview ? (
          <div className="relative group/preview rounded-xl overflow-hidden border border-white/10">
            {displayPreview.startsWith("data:image") ||
            displayPreview.startsWith("http") ? (
              <img
                src={displayPreview}
                alt="Preview"
                className="w-full h-36 object-cover"
              />
            ) : (
              <video
                src={displayPreview}
                className="w-full h-36 object-cover"
                controls
              />
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center">
              {!incomingUrl && (
                <button
                  onClick={handleRemove}
                  className="bg-red-500/90 hover:bg-red-500 text-white rounded-lg px-3 py-1.5 shadow-md flex items-center gap-1.5 text-xs font-medium transition-transform hover:scale-105"
                >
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
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                  Remove
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            {...getRootProps()}
            className={`flex flex-col items-center justify-center h-36 border-2 border-dashed rounded-xl px-4 text-center cursor-pointer transition-all duration-300 ${
              isDragActive
                ? "border-emerald-500/60 bg-emerald-500/10 scale-[1.02]"
                : "border-white/10 hover:border-emerald-500/40 hover:bg-white/5"
            }`}
          >
            <input {...getInputProps()} />
            <div
              className={`p-3 rounded-full mb-3 transition-colors ${isDragActive ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-white/40"}`}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m0-3v12"
                />
              </svg>
            </div>
            <p className="text-xs font-medium text-white/70">
              {isDragActive ? "Drop file here" : "Drop image or video"}
            </p>
            <p className="text-[10px] text-white/40 mt-1">or click to browse</p>
          </div>
        )}
      </div>

      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-emerald-500 border-2 border-[#12121a]"
        id="input"
      />

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-emerald-500 border-2 border-[#12121a]"
        id="output"
      />
    </div>
  );
}

export default memo(ImageNode);
