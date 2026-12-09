import { useHotkeys } from "react-hotkeys-hook";

import type {
  AnnotationState,
  AudioController,
  SpectrogramState,
  ViewportController,
} from "@/lib/types";

export default function useAnnotationHotkeys({
  annotationState,
  audio,
  spectrogramState,
  viewport,
  enabled = true,
  editable = true,
}: {
  annotationState: AnnotationState;
  audio: AudioController;
  spectrogramState: SpectrogramState;
  viewport: ViewportController;
  enabled?: boolean;
  /** RIMBA: false keeps the boxes and the view fixed; only play/pause stays */
  editable?: boolean;
}) {
  useHotkeys("a", annotationState.enableDrawing, {
    preventDefault: true,
    description: "Enable annotation drawing",
    enabled: enabled && editable,
  });

  useHotkeys("d", annotationState.enableDeleting, {
    preventDefault: true,
    description: "Enable annotation deleting",
    enabled: enabled && editable,
  });

  useHotkeys("s", annotationState.enableSelecting, {
    preventDefault: true,
    description: "Enable annotation selecting",
    enabled: enabled && editable,
  });

  useHotkeys("space", audio.togglePlay, {
    preventDefault: true,
    description: "Toggle playing",
    enabled,
  });

  useHotkeys("z", spectrogramState.enableZooming, {
    description: "Enable spectrogram zooming",
    enabled: enabled && editable,
  });

  useHotkeys("x", spectrogramState.enablePanning, {
    description: "Enable spectrogram panning",
    enabled: enabled && editable,
  });

  useHotkeys("b", viewport.back, {
    description: "Go back to previous view",
    enabled: enabled && editable,
  });
}
