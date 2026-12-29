import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

export async function pickThumbnailImage(onPicked) {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Permission required",
      "Allow photo access to pick a thumbnail.",
    );
    return;
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [16, 9],
    quality: 0.8,
  });
  if (!res.canceled && res.assets?.[0]) {
    const asset = res.assets[0];
    onPicked({
      uri: asset.uri,
      name: asset.fileName || `thumbnail_${Date.now()}.jpg`,
    });
  }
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
    });
  }
}
