
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import cors from 'cors';

// Carrega as variáveis de ambiente do arquivo .env
dotenv.config();

// Pega a chave de API do ambiente seguro do servidor.
const apiKey = "AIzaSyDo-cB-kgkWERn1HmE1pk6VJ00SC7ISMVU";
if (!apiKey) {
  throw new Error("GEMINI_API_KEY não encontrada. Verifique seu arquivo .env no diretório do backend.");
}

const ai = new GoogleGenAI({ apiKey });

const app = express();
const port = 3001; // A porta onde o guardião vai operar

// Configurações essenciais do servidor
app.use(cors()); // Permite que seu frontend (ex: http://localhost:5173) converse com este backend.
app.use(express.json({ limit: '10mb' })); // Permite que o servidor entenda JSON e aumenta o limite para upload de imagens.

// === ENDPOINTS SEGUROS ===

// Endpoint para streaming de texto (Chatbot)
app.post('/api/gemini/stream', async (req, res) => {
  try {
    const { prompt, systemInstruction } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'O prompt é obrigatório.' });
    }

    const responseStream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { systemInstruction },
    });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    for await (const chunk of responseStream) {
      res.write(chunk.text);
    }
    res.end();
  } catch (error) {
    console.error("Erro no endpoint de streaming:", error);
    res.status(500).send("Erro interno do servidor ao contatar a IA.");
  }
});

// Endpoint para gerar imagens (Posts)
app.post('/api/gemini/image', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: 'O prompt é obrigatório.' });
        }
        
        const enhancedPrompt = `A futuristic, cyberpunk-style, neon-lit, cinematic photograph of: ${prompt}. High detail, high quality, 8k.`;
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: enhancedPrompt,
            config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: '4:3' },
        });

        const base64ImageBytes = response.generatedImages[0].image.imageBytes;
        const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
        res.json({ imageUrl });

    } catch (error) {
        console.error("Erro no endpoint de geração de imagem:", error);
        res.status(500).json({ error: "Erro interno do servidor ao gerar imagem." });
    }
});

// Endpoint para gerar avatares
app.post('/api/gemini/avatar', async (req, res) => {
    try {
        const { username } = req.body;
        if (!username) {
            return res.status(400).json({ error: 'O nome de usuário é obrigatório.' });
        }
        
        const prompt = `A futuristic, cyberpunk-style avatar for a user named '${username}'. Neon-lit, high detail, headshot, abstract, vector art.`;
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: '1:1' },
        });

        const base64ImageBytes = response.generatedImages[0].image.imageBytes;
        const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
        res.json({ imageUrl });

    } catch (error) {
        console.error("Erro no endpoint de geração de avatar:", error);
        res.status(500).json({ error: "Erro interno do servidor ao gerar avatar." });
    }
});

// Endpoint para gerar código
app.post('/api/gemini/code', async (req, res) => {
    try {
        const { idea, currentHtml, currentCss, currentJs } = req.body;
         const prompt = `
            Você é um desenvolvedor front-end de elite. Um usuário forneceu uma ideia e o código HTML, CSS e JavaScript atual.
            Sua tarefa é modificar o código existente para implementar a ideia do usuário.
            Responda APENAS com um objeto JSON contendo as chaves "html", "css" e "js" com o código atualizado.
            NÃO inclua nenhuma explicação, apenas o JSON. Se a ideia for vaga, use sua criatividade.

            IDÉIA DO USUÁRIO: "${idea}"
            CÓDIGO ATUAL:
            --- HTML ---
            ${currentHtml}
            --- CSS ---
            ${currentCss}
            --- JAVASCRIPT ---
            ${currentJs}
            ---
          `;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                html: { type: Type.STRING },
                css: { type: Type.STRING },
                js: { type: Type.STRING },
              },
              required: ["html", "css", "js"],
            },
          },
        });
        
        // A API já retorna um JSON, então apenas enviamos o texto da resposta.
        res.setHeader('Content-Type', 'application/json');
        res.send(response.text);

    } catch (error) {
        console.error("Erro no endpoint de geração de código:", error);
        res.status(500).json({ error: "Erro interno do servidor ao gerar código." });
    }
});


// Inicia o servidor
app.listen(port, () => {
  console.log(`Servidor backend seguro rodando em http://localhost:${port}`);
  console.log('Aguardando requisições do frontend...');
});


