import type { UserRole } from '@focusly/shared';
import { create } from 'zustand';

interface PreferencesState {
  lowBandwidthMode: boolean;
  captionsEnabled: boolean;
  previewRole: UserRole;
  toggleLowBandwidth: () => void;
  toggleCaptions: () => void;
  setPreviewRole: (role: UserRole) => void;
}

/**
 * Client-side accessibility, low-bandwidth, and navigation preview preferences.
 * Note: previewRole is for Step 4 UI navigation preview until Step 5 auth is wired.
 */
export const usePreferencesStore = create<PreferencesState>((set) => ({
  lowBandwidthMode: false,
  captionsEnabled: true,
  previewRole: 'learner',
  toggleLowBandwidth: () => set((state) => ({ lowBandwidthMode: !state.lowBandwidthMode })),
  toggleCaptions: () => set((state) => ({ captionsEnabled: !state.captionsEnabled })),
  setPreviewRole: (previewRole) => set({ previewRole }),
}));
