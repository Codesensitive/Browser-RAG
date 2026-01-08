# 🧠 Browser RAG

**100% Local AI-Powered Document Q&A – Runs Entirely in Your Browser**

[![WebGPU](https://img.shields.io/badge/WebGPU-Enabled-brightgreen)](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API)
[![WebLLM](https://img.shields.io/badge/Powered%20by-WebLLM-blue)](https://github.com/mlc-ai/web-llm)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A fully browser-based Retrieval-Augmented Generation (RAG) application that processes PDFs and answers questions using local LLMs. **No API keys, no backend servers, no data leaves your device.**

![Browser RAG Screenshot](screenshots/demo.png)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔒 **100% Private** | All processing happens locally in your browser. No data is sent to any server. |
| ⚡ **WebGPU Acceleration** | Harnesses your GPU for fast LLM inference via WebGPU. |
| 📄 **PDF Processing** | Upload and extract text from PDF documents using pdf.js. |
| 🔍 **Semantic Search** | Uses local embeddings (Transformers.js) for intelligent document retrieval. |
| 💬 **Streaming Responses** | Real-time token streaming for a responsive chat experience. |
| 🎨 **Premium UI** | Modern glassmorphism design with dark theme. |
| 🛑 **Stop Generation** | Interrupt AI responses at any time. |
| 🗑️ **Clear Context** | Reset documents and chat history with one click. |

---

## 🚀 Quick Start

### Prerequisites

- **Chrome 113+** or **Edge 113+** (WebGPU required)
- A modern GPU (NVIDIA GTX 1060+ or equivalent recommended)
- Python 3.x (for local HTTP server)

### Running Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/Browser-RAG.git
   cd Browser-RAG
   ```

2. **Start a local HTTP server:**
   ```bash
   python -m http.server 8000
   ```

3. **Open in your browser:**
   ```
   http://localhost:8000
   ```

4. **Initialize the AI:**
   - Select a model from the dropdown
   - Click "🚀 Initialize Local AI"
   - Wait for the model to download and cache (first run only)

5. **Upload a PDF and start asking questions!**

---

## 🤖 Available Models

| Model | Size | Speed | Best For |
|-------|------|-------|----------|
| **Llama 3.2 1B** | ~700MB | ⚡⚡⚡ | Fast, accurate responses |
| **Qwen2.5 0.5B** | ~350MB | ⚡⚡⚡⚡ | Ultra-lightweight, quick answers |
| **SmolLM2 360M** | ~250MB | ⚡⚡⚡⚡⚡ | Instant loading, minimal RAM |
| **Llama 3.1 8B** | ~4.5GB | ⚡ | Maximum accuracy and reasoning |
| **Gemma 2 2B** | ~1.5GB | ⚡⚡ | Balanced performance |
| **Phi 3.5 Mini** | ~2.5GB | ⚡⚡ | Strong reasoning, medium size |

> **Note:** Models are cached in your browser after the first download. Subsequent loads are instant.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (Client)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐   │
│  │   pdf.js     │    │ Transformers │    │     WebLLM       │   │
│  │   ────────   │    │     .js      │    │    ────────      │   │
│  │ PDF → Text   │    │  Embeddings  │    │  LLM Inference   │   │
│  └──────┬───────┘    └──────┬───────┘    └────────┬─────────┘   │
│         │                   │                      │             │
│         ▼                   ▼                      ▼             │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                    RAG Pipeline (app.js)                    │ │
│  │  ┌─────────┐   ┌───────────────┐   ┌────────────────────┐  │ │
│  │  │ Chunker │ → │ Vector Store  │ → │ Context Retrieval  │  │ │
│  │  └─────────┘   │ (In-Memory)   │   └────────────────────┘  │ │
│  │                └───────────────┘                            │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                     Premium UI (HTML/CSS)                   │ │
│  │  • Glassmorphism Design  • Streaming Chat  • Dark Theme    │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                   │
├─────────────────────────────────────────────────────────────────┤
│                         WebGPU / GPU                             │
└─────────────────────────────────────────────────────────────────┘
```

### How It Works

1. **PDF Upload**: User uploads a PDF file.
2. **Text Extraction**: `pdf.js` extracts text content from the PDF.
3. **Chunking**: Text is split into overlapping chunks (500 words, 50-word overlap).
4. **Embedding**: Each chunk is converted to a vector using `Transformers.js` (all-MiniLM-L6-v2).
5. **User Query**: User asks a question.
6. **Retrieval**: The query is embedded and compared against document chunks using cosine similarity.
7. **Context Building**: Top 3 most relevant chunks are selected as context.
8. **Generation**: The query + context is sent to the local LLM (via WebLLM) for answer generation.
9. **Streaming**: Tokens are streamed to the UI in real-time.

---

## 📁 Project Structure

```
Browser-RAG/
├── index.html      # Main HTML page
├── style.css       # Premium dark theme CSS
├── app.js          # RAG logic, WebLLM integration
├── README.md       # This file
└── screenshots/    # Demo images
```

---

## 🛠️ Technologies Used

| Technology | Purpose |
|------------|---------|
| [WebLLM](https://github.com/mlc-ai/web-llm) | In-browser LLM inference via WebGPU |
| [Transformers.js](https://huggingface.co/docs/transformers.js) | Local text embeddings |
| [pdf.js](https://mozilla.github.io/pdf.js/) | PDF text extraction |
| WebGPU | GPU-accelerated computation |
| IndexedDB | Model weight caching |

---

## ⚠️ Requirements & Limitations

### Requirements
- **WebGPU-enabled browser** (Chrome 113+, Edge 113+)
- **Sufficient GPU VRAM** (2GB+ for small models, 8GB+ for large models)
- **Stable internet** (first-time model download only)

### Limitations
- Does not work in Firefox or Safari (no WebGPU support yet)
- Large models may be slow on integrated GPUs
- PDF extraction quality depends on the PDF structure

---

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [MLC AI](https://mlc.ai/) for WebLLM
- [Hugging Face](https://huggingface.co/) for Transformers.js and model hosting
- [Mozilla](https://mozilla.org/) for pdf.js

---

**Made with ❤️ for privacy-conscious AI users**
