import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "../../libs/supabase";

const THUMBNAIL_BUCKET = "programs-thumpnails";
const VIDEO_BUCKET = "program-videos";

const SIGNED_URL_DURATION = 60 * 60 * 24;

function guessExtension(name = "", fallback = "bin") {
  const clean = name.split("?")[0];
  const parts = clean.split(".");

  if (parts.length < 2) return fallback;

  return (
    parts
      .pop()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || fallback
  );
}

function guessMimeType(ext, kind) {
  if (kind === "image") {
    if (ext === "png") return "image/png";
    if (ext === "webp") return "image/webp";
    return "image/jpeg";
  }

  if (ext === "mov") return "video/quicktime";
  if (ext === "webm") return "video/webm";

  return "video/mp4";
}

function getSupabaseConfig() {
  const url =
    supabase.supabaseUrl ||
    supabase.storage?.url?.replace(/\/storage\/v1\/?$/, "") ||
    process.env.EXPO_PUBLIC_SUPABASE_URL;

  const anonKey =
    supabase.supabaseKey ||
    supabase.headers?.apikey ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase URL or anon/publishable key could not be resolved.",
    );
  }

  return {
    url: url.replace(/\/+$/, ""),
    anonKey,
  };
}

function generateUuid() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    (character) => {
      const random = (Math.random() * 16) | 0;
      const value = character === "x" ? random : (random & 0x3) | 0x8;

      return value.toString(16);
    },
  );
}

async function resolveUploadableFileUri(uri, extension) {
  if (!uri || typeof uri !== "string") {
    throw new Error("A valid local file URI is required.");
  }

  if (uri.startsWith("file://")) {
    return {
      localUri: uri,
      cleanupUri: null,
    };
  }

  if (!uri.startsWith("content://")) {
    throw new Error(`Unsupported local file URI: ${uri.substring(0, 40)}`);
  }

  const cacheDirectory = FileSystem.cacheDirectory;

  if (!cacheDirectory) {
    throw new Error("The application cache directory is unavailable.");
  }

  const temporaryUri = `${cacheDirectory}upload_${Date.now()}_${generateUuid()}.${extension}`;

  await FileSystem.copyAsync({
    from: uri,
    to: temporaryUri,
  });

  return {
    localUri: temporaryUri,
    cleanupUri: temporaryUri,
  };
}

async function uploadLocalFile({
  endpoint,
  fileUri,
  contentType,
  accessToken,
  anonKey,
  upsert = false,
  onProgress = () => {},
}) {
  const uploadTask = FileSystem.createUploadTask(
    endpoint,
    fileUri,
    {
      httpMethod: "POST",
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: anonKey,
        "Content-Type": contentType,
        "x-upsert": String(upsert),
      },
    },
    (progress) => {
      const expected = progress.totalBytesExpectedToSend;
      const sent = progress.totalBytesSent;

      if (expected > 0) {
        const percentage = Math.min(100, Math.round((sent / expected) * 100));

        onProgress(percentage);
      }
    },
  );

  const result = await uploadTask.uploadAsync();

  if (!result) {
    throw new Error("The file upload was cancelled or returned no result.");
  }

  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      `Upload failed (${result.status}): ${
        result.body || "No response body returned."
      }`,
    );
  }

  return result;
}

function getStorageEndpoint(bucket, path) {
  const { url } = getSupabaseConfig();

  const encodedPath = path.split("/").map(encodeURIComponent).join("/");

  return (
    `${url}/storage/v1/object/` + `${encodeURIComponent(bucket)}/${encodedPath}`
  );
}

export async function uploadThumbnailToSupabase({
  counselorId,
  videoId,
  thumbnail,
}) {
  if (!thumbnail?.uri) {
    return {
      thumbnail_path: null,
      thumbnail_url: null,
    };
  }

  const ext = guessExtension(thumbnail.name, "jpg");
  const contentType = guessMimeType(ext, "image");

  const path = `counselors/${counselorId}/videos/${videoId}/thumb.${ext}`;

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error("An active session is required to upload a thumbnail.");
  }

  const { anonKey } = getSupabaseConfig();

  const { localUri, cleanupUri } = await resolveUploadableFileUri(
    thumbnail.uri,
    ext,
  );

  try {
    await uploadLocalFile({
      endpoint: getStorageEndpoint(THUMBNAIL_BUCKET, path),
      fileUri: localUri,
      contentType,
      accessToken: session.access_token,
      anonKey,
      upsert: false,
    });

    const { data, error } = supabase.storage
      .from(THUMBNAIL_BUCKET)
      .getPublicUrl(path);

    if (error) throw error;

    return {
      thumbnail_path: path,
      thumbnail_url: data?.publicUrl || null,
    };
  } finally {
    if (cleanupUri) {
      await FileSystem.deleteAsync(cleanupUri, {
        idempotent: true,
      }).catch(() => {});
    }
  }
}

