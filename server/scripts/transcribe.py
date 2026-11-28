import sys
import json

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No audio file path provided"}))
        sys.exit(1)

    audio_path = sys.argv[1]
    language = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "auto" else None
    if language and "-" in language:
        language = language.split("-")[0]

    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print(json.dumps({
            "error": "faster-whisper is not installed. Install it with: pip install faster-whisper",
            "code": "ENGINE_UNAVAILABLE"
        }))
        sys.exit(2)

    try:
        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments_iter, info = model.transcribe(audio_path, language=language, beam_size=5)
        segments = []
        full_parts = []
        for seg in segments_iter:
            text = seg.text.strip()
            if text:
                segments.append({
                    "start": round(seg.start, 2),
                    "end": round(seg.end, 2),
                    "text": text,
                    "confidence": round(max(0.0, min(1.0, 1.0 + (seg.avg_logprob or -0.3))), 2)
                })
                full_parts.append(text)

        print(json.dumps({
            "engine": "faster-whisper (CPU base)",
            "language": info.language,
            "fullText": " ".join(full_parts),
            "segments": segments
        }))
    except Exception as e:
        print(json.dumps({"error": str(e), "code": "TRANSCRIPTION_FAILED"}))
        sys.exit(1)

if __name__ == "__main__":
    main()
