import { describe, expect, it, vi } from "vitest";

import { readJsonBody } from "@/lib/http-security";

describe("streamed JSON request limits", () => {
  it("cancels an undeclared stream as soon as the actual bytes exceed its cap", async () => {
    const cancel = vi.fn();
    let reads = 0;
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull(controller) {
        reads += 1;
        controller.enqueue(new TextEncoder().encode("xxxxxxxx"));
      },
      cancel,
    });
    await expect(
      readJsonBody({ headers: new Headers(), body }, 10),
    ).rejects.toMatchObject({ status: 413, code: "request_too_large" });
    expect(cancel).toHaveBeenCalledOnce();
    expect(reads).toBeLessThanOrEqual(3);
  });

  it("checks UTF-8 bytes rather than character count and accepts a boundary-sized JSON body", async () => {
    const text = JSON.stringify({ answer: "όχι" });
    const length = new TextEncoder().encode(text).byteLength;
    await expect(readJsonBody(new Response(text), length)).resolves.toEqual({
      answer: "όχι",
    });
    await expect(
      readJsonBody(new Response(text), length - 1),
    ).rejects.toMatchObject({ status: 413 });
  });

  it("rejects malformed JSON and malformed UTF-8", async () => {
    await expect(readJsonBody(new Response("{"), 10)).rejects.toMatchObject({
      status: 400,
    });
    await expect(
      readJsonBody(new Response(new Uint8Array([0xff])), 10),
    ).rejects.toMatchObject({ status: 400 });
  });
});
