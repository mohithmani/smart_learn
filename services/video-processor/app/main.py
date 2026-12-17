from __future__ import annotations

import base64
import glob
import json
import os
import shutil
import subprocess
import tempfile
from typing import Any, Literal, Optional

import httpx
from fastapi import FastAPI
from pydantic import BaseModel, Field

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma3:4b")

app = FastAPI(title="Focusly Video Processing Service", version="0.1.0")


class TranscriptSegment(BaseModel):
    startSeconds: float = Field(ge=0)
    endSeconds: float = Field(ge=0)
    text: str


class AnalyzeUrlRequest(BaseModel):
    youtubeUrl: str
    videoId: str
    permittedMediaPath: Optional[str] = None
    transcriptSegments: list[TranscriptSegment] = Field(default_factory=list)
    segmentDurationSeconds: int = Field(default=180, ge=30, le=600)
    frameIntervalSeconds: int = Field(default=45, ge=15, le=300)


class ProcessingStep(BaseModel):
    step: str
    status: Literal["completed", "skipped", "unavailable", "failed"]
    detail: str


def format_ts(seconds: float) -> str:
    safe = max(0, int(seconds))
    mins, secs = divmod(safe, 60)
    return f"{mins:02d}:{secs:02d}"


def check_tool_available(name: str) -> bool:
    return shutil.which(name) is not None


async def check_ollama_available() -> bool:
    try:
        async with httpx.AsyncClient(timeout=2.5) as client:
            res = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            return res.status_code == 200
    except Exception:
        return False


def try_youtube_transcript_api(video_id: str) -> list[TranscriptSegment]:
    """Fetch official YouTube captions only via youtube-transcript-api if installed."""
    try:
        from youtube_transcript_api import YouTubeTranscriptApi  # type: ignore

        raw = YouTubeTranscriptApi.get_transcript(video_id)
        segments: list[TranscriptSegment] = []
        for entry in raw:
            start = float(entry.get("start", 0.0))
            dur = float(entry.get("duration", 5.0))
            text = str(entry.get("text", "")).strip()
            if text:
                segments.append(
                    TranscriptSegment(
                        startSeconds=start,
                        endSeconds=start + dur,
                        text=text,
                    )
                )
        return segments
    except Exception:
        return []


def transcribe_permitted_media_with_whisper(
    media_path: str, segment_duration: int
) -> tuple[list[TranscriptSegment], str]:
    """Extract audio with FFmpeg and transcribe in segments using Whisper."""
    if not check_tool_available("ffmpeg"):
        return [], "FFmpeg is not installed on PATH."

    try:
        import whisper  # type: ignore
    except Exception:
        return [], "OpenAI Whisper package is not installed."

    with tempfile.TemporaryDirectory() as tmpdir:
        audio_path = os.path.join(tmpdir, "audio.wav")
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            media_path,
            "-vn",
            "-acodec",
            "pcm_s16le",
            "-ar",
            "16000",
            "-ac",
            "1",
            audio_path,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if proc.returncode != 0 or not os.path.exists(audio_path):
            return [], f"FFmpeg audio extraction failed: {proc.stderr[:200]}"

        model = whisper.load_model("base")
        result = model.transcribe(audio_path)
        raw_segments = result.get("segments", [])
        segments: list[TranscriptSegment] = []
        for seg in raw_segments:
            text = str(seg.get("text", "")).strip()
            if text:
                segments.append(
                    TranscriptSegment(
                        startSeconds=float(seg.get("start", 0.0)),
                        endSeconds=float(seg.get("end", 0.0)),
                        text=text,
                    )
                )
        return segments, f"Transcribed {len(segments)} Whisper segments (chunk size {segment_duration}s)."


