import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import EventSource from "react-native-sse";
import { SafeAreaView } from "react-native-safe-area-context";
import LobsterFont from "../../assets/Lobster-Regular.ttf";
import { useAppLanguage } from "../i18n";

const STREAM_URL = process.env.EXPO_PUBLIC_STREAM_URL || "https://stream.zeno.fm/qnozhn4xig7uv";
const METADATA_URL = process.env.EXPO_PUBLIC_METADATA_URL || "https://api.zeno.fm/mounts/metadata/subscribe/qnozhn4xig7uv";
const FALLBACK_ART = "https://www.svgrepo.com/show/512532/music-1005.svg";
type Song = { id: number; title: string; artist: string; albumArtUrl: string; timestamp: number; albumName?: string; genre?: string; releaseYear?: number };

function parseTitle(raw: string) {
  if (!raw || /ADVERTISEMENT|PHC Radio/i.test(raw)) return null;
  const [artist, ...rest] = raw.split(" - ");
  return { artist: artist?.trim() || "PHC", title: rest.join(" - ").trim() || raw.trim() };
}

export default function RadioScreen() {
  const [fontsLoaded] = useFonts({ Lobster: LobsterFont });
  const { text, locale } = useAppLanguage();
  const audioSetupError = useRef(text.audioSetupError);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [audioReady, setAudioReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [track, setTrack] = useState({ title: "PHC Radio", artist: "", albumArt: FALLBACK_ART });
  const [history, setHistory] = useState<Song[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    audioSetupError.current = text.audioSetupError;
  }, [text.audioSetupError]);

  useEffect(() => {
    let mounted = true;
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" })
      .then(() => mounted && setAudioReady(true))
      .catch(() => mounted && setErrorMessage(audioSetupError.current));
    return () => { mounted = false; };
  }, [player]);

  useEffect(() => () => player.setActiveForLockScreen(false), [player]);

  useEffect(() => {
    if (!status.playing) return;
    const source = new EventSource(METADATA_URL, { pollingInterval: 5000 });
    source.addEventListener("message", (event) => {
      try {
        const raw = JSON.parse(event.data || "{}").streamTitle as string;
        const next = parseTitle(raw);
        if (!next) return;
        const id = Date.now();
        const song: Song = { ...next, id, timestamp: id, albumArtUrl: FALLBACK_ART };
        setTrack({ ...next, albumArt: FALLBACK_ART });
        setHistory((previous) => previous[0]?.title === song.title && previous[0]?.artist === song.artist ? previous : [song, ...previous].slice(0, 20));
        const term = encodeURIComponent(raw.replace(/\(.*\)|\[.*\]/g, "").trim());
        void fetch(`https://itunes.apple.com/search?term=${term}&entity=song&limit=1`)
          .then((response) => response.ok ? response.json() : null)
          .then((data) => {
            const result = data?.results?.[0];
            if (!result) return;
            const albumArtUrl = result.artworkUrl100?.replace("100x100", "600x600") || FALLBACK_ART;
            setTrack((current) => current.title === next.title && current.artist === next.artist ? { ...current, albumArt: albumArtUrl } : current);
            setHistory((items) => items.map((item) => item.id === id ? { ...item, albumArtUrl, albumName: result.collectionName, genre: result.primaryGenreName, releaseYear: result.releaseDate ? new Date(result.releaseDate).getFullYear() : undefined } : item));
          }).catch(() => undefined);
      } catch { setErrorMessage(text.metadataError); }
    });
    source.addEventListener("error", () => setErrorMessage(text.metadataConnectionError));
    source.addEventListener("open", () => setErrorMessage(""));
    return () => source.close();
  }, [status.playing, text.metadataConnectionError, text.metadataError]);

  useEffect(() => {
    if (!status.playing) return;
    player.setActiveForLockScreen(true, { title: track.title, artist: track.artist || text.liveArtist, artworkUrl: track.albumArt }, { isLiveStream: true, showNextTrack: false, showPreviousTrack: false, showSeekForward: false, showSeekBackward: false });
  }, [player, status.playing, text.liveArtist, track]);

  const togglePlayback = () => {
    setErrorMessage("");
    if (status.playing) { player.pause(); return; }
    try {
      player.setActiveForLockScreen(true, { title: track.title, artist: track.artist || text.liveArtist, artworkUrl: track.albumArt }, { isLiveStream: true, showNextTrack: false, showPreviousTrack: false, showSeekForward: false, showSeekBackward: false });
      player.replace(STREAM_URL);
      player.play();
    } catch { setErrorMessage(text.playbackError); }
  };

  const bg = isDark ? "#0A0A0A" : "#FFFFFF";
  const panel = isDark ? "#111111" : "#F3F4F6";
  const fg = isDark ? "#FFFFFF" : "#111827";
  const muted = isDark ? "#9CA3AF" : "#6B7280";
  const isLoading = status.isBuffering || (!status.isLoaded && status.playing);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={[styles.screen, { backgroundColor: bg }]}>
        <View style={styles.topActions}>
          <Pressable accessibilityRole="button" onPress={() => setIsDark((value) => !value)}><Text style={{ color: fg }}>{isDark ? "☼" : "☾"}  {text.theme}</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setShowHistory(true)}><Text style={{ color: fg }}>{text.history}</Text></Pressable>
        </View>
        <View style={styles.header}>
          <View style={[styles.livePill, { backgroundColor: panel }]}><View style={[styles.liveDot, status.playing && styles.liveDotActive]} /><Text style={[styles.liveText, { color: muted }]}>{status.playing ? text.onAir : text.radioOnline}</Text></View>
          <Text style={[styles.brand, { color: fg, fontFamily: fontsLoaded ? "Lobster" : undefined }]}>PHC Radio</Text>
        </View>
        <View style={[styles.playerCard, { backgroundColor: panel, borderColor: isDark ? "#202020" : "#E5E7EB" }]}>
          <View style={[styles.artwork, { backgroundColor: isDark ? "#181818" : "#E5E7EB" }]}>{track.albumArt !== FALLBACK_ART ? <Image source={{ uri: track.albumArt }} style={styles.artworkImage} /> : <View style={styles.recordOuter}><View style={styles.recordInner}><Text style={styles.note}>♫</Text></View></View>}<Text style={[styles.artworkLabel, { color: fg }]}>PHC</Text></View>
          <View style={styles.trackInfo}><Text style={[styles.trackTitle, { color: fg }]} numberOfLines={1}>{track.title}</Text><Text style={[styles.trackArtist, { color: muted }]} numberOfLines={1}>{track.artist || text.ready}</Text></View>
          <View style={styles.controls}>
            <Text style={[styles.streamLabel, { color: errorMessage ? "#EF4444" : muted }]}>{errorMessage || (status.playing ? isLoading ? text.connecting : text.listeningLive : text.startListening)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? text.pause : text.play} disabled={!audioReady} onPress={togglePlayback} style={[styles.playButton, { backgroundColor: fg }, !audioReady && styles.playButtonDisabled]}>{isLoading ? <ActivityIndicator color={bg} /> : <Text style={[styles.playGlyph, { color: bg }]}>{status.playing ? "Ⅱ" : "▶"}</Text>}</Pressable>
            <Text style={[styles.liveStreamCaption, { color: muted }]}>{text.transmission}</Text>
          </View>
        </View>
        <View style={styles.footer}><View style={[styles.footerLine, { backgroundColor: panel }]} /><Text style={[styles.footerText, { color: muted }]}>PHC RADIO</Text><View style={[styles.footerLine, { backgroundColor: panel }]} /></View>
      </View>
      {showHistory && <View style={styles.modal}><View style={[styles.historyPanel, { backgroundColor: panel }]}><View style={styles.historyHeader}><Text style={[styles.historyTitle, { color: fg }]}>{text.historyTitle}</Text><Pressable accessibilityRole="button" accessibilityLabel={text.close} onPress={() => setShowHistory(false)}><Text style={[styles.close, { color: muted }]}>×</Text></Pressable></View><FlatList data={history} keyExtractor={(item) => String(item.id)} ListEmptyComponent={<Text style={[styles.empty, { color: muted }]}>{text.historyEmpty}</Text>} renderItem={({ item }) => <View style={styles.song}>{item.albumArtUrl !== FALLBACK_ART ? <Image source={{ uri: item.albumArtUrl }} style={styles.songArt} /> : <View style={[styles.songArt, { backgroundColor: isDark ? "#252525" : "#E5E7EB" }]}><Text style={{ color: muted }}>♫</Text></View>}<View style={styles.songInfo}><Text numberOfLines={1} style={[styles.songTitle, { color: fg }]}>{item.title}</Text><Text numberOfLines={1} style={{ color: muted }}>{item.artist}</Text><Text style={{ color: muted, fontSize: 11 }}>{[item.genre, item.releaseYear, new Date(item.timestamp).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" })].filter(Boolean).join(" · ")}</Text></View><Pressable accessibilityRole="link" accessibilityLabel={`${text.spotify}: ${item.title} ${item.artist}`} onPress={() => void Linking.openURL(`https://open.spotify.com/search/${encodeURIComponent(`${item.title} ${item.artist}`)}`)}><Text style={styles.spotify}>{text.spotify}</Text></Pressable></View>} /></View></View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safeArea: { flex: 1 }, screen: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, paddingTop: 12, paddingBottom: 18 }, topActions: { width: "100%", flexDirection: "row", justifyContent: "space-between" }, header: { width: "100%", alignItems: "center", gap: 8 }, livePill: { minHeight: 28, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 11, borderRadius: 20 }, liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#727272" }, liveDotActive: { backgroundColor: "#22C55E" }, liveText: { fontSize: 10, fontWeight: "700", letterSpacing: 1.2 }, brand: { marginTop: 3, fontSize: 32, fontWeight: "700" }, playerCard: { width: "100%", maxWidth: 390, alignItems: "center", paddingHorizontal: 22, paddingVertical: 24, borderRadius: 28, borderWidth: 1 }, artwork: { width: 236, height: 236, alignItems: "center", justifyContent: "center", borderRadius: 24, overflow: "hidden" }, artworkImage: { width: "100%", height: "100%" }, recordOuter: { width: 172, height: 172, alignItems: "center", justifyContent: "center", borderRadius: 86, borderWidth: 1, borderColor: "#343434", backgroundColor: "#101010" }, recordInner: { width: 100, height: 100, alignItems: "center", justifyContent: "center", borderRadius: 50, backgroundColor: "#252525", borderWidth: 1, borderColor: "#424242" }, note: { color: "#FFFFFF", fontSize: 50 }, artworkLabel: { position: "absolute", bottom: 18, right: 18, fontSize: 11, fontWeight: "700", letterSpacing: 1.5 }, trackInfo: { width: "100%", alignItems: "center", marginTop: 24, gap: 5 }, trackTitle: { fontSize: 20, fontWeight: "700" }, trackArtist: { fontSize: 15 }, controls: { width: "100%", alignItems: "center", marginTop: 25 }, streamLabel: { minHeight: 20, fontSize: 12, marginBottom: 18, textAlign: "center" }, playButton: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" }, playButtonDisabled: { opacity: 0.45 }, playGlyph: { fontSize: 24, fontWeight: "700" }, liveStreamCaption: { marginTop: 20, fontSize: 9, letterSpacing: 1.4 }, footer: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12 }, footerLine: { height: 1, flex: 1 }, footerText: { fontSize: 9, fontWeight: "700", letterSpacing: 2 }, modal: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.68)", justifyContent: "flex-end" }, historyPanel: { height: "88%", borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20 }, historyHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }, historyTitle: { fontSize: 18, fontWeight: "700" }, close: { fontSize: 32 }, empty: { textAlign: "center", marginTop: 60 }, song: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 }, songArt: { width: 48, height: 48, borderRadius: 7, alignItems: "center", justifyContent: "center" }, songInfo: { flex: 1 }, songTitle: { fontWeight: "600" }, spotify: { color: "#1DB954", fontWeight: "600" } });
