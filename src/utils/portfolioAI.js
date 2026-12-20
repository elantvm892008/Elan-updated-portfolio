import { certificates, profile, projects, skillCategories, skills } from '../data'

export const STARTER_PROMPTS = [
  'Give me a quick tour',
  'Summarize your AI projects',
  'Which certificates do you have?',
  'How can I contact you?'
]

export const TOUR_STEPS = [
  {
    id: 'intro',
    label: 'Introduction',
    ratio: 0,
    durationMs: 6200,
    text: `Hello, I am Ella. I will guide you through the portfolio of ${profile.name} — ${profile.role} and ${profile.cadetTitle} from Tamil Nadu, India.`
  },
  {
    id: 'about',
    label: 'Focus',
    ratio: 0.12,
    durationMs: 5600,
    text: 'Elan designs and engineers machine learning models, natural language classifiers, and real-time OpenCV computer vision tools in Python.'
  },
  {
    id: 'work-ml',
    label: 'Predictive & NLP Work',
    ratio: 0.25,
    durationMs: 6200,
    text: 'First in Selected Work is Student Marks Prediction using Pandas and scikit-learn regression, alongside NLP-based Email Spam Detection.'
  },
  {
    id: 'work-vision',
    label: 'Recommender & Vision',
    ratio: 0.46,
    durationMs: 6400,
    text: 'Next are his Movie Recommendation System, a lightweight Python AI Chatbot, and real-time Face Detection built with OpenCV.'
  },
  {
    id: 'skills',
    label: 'The Toolkit',
    ratio: 0.62,
    durationMs: 5800,
    text: 'In the 3D Toolkit, you can filter skills across AI and ML, Python Data Analysis, Computer Vision, Robotics, and Cybersecurity.'
  },
  {
    id: 'numbers',
    label: 'Credentials & NCC',
    ratio: 0.74,
    durationMs: 5600,
    text: 'Elan studies Artificial Intelligence and Machine Learning at KPR Institute of Engineering and Technology while serving as a 2TN Naval Cadet.'
  },
  {
    id: 'certificates',
    label: 'Certificates',
    ratio: 0.875,
    durationMs: 6800,
    certIndex: 0,
    text: `Here in Certificates, you can inspect all ${certificates.length} verified records — including IBM SkillsBuild, AWS Cloud Practitioner, Google Gemini, MATLAB, and Smart India Hackathon.`
  },
  {
    id: 'contact',
    label: 'Contact',
    ratio: 1,
    durationMs: 6200,
    text: 'That completes the tour of Elan’s portfolio. Feel free to inspect any project or certificate, ask me questions anytime, or reach out below.'
  }
]

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+.#-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function scoreMatch(queryTokens, haystack) {
  const lower = haystack.toLowerCase()
  let score = 0
  for (const tok of queryTokens) {
    if (tok.length < 2) continue
    if (lower.includes(tok)) score += tok.length >= 5 ? 3 : 2
  }
  return score
}

export function suggestActionsForQuery(query) {
  const q = query.toLowerCase()
  const actions = []

  if (/\blight\b/.test(q) && /\b(mode|theme)\b/.test(q)) {
    actions.push({ label: 'Switch to Light Mode', type: 'theme', value: 'light' })
  } else if (/\bdark\b/.test(q) && /\b(mode|theme)\b/.test(q)) {
    actions.push({ label: 'Switch to Dark Mode', type: 'theme', value: 'dark' })
  }

  const matchedProject = projects.find((p) => {
    const words = `${p.title} ${p.tags.join(' ')}`.toLowerCase()
    return tokenize(q).some((t) => t.length > 3 && words.includes(t))
  })
  if (matchedProject) {
    actions.push({
      label: `Inspect ${matchedProject.title}`,
      type: 'project',
      value: matchedProject
    })
  } else if (/\b(project|work|portfolio|built|demo|marks|spam|movie|chatbot|face)\b/.test(q)) {
    actions.push({ label: 'Explore Selected Work', type: 'section', value: 'work' })
  }

  const matchedCert = certificates.find((c) => {
    const words = `${c.title} ${c.issuer} ${c.category}`.toLowerCase()
    return tokenize(q).some((t) => t.length > 2 && words.includes(t))
  })
  if (matchedCert) {
    actions.push({
      label: `Open ${matchedCert.issuer.split(' ')[0]} Certificate`,
      type: 'cert',
      value: matchedCert
    })
  } else if (/\b(cert|certificate|certificates|credential|badge|hackathon|ibm|aws|gemini|ieee|ncc)\b/.test(q)) {
    actions.push({ label: 'Browse All 14 Certificates', type: 'section', value: 'certificates' })
  }

  if (/\b(skill|stack|tech|python|toolkit|capability|capabilities)\b/.test(q)) {
    actions.push({ label: 'View Toolkit', type: 'section', value: 'skills' })
  }

  if (/\b(contact|call|phone|email|github|linkedin|hire|reach)\b/.test(q)) {
    actions.push({ label: 'Go to Contact', type: 'section', value: 'contact' })
  }

  if (/\b(cv|resume|curriculum|download)\b/.test(q)) {
    actions.push({
      label: 'Download CV',
      type: 'download',
      value: { url: profile.resume, name: profile.resumeDownloadName }
    })
  }

  return actions.slice(0, 3)
}

