import { useEffect, useRef } from 'preact/hooks';

/** 只在需要時載入影片，播放失敗時交回原來的像素場景。 */
export function useSceneVideo(url?: string) {
  const film = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (!url) return;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;
    film.current = video;
    void video.play().catch(() => {
      if (film.current === video) film.current = null;
    });
    return () => {
      if (film.current === video) film.current = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [url]);
  return film;
}
