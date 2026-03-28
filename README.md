# Node AI Canvas

Visual node-based AI canvas (similar to ComfyUI/n8n) with multi-provider AI support via LiteLLM.

## Features

- 🎨 **Visual Canvas** - Drag-and-drop node-based workflow builder using React Flow
- 🤖 **Multi-Provider AI** - Support for Groq, Gemini, OpenRouter via LiteLLM
- 🔗 **Composable Nodes** - Chain results from multiple AI calls
- 🆓 **Free Tier Friendly** - Works with free API tiers
- 📸 **Vision Support** - Process images and text together

## Project Structure

```
node-ai-ui/
├── backend/                 # Python FastAPI + LiteLLM
│   ├── main.py             # FastAPI app entry
│   ├── routes/
│   │   └── generate.py     # POST /api/generate
│   ├── services/
│   │   └── ai_service.py   # LiteLLM wrapper
│   ├── models/
│   │   └── schemas.py      # Pydantic models
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/                # React + Vite + React Flow
    ├── src/
    │   ├── components/
    │   │   ├── Canvas.tsx
    │   │   ├── Toolbar.tsx
    │   │   ├── ModelSelector.tsx
    │   │   └── nodes/
    │   │       ├── PromptNode.tsx
    │   │       ├── ImageNode.tsx
    │   │       └── ResultNode.tsx
    │   ├── services/
    │   │   └── api.ts
    │   └── App.tsx
    └── package.json
```

## Setup Instructions

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Setup environment variables
cp .env.example .env
# Edit .env and add your API keys:
# - GROQ_API_KEY (https://console.groq.com/keys)
# - GEMINI_API_KEY (https://aistudio.google.com/apikey)
# - OPENROUTER_API_KEY (https://openrouter.ai/keys)

# Start server
uvicorn main:app --reload --port 8000
```

Backend will be available at: http://localhost:8000  
API Docs at: http://localhost:8000/docs

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend will be available at: http://localhost:5173

## Node Types

| Node | Color | Description |
|------|-------|-------------|
| **Prompt Node** | Blue | Text input for prompts |
| **Image Node** | Green | Upload images/videos (base64) |
| **Result Node** | Purple | AI processing + output (chainable) |

## Usage

1. **Add Nodes** - Click buttons in the Toolbar to add nodes
2. **Connect Nodes** - Drag from output handle (right) to input handle (left)
3. **Configure** - 
   - Prompt Node: Type your text
   - Image Node: Upload image/video
   - Result Node: Select AI model
4. **Generate** - Click "Generate" in Result Node
5. **Chain** - Connect Result output to another Result node for multi-step workflows

## Available AI Models

- `groq/llama-3.2-11b-vision-preview` - Vision + Text (Free tier)
- `groq/llama-3.3-70b-versatile` - Text only (Free tier)
- `gemini/gemini-1.5-flash` - Vision + Text + Video (Free tier)
- `openrouter/meta-llama/llama-3.2-11b-vision-instruct:free` - Vision (Free tier)

## Example Workflows

### Simple Text Generation
```
[Prompt] → [Result]
```

### Vision Analysis
```
[Prompt: "Describe this image"] + [Image] → [Result]
```

### Multi-Step Chain
```
[Prompt 1] → [Result 1] → [Result 2]
                      ↑
[Prompt 2: "Expand on this"]
```

## API Endpoints

### POST /api/generate

```json
{
  "model": "groq/llama-3.2-11b-vision-preview",
  "content": [
    { "type": "text", "text": "Describe this image" },
    { "type": "image_url", "image_url": { "url": "data:image/png;base64,..." }}
  ]
}
```

Response:
```json
{
  "result": "The image shows..."
}
```

## Troubleshooting

### Backend won't start
- Ensure Python 3.11+ is installed
- Check virtual environment is activated
- Verify `.env` file exists with API keys

### Frontend can't connect to backend
- Ensure backend is running on port 8000
- Check CORS settings in `backend/main.py`

### AI requests failing
- Verify API keys in `.env` are correct
- Check API key has remaining free tier quota
- Review error message in Result Node

## License

MIT