export function answerWithLocalAI(query) {
  const q = query.trim().toLowerCase()
  const tokens = tokenize(query)
  const actions = suggestActionsForQuery(query)

  if (!q) {
    return {
      reply: `Ask me about ${profile.name}'s 5 AI/ML projects, 14 certificates, skills, or contact details.`,
      actions: []
    }
  }

  if (/^(hi|hello|hey|hlo|yo|good\s+(morning|afternoon|evening))\b/.test(q) || /\bella\b/.test(q)) {
    return {
      reply: `Hello! I'm Ella, ${profile.name}'s portfolio assistant. I can walk you through his 5 AI/ML projects, 14 certificates, technical skills, or start a narrated guided tour right away.`,
      actions: [
        { label: 'Start Guided Tour', type: 'tour', value: 'start' },
        { label: 'View Projects', type: 'section', value: 'work' },
        { label: 'Browse Certificates', type: 'section', value: 'certificates' }
      ]
    }
  }

  if (/\b(tour|explain|walkthrough|walk me through|guide)\b/.test(q)) {
    return {
      reply: `Sure! Starting Ella's guided walkthrough of ${profile.name}'s portfolio now.`,
      actions: [{ label: 'Start Guided Tour', type: 'tour', value: 'start' }]
    }
  }

  if (/\b(light|dark)\b/.test(q) && /\b(mode|theme)\b/.test(q)) {
    const target = /\blight\b/.test(q) ? 'light' : 'dark'
    return {
      reply: `You can switch the portfolio to ${target} mode right away using the button below or the sun/moon icon in the top bar.`,
      actions: [{ label: `Enable ${target === 'light' ? 'Light' : 'Dark'} Mode`, type: 'theme', value: target }]
    }
  }

  if (/\b(cv|resume|curriculum\s+vitae|biodata|download)\b/.test(q)) {
    return {
      reply: `You can preview ${profile.name}'s full 1-page CV right here or download it as a PDF (${profile.resumeDownloadName}).`,
      actions: [
        { label: 'Download CV', type: 'download', value: { url: profile.resume, name: profile.resumeDownloadName } },
        { label: 'Preview CV', type: 'cv', value: 'open' }
      ]
    }
  }

  if (/\b(contact|phone|call|number|reach|hire|github|linkedin|instagram|location|where)\b/.test(q)) {
    return {
      reply: `${profile.name} is based in ${profile.location}. You can call +91 ${profile.phone}, email ${profile.email}, download his CV, or connect via GitHub and LinkedIn.`,
      actions: [
        { label: 'Download CV', type: 'download', value: { url: profile.resume, name: profile.resumeDownloadName } },
        { label: 'Go to Contact', type: 'section', value: 'contact' },
        { label: 'Open GitHub', type: 'url', value: profile.github }
      ]
    }
  }

  if (/\b(who|about|bio|education|college|kpr|naval|cadet|ncc|elan|elanchezhiyan|introduce)\b/.test(q)) {
    return {
      reply: `${profile.name} is an ${profile.role} and ${profile.cadetTitle} based in ${profile.location}. He studies B.E. AIML at KPR Institute of Engineering and Technology and builds machine learning, NLP, and OpenCV vision systems in Python.`,
      actions: [
        { label: 'Explore Projects', type: 'section', value: 'work' },
        { label: 'Browse Certificates', type: 'section', value: 'certificates' }
      ]
    }
  }

  // Specific certificate match check
  const rankedCerts = certificates
    .map((c) => ({
      cert: c,
      score: scoreMatch(
        tokens,
        `${c.title} ${c.issuer} ${c.category} ${c.detail} ${c.certId || ''}`
      )
    }))
    .sort((a, b) => b.score - a.score)

  if (
    rankedCerts[0].score >= 3 ||
    /\b(cert|certificate|certificates|credential|badge|hackathon|coursera|ibm|aws|gemini|matlab|simplilearn|ieee|sih|fusion|puthulir|cpr|nss|vijay)\b/.test(
      q
    )
  ) {
    const topCerts = rankedCerts.filter((r) => r.score >= 2).slice(0, 3)
    if (topCerts.length > 0 && rankedCerts[0].score >= 3) {
      const primary = topCerts[0].cert
      const others = topCerts
        .slice(1)
        .map((r) => `${r.cert.title} (${r.cert.issuer})`)
        .join(', ')
      return {
        reply: `${primary.title} — issued by ${primary.issuer} (${primary.date}). ${primary.detail}${
          others ? ` Related: ${others}.` : ''
        }`,
        actions: [
          { label: `Open Certificate ${primary.number}`, type: 'cert', value: primary },
          { label: 'Browse All 14 Certificates', type: 'section', value: 'certificates' }
        ]
      }
    }

    const aiCerts = certificates
      .filter((c) => c.category === 'AI & Cloud')
      .map((c) => `${c.title} (${c.issuer})`)
      .join('; ')
    return {
      reply: `Elanchezhiyan holds ${certificates.length} certificates across AI & Cloud, Hackathons & Projects, Coding & Campus events, and Leadership & Outreach—including ${aiCerts}.`,
      actions: [{ label: 'Browse All 14 Certificates', type: 'section', value: 'certificates' }]
    }
  }

  // Specific project match check
  const rankedProjects = projects
    .map((p) => ({
      project: p,
      score: scoreMatch(tokens, `${p.title} ${p.description} ${p.tags.join(' ')}`)
    }))
    .sort((a, b) => b.score - a.score)

  if (rankedProjects[0].score >= 3) {
    const best = rankedProjects[0].project
    return {
      reply: `Project ${best.number} — ${best.title}: ${best.description} Stack: ${best.tags.join(', ')}.`,
      actions: [{ label: `Inspect ${best.title}`, type: 'project', value: best }]
    }
  }

  if (/\b(project|projects|work|portfolio|built|summary|summarize|ml|nlp|vision)\b/.test(q)) {
    const summary = projects.map((p) => `${p.number}. ${p.title} (${p.tags.slice(0, 2).join(', ')})`).join(' · ')
    return {
      reply: `Elanchezhiyan has built 5 core AI/ML projects: ${summary}. Click below to inspect any of them in detail.`,
      actions: [
        { label: 'Explore Work', type: 'section', value: 'work' },
        { label: `Inspect ${projects[4].title}`, type: 'project', value: projects[4] }
      ]
    }
  }

  if (/\b(skill|skills|stack|tech|tools|toolkit|language|languages|python|robotics|cyber)\b/.test(q)) {
    const cats = skillCategories.map((c) => `${c.label}: ${c.items.join(' & ')}`).join(' · ')
    return {
      reply: `Core technical toolkit (${skills.length} areas): ${cats}.`,
      actions: [{ label: 'View 3D Toolkit', type: 'section', value: 'skills' }]
    }
  }

  return {
    reply: `I can help with verified details on ${profile.name}'s 5 AI/ML projects, 14 certificates, technical skills, and contact info. Try asking about a specific project (like Face Detection or Email Spam Detection) or certificate (like IBM, AWS, or SIH).`,
    actions:
      actions.length > 0
        ? actions
        : [
            { label: 'View Projects', type: 'section', value: 'work' },
            { label: 'Browse Certificates', type: 'section', value: 'certificates' }
          ]
  }
}

export async function askPortfolioAssistant(messages) {
  const latestUser = [...messages].reverse().find((m) => m.role === 'user')?.text || ''
  const suggestedActions = suggestActionsForQuery(latestUser)

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages: messages.map((m) => ({ role: m.role, text: m.text }))
      })
    })
    clearTimeout(timer)

    if (res.ok) {
      const data = await res.json()
      if (data?.reply) {
        return {
          reply: data.reply,
          mode: 'gemini',
          actions: suggestedActions
        }
      }
    }
  } catch {
    // Expected in local static dev / offline environments — fall back cleanly below
  }

  const local = answerWithLocalAI(latestUser)
  return {
    reply: local.reply,
    mode: 'local',
    actions: local.actions
  }
}
