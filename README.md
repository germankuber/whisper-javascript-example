# Whisper JavaScript Example

A browser-based speech-to-text transcription app using OpenAI's Whisper model via [Transformers.js](https://github.com/xenova/transformers.js).

## Features

- Record audio directly from your microphone
- Transcribe speech to text in real-time using Whisper
- Runs entirely in the browser (no server required)

## Getting Started

```bash
npm install
npm run dev
```

Then open your browser at the URL shown in the terminal.

## How It Works

1. The app loads the `whisper-tiny.en` model from Hugging Face
2. Click "Start Recording" to capture audio from your microphone
3. Click "Stop Recording" to transcribe the audio
4. The transcription appears on screen

## Tech Stack

- [Transformers.js](https://github.com/xenova/transformers.js) - Run ML models in the browser
- [Vite](https://vitejs.dev/) - Development server and bundler
