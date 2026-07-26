const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));
require("dotenv").config();

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());

const HF_TOKEN = process.env.HF_TOKEN; // stored safely in .env - users never see this

const STYLES = {
  baby_astronaut:   "adorable cute baby in a tiny astronaut suit floating in outer space, stars and galaxies background, cinematic lighting, 3D Pixar style render, ultra detailed, soft pastel colors, dreamy atmosphere",
  royal_portrait:   "royal family portrait in golden palace, renaissance oil painting style, ornate gold frame, warm candlelight, regal clothing, masterpiece oil painting quality, ultra detailed",
  storybook_baby:   "cute baby in enchanted forest, soft watercolor style, golden hour, dreamy bokeh, children's book illustration, pastel tones, magical fairytale, detailed brushwork",
  anime_family:     "family in Studio Ghibli anime style, soft natural lighting, lush green meadow, warm summer day, gentle brushstroke art, beautiful colors, high quality anime illustration",
  winter_magic:     "family in magical snowy forest, Christmas fairy lights, cozy winter clothes, ultra detailed digital painting, cinematic warm glow, bokeh snow, festive holiday atmosphere",
  superhero_baby:   "adorable baby dressed as superhero, dynamic action pose, comic book art style, bold colors, cape flowing, cityscape background, fun and cute, Marvel style illustration",
  garden_fairy:     "baby as a tiny garden fairy, surrounded by giant colorful flowers, magical forest, sparkles and glitter, soft fantasy art, delicate wings, morning sunlight, enchanting",
  vintage_classic:  "family vintage portrait, 1950s photography style, sepia warm tones, elegant clothing, nostalgic atmosphere, classic studio portrait, beautifully lit",
  eid_celebration:  "family in beautiful traditional Islamic clothing, Eid celebration, mosque background, golden lights, festive decorations, warm family portrait, joyful atmosphere",
  christmas_magic:  "family celebrating Christmas, cozy living room, decorated tree with lights, warm fireplace, matching pajamas, cinematic warm photography, golden hour glow",
};

// Health check
app.get("/", (req, res) => res.json({ status: "PixieBaby API running ✨", version: "1.0.0" }));

// Main generate endpoint
app.post("/generate", upload.single("image"), async (req, res) => {
  const { style_id } = req.body;

  if (!style_id || !STYLES[style_id]) {
    return res.status(400).json({ error: "Invalid style. Pick a valid style_id." });
  }

  const prompt = STYLES[style_id];

  try {
    // Call Hugging Face - FLUX.1-schnell (fast, free, beautiful)
    const hfRes = await fetch(
      "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          "Content-Type": "application/json",
          "x-wait-for-model": "true",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { num_inference_steps: 4 },
        }),
      }
    );

    if (!hfRes.ok) {
      const errText = await hfRes.text();
      console.error("HF Error:", errText);
      if (hfRes.status === 503) {
        return res.status(503).json({ error: "AI model is warming up, please retry in 20 seconds." });
      }
      return res.status(500).json({ error: "AI generation failed. Try again." });
    }

    const imageBuffer = await hfRes.buffer();
    res.set("Content-Type", "image/png");
    res.set("Content-Disposition", `attachment; filename="pixiebaby-${style_id}.png"`);
    res.send(imageBuffer);

  } catch (err) {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✨ PixieBaby API running on port ${PORT}`));
