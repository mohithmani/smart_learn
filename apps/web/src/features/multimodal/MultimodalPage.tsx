import type { ImageAskResponse, PresignedUploadRecord } from '@focusly/shared';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

export function MultimodalPage() {
  const { accessToken, user } = useAuthStore();
  const [fileName, setFileName] = useState('study-notes.png');
  const [mimeType, setMimeType] = useState('image/png');
  const [upload, setUpload] = useState<PresignedUploadRecord | null>(null);
  const [mode, setMode] = useState<'vision' | 'ocr' | 'handwriting'>('vision');
  const [question, setQuestion] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [imageResult, setImageResult] = useState<ImageAskResponse | null>(null);

  const [language, setLanguage] = useState('en');
  const [micConsent, setMicConsent] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePresign(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!accessToken) {
      setError('Please sign in to request a signed upload URL.');
      return;
    }
    try {
      const res = await apiRequest<{ upload: PresignedUploadRecord }>('/uploads/presign', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          fileName,
          mimeType,
          sizeBytes: 102400,
          purpose: 'study_image',
        }),
      });
      setUpload(res.upload);
      setNotice(`Signed upload prepared (${res.upload.retentionDays}-day retention).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to presign upload');
    }
  }

  async function handleImageAsk(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!accessToken || !upload) return;
    try {
      const res = await apiRequest<ImageAskResponse>('/images/ask', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          uploadId: upload.uploadId,
          mode,
          question,
          consentToAiProcessing: aiConsent,
        }),
      });
      setImageResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to analyze image/document');
    }
  }

  async function handleVoiceTranscribe() {
    setError(null);
    if (!accessToken) {
      setError('Please sign in to use voice features.');
      return;
    }
    try {
      await apiRequest('/voice/transcribe', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          language,
          microphoneConsent: micConsent,
        }),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Voice provider unavailable');
    }
  }

  return (
    <PageSection
      title="Image, Document & Voice Studio"
      description="Signed object-storage uploads, Gemma vision/OCR with handwriting uncertainty, and consent-gated voice I/O."
      stageTag="Step 15 (Release 2)"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to upload study images, run OCR, or use voice tools.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>1. Secure Signed Upload</CardTitle>
          <CardDescription>
            MIME type, max 10 MB size, malware scan status, and 30-day retention policy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePresign} className="grid gap-4 sm:grid-cols-3">
            <Input
              label="File Name"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              required
            />
            <Select
              label="MIME Type"
              value={mimeType}
              onChange={(e) => setMimeType(e.target.value)}
              options={[
                { value: 'image/png', label: 'PNG Image (image/png)' },
                { value: 'image/jpeg', label: 'JPEG Image (image/jpeg)' },
                { value: 'application/pdf', label: 'PDF Document (application/pdf)' },
              ]}
            />
            <div className="flex items-end">
              <Button type="submit">Prepare Signed Upload</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Image / OCR / Handwriting Q&amp;A</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleImageAsk} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Analysis Mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as 'vision' | 'ocr' | 'handwriting')}
                options={[
                  { value: 'vision', label: 'Gemma Vision (Diagrams & Photos)' },
                  { value: 'ocr', label: 'OCR (Text-Heavy Scans)' },
                  { value: 'handwriting', label: 'Handwriting (Preserves Uncertainty)' },
                ]}
              />
              <Input
                label="Question about uploaded file"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about a diagram, formula, or text..."
                required
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={aiConsent}
                onChange={(e) => setAiConsent(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              <span>I consent to AI vision/OCR processing of this file</span>
            </label>
            <Button type="submit" disabled={!upload}>
              Analyze Uploaded File
            </Button>
          </form>

          {imageResult && (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
              <div className="flex items-center gap-2">
                <Badge tone="brand">{imageResult.mode}</Badge>
                <Badge tone={imageResult.confidence === 'low' ? 'warning' : 'success'}>
                  {imageResult.confidence} confidence
                </Badge>
              </div>
              <p className="mt-2 text-slate-800">{imageResult.answer}</p>
              {imageResult.uncertaintyNotice && (
                <p className="mt-1 text-xs text-amber-800">{imageResult.uncertaintyNotice}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Voice Input &amp; Speech Synthesis</CardTitle>
          <CardDescription>
            Requires explicit microphone consent and language selection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Voice Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              options={[
                { value: 'en', label: 'English (en)' },
                { value: 'es', label: 'Spanish (es)' },
                { value: 'fr', label: 'French (fr)' },
                { value: 'hi', label: 'Hindi (hi)' },
              ]}
            />
            <div className="flex items-end">
              <Button variant="outline" onClick={handleVoiceTranscribe}>
                Start Speech-to-Text
              </Button>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={micConsent}
              onChange={(e) => setMicConsent(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <span>I grant explicit microphone consent for speech-to-text</span>
          </label>
        </CardContent>
      </Card>
    </PageSection>
  );
}
