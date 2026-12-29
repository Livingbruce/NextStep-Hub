import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Alert, Image } from "react-native";

export const THUMBNAIL_ASPECT_PRESETS = [
  { key: "16:9", label: "16:9 Wide", ratio: 16 / 9 },
  { key: "free", label: "Original", ratio: null },
  { key: "1:1", label: "1:1 Square", ratio: 1 },
  { key: "4:5", label: "4:5 Portrait", ratio: 4 / 5 },
];

export function computeThumbnailCropRect(width, height, ratio) {
  if (!ratio || !width || !height) return null;
  const currentRatio = width / height;
  if (Math.abs(currentRatio - ratio) < 0.01) return null;

  if (currentRatio > ratio) {
    const cropWidth = Math.round(height * ratio);
    return {
      originX: Math.round((width - cropWidth) / 2),
      originY: 0,
      width: cropWidth,
      height,
    };
  }

  const cropHeight = Math.round(width / ratio);
  return {
    originX: 0,
    originY: Math.round((height - cropHeight) / 2),
    width,
    height: cropHeight,
  };
}

export async function pickThumbnailFromGallery(onPicked) {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Permission required",
      "Allow gallery access to pick a thumbnail.",
    );
    return;
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.9,
  });
  if (res.canceled || !res.assets?.length) return;

  const asset = res.assets[0];
  onPicked({
    uri: asset.uri,
    name: asset.fileName || `thumbnail_${Date.now()}.jpg`,
    width: asset.width || 1280,
    height: asset.height || 720,
  });
}

export async function pickThumbnailFromFiles(onPicked) {
  const res = await DocumentPicker.getDocumentAsync({
    type: ["image/*"],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return;

  const asset = res.assets[0];
  Image.getSize(
    asset.uri,
    (width, height) =>
      onPicked({ uri: asset.uri, name: asset.name, width, height }),
    () =>
      onPicked({
        uri: asset.uri,
        name: asset.name,
        width: 1280,
        height: 720,
      }),
  );
}

export async function manipulateThumbnail(
  asset,
  { aspectKey = "16:9", rotation = 0, flipHorizontal = false },
) {
  const actions = [];
  if (rotation !== 0) actions.push({ rotate: rotation });
  if (flipHorizontal) {
    actions.push({ flip: ImageManipulator.FlipType.Horizontal });
  }
  const preset = THUMBNAIL_ASPECT_PRESETS.find((p) => p.key === aspectKey);
  const cropRect = computeThumbnailCropRect(
    asset.width,
    asset.height,
    preset?.ratio,
  );
  if (cropRect) actions.push({ crop: cropRect });

  const manipulated = await ImageManipulator.manipulateAsync(
    asset.uri,
    actions,
    {
      compress: 0.85,
      format: ImageManipulator.SaveFormat.JPEG,
    },
  );

  return {
    uri: manipulated.uri,
    name: asset.name || `thumbnail_${Date.now()}.jpg`,
    width: manipulated.width,
    height: manipulated.height,
  };
}

export async function pickVideoDocument(onPicked) {
  const res = await DocumentPicker.getDocumentAsync({
    type: "video/*",
    copyToCacheDirectory: true,
  });
  if (!res.canceled && res.assets?.[0]) {
    const asset = res.assets[0];
    onPicked({
      uri: asset.uri,
      name: asset.name,
      sizeMb: asset.size ? Number((asset.size / (1024 * 1024)).toFixed(1)) : 0,
      edits: null,
    });
  }
}
