import { create } from 'zustand';

/** État lent du récit : ne change qu'aux étapes, jamais à chaque image. */
export type LaunchPhase = 'idle' | 'arming' | 'flying' | 'done';
interface StoryState {
  /** null tant qu'on ne sait pas ; false = repli SVG. */
  webgl: boolean | null; sceneReady: boolean; reduced: boolean; mobile: boolean;
  service: number; skill: number; other: number; aboutStep: number; section: string; launch: LaunchPhase; litServices: string[];
  set: (p: Partial<Omit<StoryState, 'set'>>) => void;
}
export const useStory = create<StoryState>((set) => ({
  webgl: null, sceneReady: false, reduced: false, mobile: false, service: 0, skill: 0, other: 0, aboutStep: 0, section: 'hero', launch: 'idle', litServices: [], set,
}));
