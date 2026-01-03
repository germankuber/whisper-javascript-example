import { pipeline, env } from '@xenova/transformers';

// Configure to use remote models from Hugging Face CDN
env.allowLocalModels = false;
env.useBrowserCache = true;

class WhisperClient {
  constructor() {
    this.transcriber = null;
  }

  async initialize(onProgress) {
    this.transcriber = await pipeline(
      'automatic-speech-recognition',
      'Xenova/whisper-tiny.en',
      {
        progress_callback: onProgress
      }
    );
  }

  async transcribe(audioData) {
    if (!this.transcriber) {
      throw new Error('Whisper not initialized');
    }
    const result = await this.transcriber(audioData, {
      chunk_length_s: 30,
      stride_length_s: 5,
    });
    return result.text;
  }
}

// Audio recording and processing
class AudioRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.mediaRecorder = new MediaRecorder(this.stream);
    this.audioChunks = [];

    this.mediaRecorder.ondataavailable = (event) => {
      this.audioChunks.push(event.data);
    };

    this.mediaRecorder.start();
  }

  stop() {
    return new Promise((resolve) => {
      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        const audioData = await this.processAudio(audioBlob);
        this.stream.getTracks().forEach(track => track.stop());
        resolve(audioData);
      };
      this.mediaRecorder.stop();
    });
  }

  async processAudio(audioBlob) {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioContext = new AudioContext({ sampleRate: 16000 });
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // Convert to mono Float32Array
    const audioData = audioBuffer.getChannelData(0);

    await audioContext.close();
    return audioData;
  }
}

// UI Controller
const statusEl = document.getElementById('status');
const progressBar = document.getElementById('progressBar');
const recordBtn = document.getElementById('recordBtn');
const transcriptionEl = document.getElementById('transcription');

const whisper = new WhisperClient();
const recorder = new AudioRecorder();
let isRecording = false;

// Initialize Whisper
async function init() {
  try {
    await whisper.initialize((progress) => {
      if (progress.status === 'progress') {
        const percent = Math.round(progress.progress);
        progressBar.style.width = `${percent}%`;
        statusEl.textContent = `Loading model: ${percent}%`;
      } else if (progress.status === 'done') {
        progressBar.style.width = '100%';
      }
    });

    statusEl.textContent = 'Ready! Click to start recording.';
    recordBtn.disabled = false;
  } catch (error) {
    statusEl.textContent = `Error loading model: ${error.message}`;
    console.error(error);
  }
}

// Handle recording
recordBtn.addEventListener('click', async () => {
  if (!isRecording) {
    // Start recording
    try {
      await recorder.start();
      isRecording = true;
      recordBtn.textContent = 'Stop Recording';
      recordBtn.classList.add('recording');
      statusEl.textContent = 'Recording... Click to stop.';
    } catch (error) {
      statusEl.textContent = `Microphone error: ${error.message}`;
    }
  } else {
    // Stop recording and transcribe
    isRecording = false;
    recordBtn.textContent = 'Start Recording';
    recordBtn.classList.remove('recording');
    statusEl.textContent = 'Transcribing...';
    recordBtn.disabled = true;

    try {
      const audioData = await recorder.stop();
      const text = await whisper.transcribe(audioData);
      transcriptionEl.textContent = text;
      statusEl.textContent = 'Done! Click to record again.';
    } catch (error) {
      statusEl.textContent = `Transcription error: ${error.message}`;
      console.error(error);
    }

    recordBtn.disabled = false;
  }
});

// Start initialization
init();
