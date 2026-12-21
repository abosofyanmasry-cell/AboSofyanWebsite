// ============================================================
// Mock API Route — Media Videos
// GET /api/media-videos
// ============================================================

import { getMediaVideos } from '@/lib/mock-data';

export async function GET() {
  try {
    const videos = await getMediaVideos();
    return Response.json(videos);
  } catch (error) {
    console.error('GET /api/media-videos error:', error);
    return Response.json(
      { error: 'Failed to fetch media videos' },
      { status: 500 }
    );
  }
}
