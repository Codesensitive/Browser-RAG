/**
 * Browser-Based RAG with WebLLM
 * 100% local AI - no backend, no API keys
 */

// --- Global State ---
let engine = null;        // WebLLM MLCEngine
let embedder = null;      // Transformers.js embedder
let documents = [];       // Array of {name, text, chunks, embeddings}
let isModelLoaded = false;
let isEmbedderLoaded = false;

// --- DOM Elements ---
const webgpuStatus = document.getElementById('webgpu-status');
const modelStatus = document.getElementById('model-status');
const dbStatus = document.getElementById('db-status');
const loadModelBtn = document.getElementById('load-model-btn');
const modelSelect = document.getElementById('model-select');
const progressContainer = document.getElementById('model-progress-container');
const progressBar = document.getElementById('model-progress-bar');
const progressText = document.getElementById('model-progress-text');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const documentList = document.getElementById('document-list');
const chatHistory = document.getElementById('chat-history');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const stopBtn = document.getElementById('stop-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const ragStatus = document.getElementById('rag-status');

// --- Initialization ---
async function init() {
    // Check WebGPU
    if (!navigator.gpu) {
        webgpuStatus.textContent = '❌ WebGPU not supported';
        webgpuStatus.classList.add('error');
        loadModelBtn.disabled = true;
        return;
    }

    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
        webgpuStatus.textContent = '❌ No GPU adapter found';
        webgpuStatus.classList.add('error');
        loadModelBtn.disabled = true;
        return;
    }

    webgpuStatus.textContent = '✅ WebGPU ready';
    webgpuStatus.classList.add('success');

    // Setup event listeners
    setupEventListeners();

    // Pre-load the embedder (smaller, faster)
    loadEmbedder();
}

function setupEventListeners() {
    loadModelBtn.addEventListener('click', loadModel);

    // File upload
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileUpload);
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        handleFiles(e.dataTransfer.files);
    });

    // Chat
    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    stopBtn.addEventListener('click', stopGeneration);
    clearAllBtn.addEventListener('click', clearAllDocuments);
}

// --- Model Loading ---
async function loadModel() {
    const modelId = modelSelect.value;
    loadModelBtn.disabled = true;
    progressContainer.classList.remove('hidden');

    try {
        modelStatus.textContent = '⏳ Initializing...';
        modelStatus.classList.remove('success', 'error');
        modelStatus.classList.add('warning');

        // WebLLM progress callback
        const initProgressCallback = (report) => {
            const progress = Math.round(report.progress * 100);
            progressBar.style.setProperty('--progress', `${progress}%`);
            progressText.textContent = report.text || `Loading... ${progress}%`;
        };

        // Use WebLLM's built-in prebuiltAppConfig for reliable model loading
        // This contains all validated model URLs from the WebLLM team
        engine = await webllm.CreateMLCEngine(modelId, {
            initProgressCallback,
        });

        isModelLoaded = true;
        modelStatus.textContent = `✅ ${modelId.split('-').slice(0, 2).join(' ')} loaded`;
        modelStatus.classList.remove('warning');
        modelStatus.classList.add('success');
        progressContainer.classList.add('hidden');

        // Enable chat if embedder is also ready
        checkReady();

    } catch (err) {
        console.error('Model load error:', err);
        modelStatus.textContent = '❌ Failed to load model';
        modelStatus.classList.add('error');
        progressText.textContent = err.message;
        loadModelBtn.disabled = false;
    }
}

async function loadEmbedder() {
    try {
        dbStatus.textContent = '⏳ Loading embedder...';

        // Use Xenova's Transformers.js for local embeddings
        embedder = await window.transformers.pipeline(
            'feature-extraction',
            'Xenova/all-MiniLM-L6-v2'
        );

        isEmbedderLoaded = true;
        dbStatus.textContent = 'No document loaded';
        checkReady();

    } catch (err) {
        console.error('Embedder load error:', err);
        dbStatus.textContent = '⚠️ Using keyword search only';
    }
}

function checkReady() {
    if (isModelLoaded && documents.length > 0) {
        userInput.disabled = false;
        sendBtn.disabled = false;
        ragStatus.textContent = '✅ Ready to answer';
    }
}

// --- PDF Processing ---
async function handleFileUpload(e) {
    handleFiles(e.target.files);
}

async function handleFiles(files) {
    for (const file of files) {
        if (file.type !== 'application/pdf') continue;
        await processPDF(file);
    }
}

async function processPDF(file) {
    ragStatus.textContent = `Processing ${file.name}...`;

    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items.map(item => item.str).join(' ');
            fullText += `\n[Page ${i}]\n${pageText}`;
        }

        // Chunk the text
        const chunks = chunkText(fullText, 500, 50);

        // Generate embeddings for each chunk
        let embeddings = [];
        if (isEmbedderLoaded) {
            ragStatus.textContent = `Generating embeddings for ${file.name}...`;
            for (let i = 0; i < chunks.length; i++) {
                const output = await embedder(chunks[i], { pooling: 'mean', normalize: true });
                embeddings.push(Array.from(output.data));
                ragStatus.textContent = `Embeddings: ${i + 1}/${chunks.length}`;
            }
        }

        // Store document
        const doc = {
            name: file.name,
            text: fullText,
            chunks,
            embeddings,
            numPages: pdf.numPages
        };
        documents.push(doc);

        // Update UI
        renderDocumentList();
        dbStatus.textContent = `📄 ${documents.length} document(s) indexed`;
        dbStatus.classList.add('success');
        ragStatus.textContent = '✅ Document ready';

        checkReady();

    } catch (err) {
        console.error('PDF processing error:', err);
        ragStatus.textContent = '❌ Failed to process PDF';
    }
}

