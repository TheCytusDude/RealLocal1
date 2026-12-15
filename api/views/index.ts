import { getViewsPayload } from '../../src/server/viewsStore.ts';

export async function GET() {
  return Response.json(getViewsPayload());
}