async def extract_and_analyze_frames(
    media_path: str, frame_interval: int
) -> tuple[list[dict[str, Any]], str]:
    """Extract representative keyframes with FFmpeg and analyze via Ollama Gemma 3 4B."""
    if not check_tool_available("ffmpeg"):
        return [], "FFmpeg is not installed on PATH."
    if not await check_ollama_available():
        return [], "Ollama service is not reachable at OLLAMA_BASE_URL."

    observations: list[dict[str, Any]] = []
    with tempfile.TemporaryDirectory() as tmpdir:
        pattern = os.path.join(tmpdir, "frame_%04d.jpg")
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            media_path,
            "-vf",
            f"fps=1/{frame_interval},scale=640:-1",
            "-q:v",
            "4",
            pattern,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if proc.returncode != 0:
            return [], f"FFmpeg frame extraction failed: {proc.stderr[:200]}"

        frame_files = sorted(glob.glob(os.path.join(tmpdir, "frame_*.jpg")))[:12]
        async with httpx.AsyncClient(timeout=30.0) as client:
            for idx, frame_path in enumerate(frame_files):
                ts_sec = idx * frame_interval
                with open(frame_path, "rb") as f:
                    b64 = base64.b64encode(f.read()).decode("ascii")
                try:
                    resp = await client.post(
                        f"{OLLAMA_BASE_URL}/api/generate",
                        json={
                            "model": OLLAMA_MODEL,
                            "prompt": "Describe the educational diagram, code, or concept shown in this video frame in 1 concise sentence.",
                            "images": [b64],
                            "stream": False,
                        },
                    )
                    if resp.status_code == 200:
                        text = str(resp.json().get("response", "")).strip()
                        if text:
                            observations.append(
                                {
                                    "timestampSeconds": ts_sec,
                                    "timestampLabel": format_ts(ts_sec),
                                    "observation": text,
                                }
                            )
                except Exception:
                    continue

    return observations, f"Analyzed {len(observations)} representative keyframes via {OLLAMA_MODEL}."


async def summarize_with_ollama(
    segments: list[TranscriptSegment], visual_observations: list[dict[str, Any]]
) -> Optional[dict[str, Any]]:
    if not segments or not await check_ollama_available():
        return None

    transcript_text = "\n".join(
        f"[{format_ts(s.startSeconds)}-{format_ts(s.endSeconds)}] ({int(s.startSeconds)}s): {s.text}"
        for s in segments[:60]
    )
    visual_text = "\n".join(
        f"[{v['timestampLabel']}] {v['observation']}" for v in visual_observations
    )

    prompt = (
        "Analyze ONLY the provided transcript and visual observations. "
        "Do NOT invent timestamps outside the provided segments. "
        "Return strict JSON with keys: overview (string), topics (list of {title, startSeconds, endSeconds, description}), "
        "importantConcepts (list of strings), keyExplanations (list of strings), "
        "examplesDiscussed (list of strings), finalTakeaways (list of strings).\n\n"
        f"Transcript:\n{transcript_text}\n\n"
        f"Visual Observations:\n{visual_text or 'None'}"
    )

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "format": "json",
                    "stream": False,
                },
            )
            if resp.status_code == 200:
                raw_text = str(resp.json().get("response", "")).strip()
                return json.loads(raw_text)
    except Exception:
        return None
    return None


@app.get("/health")
async def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "ffmpegAvailable": check_tool_available("ffmpeg"),
        "ollamaAvailable": await check_ollama_available(),
        "ollamaModel": OLLAMA_MODEL,
    }


