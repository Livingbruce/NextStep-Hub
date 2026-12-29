import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { videoUploadStyles as s } from "../../../../styles/(counselor)/video/videoUpload";
import ThumbnailManagerModal from "./ThumpnailManagerModal";

export default function Step1GlobalInfo({
  format,
  setFormat,
  title,
  setTitle,
  description,
  setDescription,
  isPaid,
  setIsPaid,
  price,
  setPrice,
  thumbnail,
  setThumbnail,
}) {
  const [thumbModalOpen, setThumbModalOpen] = useState(false);

  return (
    <>
      <Text style={s.sectionLabel}>Video Format</Text>
      <View style={s.formatRow}>
        {[
          {
            key: "single",
            title: "Single Video",
            sub: "Single standalone video clip",
            icon: "play-circle-outline",
          },
          {
            key: "series",
            title: "Video Series",
            sub: "Multi-episode series or playlist",
            icon: "albums-outline",
          },
        ].map((opt) => {
          const active = format === opt.key;
          return (
            <Pressable
              key={opt.key}
              style={[s.formatCard, active && s.formatCardActive]}
              onPress={() => setFormat(opt.key)}
            >
              <View style={[s.formatRadio, active && s.formatRadioActive]}>
                {active && <Ionicons name="checkmark" size={12} color="#FFF" />}
              </View>
              <Ionicons
                name={opt.icon}
                size={24}
                color={active ? "#246B5A" : "#5B6A65"}
              />
              <Text style={s.formatTitle}>{opt.title}</Text>
              <Text style={s.formatSub}>{opt.sub}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.sectionLabel}>
        {format === "series" ? "Series Details" : "Video Details"}
      </Text>

      <View>
        <Text style={s.fieldLabel}>
          {format === "series" ? "Series Title" : "Video Title"}
        </Text>
        <TextInput
          style={s.input}
          placeholder={
            format === "series"
              ? "e.g. Resilience & Boundary Mastery"
              : "e.g. Understanding & Healing Burnout"
          }
          placeholderTextColor="#94A3B8"
          value={title}
          onChangeText={setTitle}
        />
      </View>

      <View>
        <Text style={s.fieldLabel}>Description</Text>
        <TextInput
          style={[s.input, s.textArea]}
          multiline
          placeholder="Describe what clients will learn..."
          placeholderTextColor="#94A3B8"
          value={description}
          onChangeText={setDescription}
        />
      </View>

      <Text style={s.sectionLabel}>Pricing</Text>
      <View style={s.segmentRow}>
        <Pressable
          style={[s.segmentBtn, !isPaid && s.segmentBtnActive]}
          onPress={() => {
            setIsPaid(false);
            setPrice("");
          }}
        >
          <Ionicons
            name={!isPaid ? "radio-button-on" : "radio-button-off"}
            size={16}
            color={!isPaid ? "#FFF" : "#5B6A65"}
          />
          <Text style={[s.segmentText, !isPaid && s.segmentTextActive]}>
            Free Resource
          </Text>
        </Pressable>

        <Pressable
          style={[s.segmentBtn, isPaid && s.segmentBtnActive]}
          onPress={() => setIsPaid(true)}
        >
          <Ionicons
            name={isPaid ? "checkmark-circle" : "ellipse-outline"}
            size={16}
            color={isPaid ? "#FFF" : "#5B6A65"}
          />
          <Text style={[s.segmentText, isPaid && s.segmentTextActive]}>
            Paid Video
          </Text>
        </Pressable>
      </View>

      {isPaid && (
        <View>
          <Text style={s.fieldLabel}>Price (KES)</Text>
          <View style={s.priceBox}>
            <Text style={s.currencyTag}>KES</Text>
            <TextInput
              style={s.priceInput}
              keyboardType="numeric"
              placeholder="1,500"
              placeholderTextColor="#94A3B8"
              value={price}
              onChangeText={(t) => setPrice(t.replace(/[^0-9]/g, ""))}
            />
          </View>
          <Text style={s.helperText}>Earn 85% of each sale</Text>
        </View>
      )}

      <View>
        <Text style={s.sectionLabel}>Thumbnail (Optional)</Text>
        <Pressable
          style={s.thumbDropBtn}
          onPress={() => setThumbModalOpen(true)}
        >
          <Ionicons name="image-outline" size={18} color="#246B5A" />
          <Text style={s.thumbDropText}>
            Upload Custom Thumbnail (Optional)
          </Text>
        </Pressable>
        <Text style={s.helperText}>
          Gallery or Files · Recommended 16:9 PNG or JPG.
        </Text>

        {thumbnail?.uri && (
          <View style={s.thumbPreviewRow}>
            <Image source={{ uri: thumbnail.uri }} style={s.thumbPreviewImg} />
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel} numberOfLines={1}>
                {thumbnail.name}
              </Text>
              <Pressable
                style={s.changeImgBtn}
                onPress={() => setThumbModalOpen(true)}
              >
                <Text style={s.changeImgText}>Change / Crop image</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <ThumbnailManagerModal
        visible={thumbModalOpen}
        currentThumbnail={thumbnail}
        title="Video Thumbnail"
        onClose={() => setThumbModalOpen(false)}
        onSaved={setThumbnail}
      />
    </>
  );
}
