import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { createClient } from '@/lib/supabase/server';
import { db } from '@/lib/db/drizzle';
import { tracks } from '@/lib/db/schema';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const updateData: Record<string, unknown> = {};
  if (body.bpm !== undefined) {
    updateData.bpm = body.bpm;
    updateData.bpmHalf = body.bpm ? body.bpm / 2 : null;
    updateData.bpmDouble = body.bpm ? body.bpm * 2 : null;
  }
  if (body.keyCamelot !== undefined) updateData.keyCamelot = body.keyCamelot;
  if (body.keyStandard !== undefined) updateData.keyStandard = body.keyStandard;
  if (body.analysisConfidence !== undefined)
    updateData.analysisConfidence = body.analysisConfidence;
  if (body.analysisStatus !== undefined)
    updateData.analysisStatus = body.analysisStatus;

  const [updated] = await db
    .update(tracks)
    .set(updateData)
    .where(and(eq(tracks.id, id), eq(tracks.userId, user.id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  // Get track to find file path
  const [track] = await db
    .select()
    .from(tracks)
    .where(and(eq(tracks.id, id), eq(tracks.userId, user.id)));

  if (!track) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Delete from storage
  await supabase.storage.from('tracks').remove([track.filePath]);

  // Delete from database
  await db
    .delete(tracks)
    .where(and(eq(tracks.id, id), eq(tracks.userId, user.id)));

  return NextResponse.json({ success: true });
}
