import { useCallback } from "react";
import {
  ReactFlow,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  BackgroundVariant,
  ReactFlowProvider,
  type Node,
  type Edge,
  type Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import PromptNode from "./nodes/PromptNode";
import ImageNode from "./nodes/ImageNode";
import ResultNode from "./nodes/ResultNode";

const nodeTypes = {
  prompt: PromptNode,
  image: ImageNode,
  result: ResultNode,
};

let nodeId = 0;
const getNodePosition = () => ({
  x: Math.random() * 400 + 100,
  y: Math.random() * 400 + 100,
});

function FlowCanvas() {
  const [nodes, setNodes, onNodesChangeInternal] = useNodesState([] as Node[]);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState([] as Edge[]);

  // Expose helpers globally (typed via src/types/global.d.ts)
  window.getNode = (id) => nodes.find((n) => n.id === id);
  window.updateNodeData = (id, newData) => {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, ...newData } } : node,
      ),
    );
  };

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  const addPromptNode = useCallback(() => {
    setNodes((nds) => [
      ...nds,
      {
        id: `prompt-${nodeId++}`,
        type: "prompt",
        position: getNodePosition(),
        data: { prompt: "" },
      },
    ]);
  }, [setNodes]);

  const addImageNode = useCallback(() => {
    setNodes((nds) => [
      ...nds,
      {
        id: `image-${nodeId++}`,
        type: "image",
        position: getNodePosition(),
        data: {},
      },
    ]);
  }, [setNodes]);

  const addResultNode = useCallback(() => {
    setNodes((nds) => [
      ...nds,
      {
        id: `result-${nodeId++}`,
        type: "result",
        position: getNodePosition(),
        data: {},
      },
    ]);
  }, [setNodes]);

  const clearCanvas = useCallback(() => {
    setNodes([]);
    setEdges([]);
    nodeId = 0;
  }, [setNodes, setEdges]);

  window.addPromptNode = addPromptNode;
  window.addImageNode = addImageNode;
  window.addResultNode = addResultNode;
  window.clearCanvas = clearCanvas;

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChangeInternal}
        onEdgesChange={onEdgesChangeInternal}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        snapToGrid
        snapGrid={[15, 15]}
        defaultEdgeOptions={{
          type: "smoothstep",
          animated: true,
          style: { stroke: "#6366f1", strokeWidth: 2 },
        }}
        style={{ background: "#0a0d14" }}
      >
        <Controls />
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#1e293b"
        />
      </ReactFlow>
    </div>
  );
}

export default function Canvas() {
  return (
    <ReactFlowProvider>
      <FlowCanvas />
    </ReactFlowProvider>
  );
}
