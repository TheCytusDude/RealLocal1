import { fetchGmapsPhoto } from '../src/server/gmapsService.ts';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawName = url.searchParams.get('name');
    const result = await fetchGmapsPhoto(rawName);
    if (result.errorBody) {
      return Response.json(result.errorBody, { status: result.status });
    }
    if (!result.buffer) {
      return new Response(null, { status: result.status });
    }
    return new Response(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        'Content-Type': result.contentType || 'image/jpeg',
        'Cache-Control': 'public, max-age=86400'
      }
    });
  } catch (err) {
    console.error('[api/gmaps-photo] Unexpected error:', err);
    return new Response(null, { status: 502 });
  }
}