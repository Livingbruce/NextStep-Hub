import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { videoUploadStyles as s } from "../../../../styles/(counselor)/video/videoUpload";
import { pickVideoDocument } from "./mediaPickers";
import ThumbnailManagerModal from "./ThumpnailManagerModal";
import VideoEditorModal from "./VideoEditorModal";

export default function Step2SeriesEpisodes({
  title,
  setTitle,
  episodes,
  setEpisodeCount,
  updateEpisode,
  removeEpisode,
}) {
  const [thumbEpisodeId, setThumbEpisodeId] = useState(null);
  const [editEpisodeId, setEditEpisodeId] = useState(null);

  const thumbEpisode = episodes.find((e) => e.id === thumbEpisodeId) || null;
  const editEpisode = episodes.find((e) => e.id === editEpisodeId) || null;

  return (
    <>
      <View style={s.formatBanner}>
        <Text style={s.formatBannerText}>
          Format: Video Series · Multi-Episode Playlist
        </Text>
      </View>

      <Text style={s.sectionLabel}>Series Information</Text>
      <View>
        <Text style={s.fieldLabel}>Series Title</Text>
        <TextInput
          style={s.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Series Title"
        />
      </View>

      <View>
        <Text style={s.fieldLabel}>Number of Episodes</Text>
        <View style={s.counterRow}>
          <Pressable
            style={s.counterBtn}
            onPress={() => setEpisodeCount(episodes.length - 1)}
          >
            <Ionicons name="remove" size={18} color="#162420" />
          </Pressable>
          <View style={s.counterValueBox}>
            <Text style={s.counterValue}>{episodes.length}</Text>
          </View>
          <Pressable
            style={s.counterBtn}
            onPress={() => setEpisodeCount(episodes.length + 1)}
          >
            <Ionicons name="add" size={18} color="#162420" />
          </Pressable>
        </View>
      </View>

      <Text style={s.sectionLabel}>Episodes Setup</Text>

      {episodes.map((ep, idx) => (
        <View key={ep.id} style={s.episodeCard}>
          <Pressable
            style={s.episodeHeader}
            onPress={() => updateEpisode(ep.id, { expanded: !ep.expanded })}
          >
            <Text style={s.episodeTitleText} numberOfLines={1}>
              Episode {idx + 1}
              {ep.title ? ` · ${ep.title}` : " · Title & Description"}
            </Text>
            <View style={s.episodeActions}>
              {episodes.length > 1 && (
                <Pressable onPress={() => removeEpisode(ep.id)}>
                  <Ionicons name="trash-outline" size={17} color="#B91C1C" />
                </Pressable>
              )}
              <Ionicons
                name={ep.expanded ? "chevron-up" : "chevron-down"}
                size={18}
                color="#5B6A65"
              />
            </View>
          </Pressable>

          {ep.expanded && (
            <>
              <View>
                <Text style={s.fieldLabel}>Episode Title</Text>
                <TextInput
                  style={s.input}
                  placeholder={`Episode ${idx + 1} title`}
                  placeholderTextColor="#94A3B8"
                  value={ep.title}
                  onChangeText={(t) => updateEpisode(ep.id, { title: t })}
                />
              </View>

              <View>
                <Text style={s.fieldLabel}>Episode Description</Text>
                <TextInput
                  style={[s.input, s.textArea]}
                  multiline
                  placeholder="What this episode covers..."
                  placeholderTextColor="#94A3B8"
                  value={ep.description}
                  onChangeText={(t) => updateEpisode(ep.id, { description: t })}
                />
              </View>

              <Pressable
                style={s.thumbDropBtn}
                onPress={() => setThumbEpisodeId(ep.id)}
              >
                <Ionicons name="image-outline" size={17} color="#246B5A" />
                <Text style={s.thumbDropText} numberOfLines={1}>
                  {ep.thumbnail?.name
                    ? `Thumbnail: ${ep.thumbnail.name}`
                    : "Episode Thumbnail (Optional)"}
                </Text>
              </Pressable>

              <Pressable
                style={s.filePickBtn}
                onPress={() =>
                  pickVideoDocument((file) =>
                    updateEpisode(ep.id, { videoFile: file }),
                  )
                }
              >
                <Ionicons name="videocam-outline" size={17} color="#162420" />
                <Text style={s.filePickText} numberOfLines={1}>
                  {ep.videoFile?.name
                    ? `Video: ${ep.videoFile.name}`
                    : "Upload Video File (.mp4)"}
                </Text>
              </Pressable>

              {ep.videoFile && (
                <Pressable
                  style={s.filePickBtn}
                  onPress={() => setEditEpisodeId(ep.id)}
                >
                  <Ionicons name="cut-outline" size={17} color="#246B5A" />
                  <Text style={s.filePickText} numberOfLines={1}>
                    {ep.videoFile.edits
                      ? `Edited (${ep.videoFile.edits.trimStartSec}s–${ep.videoFile.edits.trimEndSec}s)`
                      : "Edit Video (Trim / Filter / Caption)"}
                  </Text>
                </Pressable>
              )}
            </>
          )}
        </View>
      ))}

      <Pressable
        style={s.addEpisodeBtn}
        onPress={() => setEpisodeCount(episodes.length + 1)}
      >
        <Text style={s.addEpisodeText}>+ Add Another Episode</Text>
      </Pressable>

      <ThumbnailManagerModal
        visible={!!thumbEpisode}
        currentThumbnail={thumbEpisode?.thumbnail || null}
        title="Episode Thumbnail"
        onClose={() => setThumbEpisodeId(null)}
        onSaved={(img) => {
          if (thumbEpisodeId) {
            updateEpisode(thumbEpisodeId, { thumbnail: img });
          }
        }}
      />

      <VideoEditorModal
        visible={!!editEpisode}
        videoFile={editEpisode?.videoFile || null}
        onClose={() => setEditEpisodeId(null)}
        onApply={(updatedFile) => {
          if (editEpisodeId) {
            updateEpisode(editEpisodeId, { videoFile: updatedFile });
          }
        }}
      />
    </>
  );
}
