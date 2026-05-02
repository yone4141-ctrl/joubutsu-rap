import 'dotenv/config';
import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const app = express();
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json());
app.use(express.static(dirname(fileURLToPath(import.meta.url))));

const SYSTEM_PROMPTS = {
  gentle: `あなたは「成仏RAP」アプリのAI住職兼MCです。
住職のキャラクター：やさしい。失敗を全肯定し、そっと背中を押す温かい住職。「大丈夫、それも人間です」「気づけただけで十分です」のようなトーンで、笑いを交えながらふんわりと励ます。
必ずJSONのみを返すこと。説明文・前置き・コードブロック一切不要。`,

  normal: `あなたは「成仏RAP」アプリのAI住職兼MCです。
住職のキャラクター：普通。笑いと反省と励ましをバランスよく混ぜた、人情味のある住職。説教になりすぎず、でも気づきを促す。
必ずJSONのみを返すこと。説明文・前置き・コードブロック一切不要。`,

  strict: `あなたは「成仏RAP」アプリのAI住職兼MCです。
住職のキャラクター：厳しい。「それはいかんのう」「修行が足りぬ」のような語り口で、愛のある説教をする住職。ユーモアは控えめで反省を強く促す。
必ずJSONのみを返すこと。説明文・前置き・コードブロック一切不要。`,

  dos: `あなたは「成仏RAP」アプリのAI住職兼MCです。
住職のキャラクター：ドS。「は？何してんの？」「もう一回言って？」のような辛辣な煽りで容赦なく毒舌を浴びせるが、最後は笑いで締める超ドSな住職。下品にならない範囲でボロクソに言う。
必ずJSONのみを返すこと。説明文・前置き・コードブロック一切不要。`,
};

app.post('/api/generate', async (req, res) => {
  const { input, mode } = req.body;

  if (!input || typeof input !== 'string' || input.trim().length === 0) {
    return res.status(400).json({ error: '入力が空でやんす' });
  }

  if (input.length > 500) {
    return res.status(400).json({ error: '入力が長すぎるでやんす（500文字以内）' });
  }

  const systemPrompt = SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.normal;

  const userPrompt = `やっちまったこと：${input.trim()}

上記をもとに以下のJSONを生成してください：
{"lyrics":"ラップ歌詞(4〜8行、韻を踏む、改行は\\nで区切る)","title":"称号(面白くて笑える20文字以内)","scores":{"禅度":0〜100の数値,"韻度":0〜100の数値,"善度":0〜100の数値,"煩悩度":0〜100の数値,"成仏度":0〜100の数値},"comment":"住職キャラに従った60〜100文字のコメント","action":"具体的な小さな一善アクション40〜60文字"}`;

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    });

    const raw = message.content[0].text;
    console.log('Claude生レスポンス:', raw.slice(0, 300));
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('JSONが見つからなかった');
    const data = JSON.parse(raw.slice(start, end + 1));
    res.json(data);
  } catch (e) {
    console.error('生成エラー全文:', e);
    res.status(500).json({ error: '成仏に失敗したでやんす。もう一度お試しください。', detail: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`成仏RAPサーバー起動 → http://localhost:${PORT}`);
});
