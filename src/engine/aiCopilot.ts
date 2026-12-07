import type { KundaliChart } from './types';
import { computeKPAnalysis } from './kp';
import { computeDailyCosmicAlignment } from './dailyCosmic';
import { LANGUAGES, type LangCode } from '../i18n/translations';

export type AIProvider = 'gemini' | 'openai';

export interface AICopilotConfig {
  provider: AIProvider;
  apiKey: string;
  lang?: LangCode;
}

export function buildGroundedChartContext(chart: KundaliChart): string {
  const kp = computeKPAnalysis(chart);
  const daily = computeDailyCosmicAlignment(chart);
  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const activeAD = activeMD?.children?.find((d) => d.isCurrent) ?? activeMD?.children?.[0];
  const activePD = activeAD?.children?.find((d) => d.isCurrent) ?? activeAD?.children?.[0];

  const snapshot = {
    native: {
      name: chart.input.name,
      birthDate: chart.input.date,
      birthTime: chart.input.time,
      place: chart.input.placeName,
      ayanamsha: chart.ayanamshaName,
    },
    ascendant: `${chart.ascendant.signName} (${chart.ascendant.degreeInSign.toFixed(1)}°, ${chart.ascendant.nakshatraName} P${chart.ascendant.nakshatraPada})`,
    planets: chart.planetList.map((p) => ({
      planet: p.id,
      sign: p.signName,
      house: p.houseWholeSign,
      nakshatra: `${p.nakshatraName} P${p.nakshatraPada}`,
      dignity: p.dignity,
      role: p.functionalNature,
      retrograde: p.isRetrograde,
      combust: p.isCombust,
      karaka: p.jaiminiKaraka || null,
    })),
    activeDasha: {
      mahadasha: activeMD ? `${activeMD.planet} (${activeMD.startDate.toISOString().slice(0, 10)} to ${activeMD.endDate.toISOString().slice(0, 10)})` : null,
      antardasha: activeAD ? `${activeAD.planet} (${activeAD.startDate.toISOString().slice(0, 10)} to ${activeAD.endDate.toISOString().slice(0, 10)})` : null,
      pratyantardasha: activePD ? `${activePD.planet} (${activePD.startDate.toISOString().slice(0, 10)} to ${activePD.endDate.toISOString().slice(0, 10)})` : null,
    },
    upcomingAntardashas: (activeMD?.children || [])
      .filter((a) => a.endDate.getTime() > Date.now())
      .slice(0, 5)
      .map((a) => `${activeMD.planet}/${a.planet}: ${a.startDate.toISOString().slice(0, 10)} to ${a.endDate.toISOString().slice(0, 10)}`),
    topYogas: chart.yogas.slice(0, 8).map((y) => `${y.name} (${y.polarity})`),
    kpEventVerdicts: kp.eventAssessments.map((e) => `${e.topic}: ${e.verdict} (CSL ${e.cuspSubLord})`),
    sadeSati: chart.sadeSati.phase,
    todayAlignment: `${daily.dayRating} (${daily.score}/100, ${daily.taraBala.name})`,
  };

  return JSON.stringify(snapshot, null, 2);
}

export async function askAICopilot(
  chart: KundaliChart,
  question: string,
  priorTurns: Array<{ question: string; answer: string }>,
  config: AICopilotConfig
): Promise<string> {
  const key = config.apiKey.trim();
  if (!key) {
    throw new Error('Please enter a Gemini or OpenAI API key to use AI Copilot mode.');
  }

  const chartContext = buildGroundedChartContext(chart);
  const langLabel = LANGUAGES.find((l) => l.code === (config.lang ?? 'en'))?.label || 'English';
  const systemPrompt =
    `You are an expert, empathetic Indian Vedic Astrologer (versed in Parashari, KP, Jaimini, Nadi, and Panchang). ` +
    `Answer the user's question in ${langLabel} in warm, clear, everyday language (avoid overwhelming jargon; explain concepts naturally). ` +
    `Base every astrological statement strictly on the verified computed horoscope JSON below — never invent planetary placements or dates.\n\n` +
    `COMPUTED HOROSCOPE DATA:\n${chartContext}`;

  const historyText = priorTurns
    .slice(0, 4)
    .reverse()
    .map((t) => `User: ${t.question}\nAstrologer: ${t.answer}`)
    .join('\n\n');

  const userPrompt = historyText
    ? `Previous conversation:\n${historyText}\n\nNew Question: ${question}`
    : question;

  if (config.provider === 'gemini') {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 900 },
        }),
      }
    );
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 180)}`);
    }
    const data = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned an empty response.');
    return text.trim();
  }

  // OpenAI-compatible
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.5,
      max_tokens: 900,
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OpenAI API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned an empty response.');
  return text.trim();
}
