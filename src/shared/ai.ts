/** Cloudflare retires models from time to time. Pick a new one at developers.cloudflare.com/workers-ai/models */
const MODEL = "@cf/google/gemma-4-26b-a4b-it";

export const text = { type: "string" };
export const object = (properties: Record<string, object>) => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });

/** A photo to read, as a data address, with a line of words before it. */
export const withPhoto = (words: string, photo: string) => [{ type: "text", text: words }, { type: "image_url", image_url: { url: photo } }];

/** Runs on the server only, because it uses the secret token. Whoever asks must check the answer before using it. */
export async function askAi(name: string, rules: string, schema: object, message: string | object[]): Promise<unknown> {
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${MODEL}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "system", content: rules }, { role: "user", content: message }],
      temperature: 0,
      max_tokens: 3000,
      chat_template_kwargs: { enable_thinking: false },
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`Cloudflare answered ${response.status}`);
  return JSON.parse((await response.json()).result.choices[0].message.content);
}
