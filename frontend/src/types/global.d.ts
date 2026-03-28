export {};

declare global {
  interface Window {
    addPromptNode: () => void;
    addImageNode: () => void;
    addResultNode: () => void;
    clearCanvas: () => void;
    getNode: (id: string) => {
      id: string;
      type?: string;
      position: { x: number; y: number };
      data: Record<string, unknown>;
    } | undefined;
    updateNodeData: (id: string, data: Record<string, unknown>) => void;
  }
}
