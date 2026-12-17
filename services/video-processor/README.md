# Focusly Video Processing Service (Python FastAPI)

Provides permitted YouTube transcript retrieval, segmented FFmpeg audio/keyframe extraction, Whisper speech-to-text fallback (for permitted local/licensed media), and local Ollama Gemma 3 4B visual + transcript summarization.

## Prerequisites

- Python 3.10+
- `ffmpeg` on system PATH (for audio & keyframe extraction)
- Ollama running at `http://localhost:11434` with `gemma3:4b` pulled (`ollama pull gemma3:4b`)

## Run Locally

```powershell
cd services/video-processor
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```