@app.post("/analyze-url")
async def analyze_url(req: AnalyzeUrlRequest) -> dict[str, Any]:
    steps: list[ProcessingStep] = []
    segments = list(req.transcriptSegments)

    if segments:
        steps.append(
            ProcessingStep(
                step="Transcript Retrieval",
                status="completed",
                detail=f"Loaded {len(segments)} authorized transcript segments.",
            )
        )
    else:
        fetched = try_youtube_transcript_api(req.videoId)
        if fetched:
            segments = fetched
            steps.append(
                ProcessingStep(
                    step="Transcript Retrieval",
                    status="completed",
                    detail=f"Retrieved {len(segments)} caption segments.",
                )
            )
        else:
            steps.append(
                ProcessingStep(
                    step="Transcript Retrieval",
                    status="unavailable",
                    detail="No captions/transcript available via permitted API.",
                )
            )

    # Whisper audio fallback ONLY for permitted local/licensed media
    if not segments:
        if req.permittedMediaPath and os.path.exists(req.permittedMediaPath):
            stt_segments, stt_detail = transcribe_permitted_media_with_whisper(
                req.permittedMediaPath, req.segmentDurationSeconds
            )
            if stt_segments:
                segments = stt_segments
                steps.append(
                    ProcessingStep(
                        step="Audio Speech-to-Text (Whisper)",
                        status="completed",
                        detail=stt_detail,
                    )
                )
            else:
                steps.append(
                    ProcessingStep(
                        step="Audio Speech-to-Text (Whisper)",
                        status="unavailable",
                        detail=stt_detail,
                    )
                )
        else:
            steps.append(
                ProcessingStep(
                    step="Audio Speech-to-Text (Whisper)",
                    status="skipped",
                    detail="Skipped: no permitted local media file provided (YouTube media is not downloaded without permission).",
                )
            )

    # Representative frame extraction + Gemma 3 4B visual analysis for permitted media
    visual_observations: list[dict[str, Any]] = []
    if req.permittedMediaPath and os.path.exists(req.permittedMediaPath):
        visual_observations, frame_detail = await extract_and_analyze_frames(
            req.permittedMediaPath, req.frameIntervalSeconds
        )
        steps.append(
            ProcessingStep(
                step="Frame Extraction & Visual Analysis (FFmpeg + Gemma 3 4B)",
                status="completed" if visual_observations else "unavailable",
                detail=frame_detail,
            )
        )
    else:
        steps.append(
            ProcessingStep(
                step="Frame Extraction & Visual Analysis (FFmpeg + Gemma 3 4B)",
                status="skipped",
                detail="Skipped: visual frame extraction requires a permitted local media stream.",
            )
        )

    if not segments:
        steps.append(
            ProcessingStep(
                step="Structured Video Summary",
                status="unavailable",
                detail="Cannot generate timestamps or summary without a permitted transcript.",
            )
        )
        return {
            "videoId": req.videoId,
            "transcriptAvailable": False,
            "overview": None,
            "topics": [],
            "importantConcepts": [],
            "keyExplanations": [],
            "examplesDiscussed": [],
            "finalTakeaways": [],
            "visualObservations": visual_observations,
            "processingSteps": [s.model_dump() for s in steps],
        }

    ollama_summary = await summarize_with_ollama(segments, visual_observations)
    if ollama_summary:
        steps.append(
            ProcessingStep(
                step="Structured Video Summary (Gemma 3 4B)",
                status="completed",
                detail="Combined transcript and visual observations into structured summary.",
            )
        )
        return {
            "videoId": req.videoId,
            "transcriptAvailable": True,
            "overview": ollama_summary.get("overview"),
            "topics": ollama_summary.get("topics", []),
            "importantConcepts": ollama_summary.get("importantConcepts", []),
            "keyExplanations": ollama_summary.get("keyExplanations", []),
            "examplesDiscussed": ollama_summary.get("examplesDiscussed", []),
            "finalTakeaways": ollama_summary.get("finalTakeaways", []),
            "visualObservations": visual_observations,
            "processingSteps": [s.model_dump() for s in steps],
        }

    steps.append(
        ProcessingStep(
            step="Structured Video Summary",
            status="completed",
            detail="Structured directly from authorized transcript segments.",
        )
    )
    return {
        "videoId": req.videoId,
        "transcriptAvailable": True,
        "overview": " ".join(s.text for s in segments),
        "topics": [
            {
                "title": f"Segment {i + 1}",
                "startSeconds": int(s.startSeconds),
                "endSeconds": int(s.endSeconds),
                "description": s.text,
            }
            for i, s in enumerate(segments)
        ],
        "importantConcepts": [],
        "keyExplanations": [s.text for s in segments],
        "examplesDiscussed": [],
        "finalTakeaways": [],
        "visualObservations": visual_observations,
        "processingSteps": [s.model_dump() for s in steps],
    }

