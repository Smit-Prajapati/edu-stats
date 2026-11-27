import { createContext, useContext } from 'react';
import type { RankedEntry } from './types';

/**
 * The layout test: when set, the podium of every "Top students" slide shows these made-up students instead of the
 * real top three (the rest of the slide stays real). Null = the real slide.
 */
export const PodiumPreview = createContext<RankedEntry[] | null>(null);
export const usePodiumPreview = () => useContext(PodiumPreview);
