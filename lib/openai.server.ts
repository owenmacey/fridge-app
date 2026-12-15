// Everything that talks to OpenAI. This is the only file that touches
// OPENAI_API_KEY.
//
// `import "server-only"` makes the build FAIL if any browser code imports
// this file, directly or through another file. Together with the variable
// NOT starting with NEXT_PUBLIC_ (only those are copied into browser code),
// that keeps the key on the server.
import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { receiptModelSchema } from "./receipt-schema";
import { RECEIPT_PROMPT } from "./receipt-prompt";

/**
 * The model that reads receipts. OpenAI describes gpt-6.1-terra as "fast,
 * efficient ... for visual reasoning"; the flagship costs 8x more and isn't
 * needed for reading printed text. Every scan logs this name, so results
 * from different models can be compared.
 */
export const RECEIPT_MODEL = "gpt-6.1-terra";

// Created on first use, not when the file loads, so a missing key fails
// one scan with a clear error instead of breaking the build or every page.
let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  // The SDK reads OPENAI_API_KEY from the environment by itself.
  client ??= new OpenAI({
    timeout: 60_000, // a stuck request gives up after a minute...
    maxRetries: 1, // ...and a failed one is tried once more, not twice
  });
  return client;
}

export type ReceiptReading =
  | {
      ok: true;
      /** The model's JSON, parsed but NOT yet validated: use parseReceipt. */
      output: unknown;
      model: string;
      latencyMs: number;
    }
  | {
      ok: false;
      /** Why there's no usable answer, for the log. */
      reason: string;
      model: string;
      latencyMs: number;
    };

/**
 * Sends one receipt image to the model and returns its raw answer.
 * Network and API errors (bad key, rate limit, timeout) are thrown as the
 * SDK's error classes; the caller turns them into messages for the user.
 */
export async function readReceipt(image: { base64: string; mimeType: string }): Promise<ReceiptReading> {
  const started = performance.now();

  const response = await getClient().responses.create({
    model: RECEIPT_MODEL,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: RECEIPT_PROMPT },
          {
            type: "input_image",
            image_url: `data:${image.mimeType};base64,${image.base64}`,
            // "high" makes the model look at the image in full detail,
            // which small receipt print needs. It costs more tokens.
            detail: "high",
          },
        ],
      },
    ],
    // Structured output: the schema is sent along with strict mode on, and
    // the model can only answer with JSON in exactly that shape.
    text: { format: zodTextFormat(receiptModelSchema, "receipt") },
  });

  const latencyMs = Math.round(performance.now() - started);
  // The model that actually answered, e.g. a dated version of RECEIPT_MODEL.
  const model = response.model;

  // Two ways to get no answer even though the request worked:
  // the model refused, or the reply was cut off.
  for (const item of response.output) {
    if (item.type !== "message") continue;
    for (const part of item.content) {
      if (part.type === "refusal") {
        return { ok: false, reason: `refused: ${part.refusal}`, model, latencyMs };
      }
    }
  }
  if (response.status !== "completed") {
    const why = response.incomplete_details?.reason ?? response.status;
    return { ok: false, reason: `incomplete: ${why}`, model, latencyMs };
  }

  try {
    return { ok: true, output: JSON.parse(response.output_text), model, latencyMs };
  } catch {
    return { ok: false, reason: "reply was not valid JSON", model, latencyMs };
  }
}
