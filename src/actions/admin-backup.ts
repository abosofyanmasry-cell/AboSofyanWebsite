'use server';

// قائمة مجموعات قاعدة البيانات (للنسخ الاحتياطي) — للمدير الرئيسي فقط
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { isCurrentUserOwner } from '@/actions/site-content';

export interface BackupCollectionDTO {
  name: string;
  count: number;
}

export async function getBackupCollections(): Promise<
  { success: true; data: { database: string; collections: BackupCollectionDTO[] } } | { success: false; error: string }
> {
  if (!(await isCurrentUserOwner())) return { success: false, error: 'النسخ الاحتياطي للمدير الرئيسي فقط' };
  try {
    await connectToDatabase();
    const db = mongoose.connection.db!;
    const cols = (await db.listCollections({}, { nameOnly: true }).toArray()) as { name: string; type?: string }[];
    const names = cols
      .filter((c) => !c.name.startsWith('system.') && (c.type ?? 'collection') === 'collection')
      .map((c) => c.name)
      .sort();
    const collections = await Promise.all(
      names.map(async (name) => {
        let count = 0;
        try {
          count = await db.collection(name).estimatedDocumentCount();
        } catch {
          /* تجاهل */
        }
        return { name, count };
      })
    );
    return { success: true, data: { database: String(mongoose.connection.name), collections } };
  } catch (err) {
    console.error('[getBackupCollections]', err);
    return { success: false, error: 'تعذّر قراءة المجموعات' };
  }
}
