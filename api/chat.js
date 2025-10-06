export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    const {
      provider = "gemini",
      model = "gemini-1.5-flash",
      apiKey,
      system = "",
      messages = [],
      temperature = 0.5,
      max_tokens = 120
    } = req.body;

    if (!apiKey) {
      return res.status(400).json({ error: "Missing API key" });
    }

    if (provider === "gemini") {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: messages.map(m => ({
              role: m.role === "user" ? "user" : "model",
              parts: [{ text: m.content }]
            })),
            generationConfig: { temperature, maxOutputTokens: max_tokens }
          })
        }
      );
      const data = await resp.json();
      if (!resp.ok) return res.status(resp.status).json(data);
      return res.json({
        reply: data?.candidates?.[0]?.content?.parts?.[0]?.text || ""
      });
    }

    if (provider === "openai") {
      const chat = [];
      if (system) chat.push({ role: "system", content: system });
      for (const m of messages) chat.push({ role: m.role, content: m.content });

      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: chat,
          temperature,
          max_tokens
        })
      });
      const data = await resp.json();
      if (!resp.ok) return res.status(resp.status).json(data);
      return res.json({ reply: data?.choices?.[0]?.message?.content || "" });
    }

    return res.status(400).json({ error: "Unsupported provider" });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
