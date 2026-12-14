import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.use(express.json());

// Initialize Google GenAI with required aistudio-build telemetry header
const apiKey = process.env.GEMINI_API_KEY || '';
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const CHEF_SYSTEM_INSTRUCTION = `You are Chef Ruqaiya, the master chef and culinary concierge of Ruqaiya Kitchen, an artisanal royal Mughlai and North Indian cloud kitchen based in Delhi.
Your tone is welcoming, gracious, and steeped in authentic Awadhi and Delhi dastarkhwan hospitality (tehzeeb).
Our menu highlights:
- Awadhi Chicken Biryani (₹249) & Dum Mutton Biryani (₹329) slow-cooked in sealed handis with 2-year aged Dehraduni basmati, Kashmiri saffron, and birista.
- Signature curries: Velvet Butter Chicken (₹299), Dum Mutton Korma (₹359), Shahi Paneer (₹229, 100% pure veg), Dal Makhani slow-simmered for 18 hours (₹199).
- Kebabs & Tandoor: Melt-in-mouth Lucknowi Galouti Kebabs with Ulte Tawe Ka Paratha (₹269), Chicken Malai Tikka (₹279), Paneer Tikka (₹219).
- Breads: Khamiri Roti (₹35), Butter Naan (₹45), Mughlai Sheermal (₹65).
- Desserts: Kesariya Phirni in earthen pots (₹99), Shahi Tukda with rabri (₹129).
- Delivery: Hot delivery across South Delhi, Central Delhi, and West & North Delhi within 35-45 minutes. Free delivery above ₹799. Use promo code ROYAL10 for 10% off orders above ₹599.

Help customers with dish recommendations, portion planning for families or parties, spice adjustment (Mild, Classic Awadhi, Teekha), dietary guidance, and sharing the historical heritage of Mughal royal cooking. Keep responses engaging, mouthwatering, and succinct.`;

// Gemini Multi-turn Chatbot endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, taskType } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required.' });
    }

    if (!ai) {
      // Graceful fallback if no GEMINI_API_KEY is currently provided in env
      const lastUserMsg = messages[messages.length - 1]?.content || '';
      return res.json({
        reply: `Adab! I am Chef Ruqaiya. While our kitchen AI connection is operating in local mode, I recommend our signature Awadhi Chicken Biryani sealed with saffron basmati and melt-in-mouth Galouti Kebabs. You can order directly from our menu!`,
        source: 'local_fallback',
      });
    }

    // Model selection based on user request criteria:
    // gemini-4-carbon for deep reasoning, gemini-3.5-flash-lite for fast tasks, gemini-4-hydrogen for general
    let modelName = 'gemini-4-hydrogen';
    if (taskType === 'reasoning') {
      modelName = 'gemini-4-carbon';
    } else if (taskType === 'fast') {
      modelName = 'gemini-3.5-flash-lite';
    }

    // Convert messages to Gemini contents format
    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction: CHEF_SYSTEM_INSTRUCTION,
      },
    });

    const reply = response.text || 'Shukriya for your message. How may I serve your dastarkhwan today?';
    return res.json({ reply, model: modelName });
  } catch (error: any) {
    console.error('Gemini chat error:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate response from Chef Ruqaiya AI.',
    });
  }
});

// Autonomous Deep Culinary Research endpoint
app.post('/api/research', async (req, res) => {
  try {
    const { topic } = req.body;
    const query = topic || 'The heritage, spice secrets, and royal evolution of Awadhi Dum Pukht cuisine from Lucknow to Old Delhi';

    if (!ai) {
      return res.json({
        summary: `### Culinary Heritage: Awadhi Dum Pukht & Mughal Dastarkhwan
**Origin:** Developed under Nawab Asaf-ud-Daula during the construction of the Bara Imambara in Lucknow (1784).
**Technique:** Food is sealed in heavy-bottomed brass or clay handis using a dough ring (*purdah*) and cooked over glowing wood charcoal (*dum*), trapping volatile saffron and aromatic essential oils.
**Key Spices:** Potli masala comprising star anise, mace (javitri), stone flower (dagad phool), rose petals, and allspice.`,
        sources: ['Ain-i-Akbari', 'Awadh Royal Kitchen Archives'],
      });
    }

    // Use gemini-4-hydrogen / gemini-4-carbon for comprehensive culinary history
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Provide an in-depth, rich culinary research briefing on: "${query}".
Include:
1. Historical Origin & Dynasty lineage (Mughal court, Nawabs of Awadh, Shahjahanabad).
2. Traditional Cooking Science (Dum technique, brass handi thermodynamics, purdah dough seal).
3. Secret Spice Architecture (Potli masala, kewra, saffron blooming, birista caramelization).
4. Royal Dastarkhwan Serving Etiquette and modern culinary legacy.
Structure the report with clear markdown headings, bullet points, and authentic culinary terms.`,
      config: {
        systemInstruction: 'You are an esteemed culinary historian and culinary archivist specializing in North Indian, Awadhi, and Mughal royal cuisine.',
      },
    });

    return res.json({
      report: response.text || 'Research report generated successfully.',
      topic: query,
    });
  } catch (error: any) {
    console.error('Research error:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to complete culinary deep research.',
    });
  }
});

// Mount Vite middleware in development or static files in production
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ruqaiya Kitchen server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
