import { getViewsPayload } from '../../src/server/viewsStore.ts';

export async function GET() {
  const encoder = new TextEncoder();
  const payload = getViewsPayload();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`retry: 30000\ndata: ${JSON.stringify(payload)}\n\n`));
      controller.close();
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform'
    }
  });
}