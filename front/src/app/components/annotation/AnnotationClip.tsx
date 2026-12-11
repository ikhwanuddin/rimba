import { useMemo } from "react";

import Player from "@/app/components/audio/Player";
import SelectedSoundEventAnnotation from "@/app/components/sound_event_annotations/SelectedSoundEventAnnotation";
import ClipAnnotationCanvas from "@/app/components/spectrograms/ClipAnnotationCanvas";
import SettingsMenu from "@/app/components/spectrograms/SettingsMenu";
import ViewportBar from "@/app/components/spectrograms/ViewportBar";
import ViewportToolbar from "@/app/components/spectrograms/ViewportToolbar";

import useClipAnnotation from "@/app/hooks/api/useClipAnnotation";
import useAnnotationHotkeys from "@/app/hooks/hotkeys/useAnnotationHotkeys";
import useAudioSettings from "@/app/hooks/settings/useAudioSettings";
import useSpectrogramSettings from "@/app/hooks/settings/useSpectrogramSettings";

import AnnotationControls from "@/lib/components/annotation/AnnotationControls";
import ClipAnnotationSpectrogramBase from "@/lib/components/clip_annotations/ClipAnnotationSpectrogram";
import Empty from "@/lib/components/ui/Empty";

import useAnnotationState from "@/lib/hooks/annotation/useAnnotationState";
import useAnnotationTagPallete from "@/lib/hooks/annotation/useAnnotationTagPalette";
import useViewSettings from "@/lib/hooks/settings/useViewSettings";
import useSpectrogramAudio from "@/lib/hooks/spectrogram/useSpectrogramAudio";
import useSpectrogramState from "@/lib/hooks/spectrogram/useSpectrogramState";
import useClipViewport from "@/lib/hooks/window/useClipViewport";

import { t } from "@/lib/i18n";
import type { ClipAnnotation } from "@/lib/types";

import ListenSelection from "./ListenSelection";
import type { Band } from "./ListenSelection";

export default function ClipAnnotationSpectrogram({
  clipAnnotation,
  spectrogramSettings,
  audioSettings,
  viewSettings,
  tagPalette,
  height,
  simple = false,
  onListen,
}: {
  clipAnnotation: ClipAnnotation;
  spectrogramSettings: ReturnType<typeof useSpectrogramSettings>;
  audioSettings: ReturnType<typeof useAudioSettings>;
  viewSettings: ReturnType<typeof useViewSettings>;
  tagPalette: ReturnType<typeof useAnnotationTagPallete>;
  /** RIMBA: annotator view, only player, small box tools and canvas */
  simple?: boolean;
  height?: number;
  /** RIMBA: a filtered "Dengar pilihan" playback started (annotator view) */
  onListen?: (band: Band) => void;
}) {
  const { data = clipAnnotation } = useClipAnnotation({
    uuid: clipAnnotation.uuid,
    clipAnnotation,
  });

  const spectrogramState = useSpectrogramState();

  const annotationState = useAnnotationState({ spectrogramState });

  // RIMBA: the annotator always sees the whole clip (6 s), whatever view was saved
  const clipDuration = data.clip.end_time - data.clip.start_time;
  const view = useMemo(
    () =>
      simple
        ? { ...viewSettings.settings, duration: clipDuration }
        : viewSettings.settings,
    [simple, viewSettings.settings, clipDuration],
  );
  const viewport = useClipViewport({
    clip: data.clip,
    spectrogramSettings: spectrogramSettings.settings,
    viewSettings: view,
  });

  const audio = useSpectrogramAudio({
    viewport,
    recording: data.clip.recording,
    audioSettings: audioSettings.settings,
  });

  useAnnotationHotkeys({
    annotationState,
    audio,
    viewport,
    spectrogramState,
    // RIMBA: the box (3 s BirdNET window) cannot be drawn, moved or deleted here
    editable: !simple,
  });

  const canvas = (
    <ClipAnnotationCanvas
      height={height}
      clipAnnotation={data}
      audioSettings={audioSettings.settings}
      spectrogramSettings={spectrogramSettings.settings}
      spectrogramState={spectrogramState}
      annotationState={annotationState}
      recording={data.clip.recording}
      audio={audio}
      viewport={viewport}
      defaultTags={tagPalette.tags}
      enabled={!simple}
    />
  );

  return (
    <ClipAnnotationSpectrogramBase
      ViewportToolbar={
        simple ? undefined : (
          <ViewportToolbar state={spectrogramState} viewport={viewport} />
        )
      }
      Player={
        <Player
          audio={audio}
          samplerate={data.clip.recording.samplerate}
          wide
          onChangeSpeed={(speed) =>
            audioSettings.dispatch({ type: "setSpeed", speed })
          }
        />
      }
      SettingsMenu={
        simple ? undefined : (
          <SettingsMenu
            samplerate={data.clip.recording.samplerate}
            audioSettings={audioSettings}
            spectrogramSettings={spectrogramSettings}
            viewSettings={viewSettings}
          />
        )
      }
      ViewportBar={simple ? undefined : <ViewportBar viewport={viewport} />}
      AnnotationControls={
        simple ? undefined : (
          <AnnotationControls
            mode={annotationState.mode}
            geometryType={annotationState.geometryType}
            onDraw={annotationState.enableDrawing}
            onDelete={annotationState.enableDeleting}
            onSelect={annotationState.enableSelecting}
            onSelectGeometryType={annotationState.setGeometryType}
          />
        )
      }
      Canvas={
        simple ? (
          <ListenSelection
            viewport={viewport.viewport}
            recording={data.clip.recording}
            audio={audio}
            onListen={onListen}
          >
            {canvas}
          </ListenSelection>
        ) : (
          canvas
        )
      }
      SelectedSoundEvent={
        simple ? undefined : annotationState.selectedAnnotation != null ? (
          <SelectedSoundEventAnnotation
            soundEventAnnotation={annotationState.selectedAnnotation}
          />
        ) : (
          <Empty>
            {t("Belum ada kotak terpilih; klik kotak untuk melihat detailnya.")}
          </Empty>
        )
      }
    />
  );
}