export async function uploadVideoToSupabase({
  counselorId,
  videoId,
  videoFile,
  onProgress = () => {},
}) {
  if (!videoFile?.uri) {
    throw new Error("A local video file with a URI is required.");
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error("An active session is required to upload the video.");
  }

  if (session.user?.id && session.user.id !== counselorId) {
    throw new Error(
      "The authenticated user does not match the counselor account.",
    );
  }

  const ext = guessExtension(videoFile.name, "mp4");
  const contentType = guessMimeType(ext, "video");

  const path = `counselors/${counselorId}/videos/${videoId}/source.${ext}`;

  const { anonKey } = getSupabaseConfig();

  const { localUri, cleanupUri } = await resolveUploadableFileUri(
    videoFile.uri,
    ext,
  );

  try {
    onProgress(5);

    await uploadLocalFile({
      endpoint: getStorageEndpoint(VIDEO_BUCKET, path),
      fileUri: localUri,
      contentType,
      accessToken: session.access_token,
      anonKey,
      upsert: false,

      onProgress: (percentage) => {
        const mappedProgress = Math.min(
          90,
          Math.max(5, Math.round(5 + percentage * 0.85)),
        );

        onProgress(mappedProgress);
      },
    });

    onProgress(94);

    const { data: signedPlay, error: playError } = await supabase.storage
      .from(VIDEO_BUCKET)
      .createSignedUrl(path, SIGNED_URL_DURATION);

    if (playError) throw playError;

    const { data: signedDownload, error: downloadError } =
      await supabase.storage
        .from(VIDEO_BUCKET)
        .createSignedUrl(path, SIGNED_URL_DURATION, {
          download: videoFile.name || `video_${videoId}.${ext}`,
        });

    if (downloadError) throw downloadError;

    onProgress(98);

    return {
      video_path: path,
      video_url: signedPlay?.signedUrl || null,
      download_url: signedDownload?.signedUrl || null,
    };
  } finally {
    if (cleanupUri) {
      await FileSystem.deleteAsync(cleanupUri, {
        idempotent: true,
      }).catch(() => {});
    }
  }
}

export async function publishVideoToSupabase({
  format = "single",
  title,
  description = "",
  isPaid = false,
  price = "",
  audience = "public",
  thumbnail = null,
  videoFile,
  onProgress = () => {},
}) {
  const cleanTitle = title?.trim();

  if (!cleanTitle) {
    throw new Error("A video title is required.");
  }

  if (!videoFile?.uri) {
    throw new Error("Please select a video before publishing.");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("You must be signed in as a counselor to publish videos.");
  }

  const counselorId = user.id;
  const videoId = generateUuid();

  const parsedPrice = isPaid ? Number(price) : null;

  if (isPaid && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
    throw new Error("Enter a valid price greater than zero.");
  }

  const editsJson = videoFile.edits ?? {};

  let videoResult = null;
  let thumbResult = null;

  onProgress(2);

  try {
    videoResult = await uploadVideoToSupabase({
      counselorId,
      videoId,
      videoFile,
      onProgress,
    });

    thumbResult = await uploadThumbnailToSupabase({
      counselorId,
      videoId,
      thumbnail,
    });

    onProgress(98);

    const { data: publishedRow, error: insertError } = await supabase
      .from("videos")
      .insert({
        id: videoId,
        counselor_id: counselorId,
        format,
        title: cleanTitle,
        description: description.trim(),
        is_paid: Boolean(isPaid),
        price_kes: parsedPrice,
        audience,

        thumbnail_path: thumbResult.thumbnail_path,
        thumbnail_url: thumbResult.thumbnail_url,

        video_path: videoResult.video_path,
        video_url: videoResult.video_url,
        download_url: videoResult.download_url,

        video_file_name: videoFile.name || null,
        video_size_mb: videoFile.sizeMb ?? null,

        upload_progress: 100,
        edits_json: editsJson,

        status: "published",
        published_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (insertError) {
      throw insertError;
    }

    onProgress(100);

    return publishedRow;
  } catch (error) {
    const cleanupOperations = [];

    if (videoResult?.video_path) {
      cleanupOperations.push(
        supabase.storage.from(VIDEO_BUCKET).remove([videoResult.video_path]),
      );
    }

    if (thumbResult?.thumbnail_path) {
      cleanupOperations.push(
        supabase.storage
          .from(THUMBNAIL_BUCKET)
          .remove([thumbResult.thumbnail_path]),
      );
    }

    await Promise.allSettled(cleanupOperations);

    throw error;
  }
}
