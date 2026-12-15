export async function GET() {
  return Response.json({
    ok: true,
    engine: 'vercel-functions',
    pythonAvailable: false,
    scriptAvailable: false
  });
}