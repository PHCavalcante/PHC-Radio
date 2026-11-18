import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { getLocales } from "expo-localization";

const messages = {
  en: {
    ready: "Ready to listen",
    audioSetupError: "Audio could not be prepared on this device.",
    metadataError: "Could not load station information.",
    metadataConnectionError: "Connection to station information was interrupted.",
    playbackError: "Could not start the stream. Please try again.",
    theme: "Theme",
    close: "Close",
    history: "History",
    onAir: "ON AIR",
    radioOnline: "RADIO ONLINE",
    play: "Play the stream",
    pause: "Pause the stream",
    connecting: "Connecting to the stream…",
    listeningLive: "You are listening live",
    startListening: "Tap to start listening",
    transmission: "LIVE STREAM · 24 HOURS",
    historyTitle: "Recently played",
    historyEmpty: "No songs in the history yet.",
    spotify: "Spotify",
    liveArtist: "Live broadcast",
  },
  pt: {
    ready: "Pronto para ouvir",
    audioSetupError: "Não foi possível preparar o áudio neste dispositivo.",
    metadataError: "Não foi possível carregar as informações da rádio.",
    metadataConnectionError: "A conexão com as informações da rádio foi interrompida.",
    playbackError: "Não foi possível iniciar a transmissão. Tente novamente.",
    theme: "Tema",
    close: "Fechar",
    history: "Histórico",
    onAir: "NO AR",
    radioOnline: "RÁDIO ONLINE",
    play: "Reproduzir transmissão",
    pause: "Pausar transmissão",
    connecting: "Conectando à transmissão…",
    listeningLive: "Você está ouvindo ao vivo",
    startListening: "Toque para começar a ouvir",
    transmission: "TRANSMISSÃO AO VIVO · 24 HORAS",
    historyTitle: "Histórico de Músicas",
    historyEmpty: "Nenhuma música no histórico ainda.",
    spotify: "Spotify",
    liveArtist: "Transmissão ao vivo",
  },
} as const;

export function useAppLanguage() {
  const [locale, setLocale] = useState(() => getLocales()[0]?.languageTag ?? "pt-BR");
  const [language, setLanguage] = useState<keyof typeof messages>(() =>
    getLocales()[0]?.languageCode?.toLowerCase() === "pt" ? "pt" : "en",
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      const deviceLocale = getLocales()[0];
      setLocale(deviceLocale?.languageTag ?? "en-US");
      setLanguage(deviceLocale?.languageCode?.toLowerCase() === "pt" ? "pt" : "en");
    });
    return () => subscription.remove();
  }, []);

  return { text: messages[language], locale };
}
