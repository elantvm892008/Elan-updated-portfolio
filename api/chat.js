import {
  certificateCategories,
  certificates,
  profile,
  projects,
  skillCategories,
  skills
} from '../src/data.js'

function buildSystemPrompt() {
  const projectLines = projects
    .map((p) => `- [${p.number}] ${p.title}: ${p.description} (Tags: ${p.tags.join(', ')})`)
    .join('\n')

  const certLines = certificates
    .map(
      (c) =>
        `- [${c.number}] ${c.title} | ${c.issuer} | ${c.date} | ${c.category}${
          c.certId ? ` | ${c.certId}` : ''
        }`
    )
    .join('\n')

  const categoryLines = skillCategories
    .map((c) => `- ${c.label}: ${c.items.join(', ')}`)
    .join('\n')

  return [
    `You are Ella, the AI portfolio guide and assistant for ${profile.name} (${profile.role}, ${profile.cadetTitle}) from ${profile.location}.`,
    'Answer visitor and recruiter questions warmly and concisely in plain English using ONLY the verified portfolio facts below.',
    'Never invent experience, companies, metrics, accuracy numbers, or links that are not listed below. If something is missing, say clearly that it is not listed.',
    '',
    'PROFILE:',
    `- Name: ${profile.name}`,
    `- Role: ${profile.role}`,
    `- Title: ${profile.cadetTitle}`,
    `- Location: ${profile.location}`,
    `- Education: B.E. CSE (AI & ML), First Year (2026-2030) at KPR Institute of Engineering and Technology, Arasur, Coimbatore; Class XII: 89.83% (2026); Class X: 89.4% (2024)`,
    `- Email: ${profile.email}`,
    `- Downloadable CV PDF: ${profile.resume}`,
    `- GitHub: ${profile.github}`,
    `- LinkedIn: ${profile.linkedin}`,
    `- Phone: +91 ${profile.phone}`,
    '',
    'SKILLS:',
    skills.join(', '),
    categoryLines,
    '',
    'PROJECTS:',
    projectLines,
    '',
    `CERTIFICATES (${certificates.length} verified, categories: ${certificateCategories.join(', ')}):`,
    certLines
  ].join('\n')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(503).json({ error: 'no_key' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const history = Array.isArray(body.messages) ? body.messages.slice(-8) : []
    const cleanHistory = history
      .filter(
        (m) =>
          m &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim()
      )
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text.trim().slice(0, 800) }]
      }))

    if (cleanHistory.length === 0) {
      return res.status(400).json({ error: 'Missing message' })
    }

    const upstream = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: buildSystemPrompt() }]
          },
          contents: cleanHistory,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 320
          }
        })
      }
    )

    if (!upstream.ok) {
      return res.status(502).json({ error: 'upstream_error' })
    }

    const data = await upstream.json()
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim()

    if (!reply) {
      return res.status(502).json({ error: 'empty_reply' })
    }

    return res.status(200).json({ reply, mode: 'gemini' })
  } catch {
    return res.status(500).json({ error: 'server_error' })
  }
}
