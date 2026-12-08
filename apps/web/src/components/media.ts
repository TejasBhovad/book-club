import { createContext, useContext } from "react";

type Media = {
  time: number;
  duration: number;
  /** The reader has pressed play (or resumed) at least once on this page. */
  hasPlayed: boolean;
  seek: (seconds: number, options?: { play?: boolean }) => void;
};

const MediaContext = createContext<Media>({ time: 0, duration: 0, hasPlayed: false, seek: () => {} });

export const MediaProvider = MediaContext.Provider;

export function useMedia() {
  return useContext(MediaContext);
}
