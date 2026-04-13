import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { db } from '@/lib/db/drizzle';
import { tracks } from '@/lib/db/schema';

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();

  const [track] = await db
    .insert(tracks)
    .values({
      userId: user.id,
      title: body.title,
      artist: body.artist || null,
      album: body.album || null,
      durationMs: body.durationMs || null,
      filePath: body.filePath,
      fileHash: body.fileHash || null,
      fileSizeBytes: body.fileSizeBytes || null,
      mimeType: body.mimeType || null,
      analysisStatus: 'pending',
    })
    .returning();

  return NextResponse.json(track, { status: 201 });
}
