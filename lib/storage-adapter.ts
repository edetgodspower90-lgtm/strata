import { getSupabaseClient, isSupabaseConfigured } from './supabase';

export type BlipStorageBucket =
  | 'profile-media'
  | 'post-media'
  | 'message-media';

export interface AssetUploadResult {
  url: string;
  storageProvider: 'supabase';
  path: string;
  bucket: BlipStorageBucket;
}

export interface StoredStorageFile {
  name: string;
  path: string;
  publicUrl: string;
  bucket: BlipStorageBucket;
  createdAt: string | null;
  size: number | null;
}

export { isSupabaseConfigured };

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

function getRequiredSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error(
      'Supabase Storage is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

async function uploadToBucket(
  bucket: BlipStorageBucket,
  dataUrl: string,
  filePath: string
): Promise<AssetUploadResult> {
  const supabase = getRequiredSupabase();

  const blob = await dataUrlToBlob(dataUrl);
  const contentType = blob.type || 'image/png';
  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, blob, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error('Unable to resolve public URL from Supabase Storage.');
  }

  return {
    url: data.publicUrl,
    storageProvider: 'supabase',
    path: filePath,
    bucket,
  };
}

export async function uploadProfileAsset(
  dataUrl: string,
  kind: 'avatar' | 'banner',
  userId: string
): Promise<AssetUploadResult> {
  const filePath = `${userId}/${kind}-${Date.now()}.png`;
  return uploadToBucket('profile-media', dataUrl, filePath);
}

export async function uploadMediaAsset(
  dataUrl: string,
  bucket: 'post-media' | 'message-media',
  userId: string,
  extension = 'png'
): Promise<AssetUploadResult> {
  const filePath = `${userId}/${Date.now()}.${extension}`;
  return uploadToBucket(bucket, dataUrl, filePath);
}

export async function removeProfileAsset(
  pathOrUrl: string | null
): Promise<void> {
  if (!pathOrUrl) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const marker = '/storage/v1/object/public/profile-media/';
  const idx = pathOrUrl.indexOf(marker);
  if (idx !== -1) {
    const objectPath = pathOrUrl.slice(idx + marker.length);
    await supabase.storage.from('profile-media').remove([objectPath]);
  }
}

export async function listBucketFiles(
  bucket: BlipStorageBucket,
  folderPath = ''
): Promise<StoredStorageFile[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase.storage
    .from(bucket)
    .list(folderPath, {
      limit: 100,
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error || !data) return [];

  return data
    .filter((item) => item.name && item.name !== '.emptyFolderPlaceholder')
    .map((item) => {
      const fullPath = folderPath ? `${folderPath}/${item.name}` : item.name;
      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(fullPath);

      return {
        name: item.name,
        path: fullPath,
        publicUrl: urlData.publicUrl,
        bucket,
        createdAt: item.created_at ?? null,
        size:
          typeof item.metadata?.size === 'number' ? item.metadata.size : null,
      };
    });
}

export async function importUserStorageFromSupabase(userId: string): Promise<{
  avatarUrl: string | null;
  bannerUrl: string | null;
  files: StoredStorageFile[];
}> {
  const [profileFiles, postFiles, messageFiles] = await Promise.all([
    listBucketFiles('profile-media', userId),
    listBucketFiles('post-media', userId),
    listBucketFiles('message-media', userId),
  ]);

  const latestAvatar =
    profileFiles.find((f) => f.name.startsWith('avatar-'))?.publicUrl ?? null;
  const latestBanner =
    profileFiles.find((f) => f.name.startsWith('banner-'))?.publicUrl ?? null;

  return {
    avatarUrl: latestAvatar,
    bannerUrl: latestBanner,
    files: [...profileFiles, ...postFiles, ...messageFiles],
  };
}