function chunkText(text, chunkSize = 500, overlap = 50) {
    const words = text.split(/\s+/);
    const chunks = [];

    for (let i = 0; i < words.length; i += chunkSize - overlap) {
        const chunk = words.slice(i, i + chunkSize).join(' ');
        if (chunk.trim()) chunks.push(chunk);
    }

    return chunks;
}

function renderDocumentList() {
    documentList.innerHTML = documents.map((doc, i) => `
        <div class="doc-card ${i === documents.length - 1 ? 'active' : ''}">
            📄 <strong>${doc.name}</strong>
            <small>(${doc.numPages} pages, ${doc.chunks.length} chunks)</small>
        </div>
    `).join('');
}

// --- RAG Query ---
async function sendMessage() {
    const query = userInput.value.trim();
    if (!query || !isModelLoaded || documents.length === 0) return;

    userInput.value = '';
    userInput.disabled = true;
    sendBtn.disabled = true;
    ragStatus.textContent = '🔍 Searching documents...';

    // Add user message to chat
    appendMessage('user', query);

    // UI state for generation
    sendBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');

    try {
        // Retrieve relevant chunks
        const context = await retrieveContext(query, 3);

        // Build prompt
        const prompt = buildRAGPrompt(query, context);

        ragStatus.textContent = '🧠 Generating response...';

        // Stream response from WebLLM
        const responseDiv = appendMessage('assistant', '', true);
        let fullResponse = '';

        const stream = await engine.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            stream: true,
            max_tokens: 1024,
            temperature: 0.7,
        });

        for await (const chunk of stream) {
            const token = chunk.choices[0]?.delta?.content || '';
            fullResponse += token;
            responseDiv.textContent = fullResponse;
            chatHistory.scrollTop = chatHistory.scrollHeight;
        }

        responseDiv.classList.remove('streaming');
        ragStatus.textContent = '✅ Ready';

    } catch (err) {
        if (err.message?.includes('interrupt')) {
            ragStatus.textContent = '⏹️ Generation stopped';
        } else {
            console.error('Query error:', err);
            appendMessage('assistant', `Error: ${err.message}`);
            ragStatus.textContent = '❌ Error';
        }
    }

    sendBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();
}

async function stopGeneration() {
    if (engine) {
        await engine.interruptGenerate();
        ragStatus.textContent = '⏹️ Stopping...';
    }
}

function clearAllDocuments() {
    documents = [];
    chatHistory.innerHTML = `
        <div class="assistant-message">
            History and documents cleared. Ready for a new task!
        </div>
    `;
    renderDocumentList();
    dbStatus.textContent = 'No document loaded';
    dbStatus.classList.remove('success');
    ragStatus.textContent = '🗑️ Cleared';

    userInput.disabled = true;
    sendBtn.disabled = true;
}

async function retrieveContext(query, topK = 3) {
    const allChunks = documents.flatMap(doc =>
        doc.chunks.map((chunk, i) => ({
            text: chunk,
            embedding: doc.embeddings[i],
            source: doc.name
        }))
    );

    if (isEmbedderLoaded && allChunks[0]?.embedding) {
        // Semantic search with embeddings
        const queryOutput = await embedder(query, { pooling: 'mean', normalize: true });
        const queryEmbedding = Array.from(queryOutput.data);

        const scored = allChunks.map(chunk => ({
            ...chunk,
            score: cosineSimilarity(queryEmbedding, chunk.embedding)
        }));

        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, topK);

    } else {
        // Fallback: keyword matching (TF-IDF-like)
        const queryWords = query.toLowerCase().split(/\s+/);
        const scored = allChunks.map(chunk => {
            const chunkLower = chunk.text.toLowerCase();
            const score = queryWords.filter(w => chunkLower.includes(w)).length;
            return { ...chunk, score };
        });

        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, topK);
    }
}

function cosineSimilarity(a, b) {
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function buildRAGPrompt(query, context) {
    const contextStr = context.map((c, i) =>
        `[Source ${i + 1}: ${c.source}]\n${c.text}`
    ).join('\n\n');

    return `You are a helpful assistant. Answer the question based on the following context from the user's documents. If the answer isn't in the context, say so.

CONTEXT:
${contextStr}

QUESTION: ${query}

ANSWER:`;
}

// --- Chat UI ---
function appendMessage(role, content, streaming = false) {
    const div = document.createElement('div');
    div.className = role === 'user' ? 'user-message' : 'assistant-message';
    if (streaming) div.classList.add('streaming');
    div.textContent = content;
    chatHistory.appendChild(div);
    chatHistory.scrollTop = chatHistory.scrollHeight;
    return div;
}

// --- Start ---
init();
