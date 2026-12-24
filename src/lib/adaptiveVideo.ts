export type VideoTier = 'phone' | 'compact' | 'desktop' | 'hd';

export interface AdaptiveVideoSources {
  phone?: string;
  compact: string;
  desktop: string;
  hd?: string;
}

export interface AdaptiveVideoOptions {
  sources: AdaptiveVideoSources;
  /** Optional element that fades out / hides once the video is actually playing */
  posterEl?: HTMLElement | null;
  /** Optional manual HD toggle button (uses aria-pressed) */
  hdToggleEl?: HTMLButtonElement | null;
  /** Optional status/feedback text element for stalled or failed playback */
  feedbackEl?: HTMLElement | null;
  /** Autoplay when in view (respects prefers-reduced-motion and saveData) */
  autoplay?: boolean;
  /** Keep muted when autoplaying */
  muted?: boolean;
  /** Optional IntersectionObserver visibility threshold (default 0.05) */
  threshold?: number;
  /** Optional callback fired when active tier changes */
  onTierChange?: (tier: VideoTier, src: string) => void;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

const HIGH_PROFILE_CODEC = 'video/mp4; codecs="avc1.640033"';

export function attachAdaptiveVideo(
  video: HTMLVideoElement,
  options: AdaptiveVideoOptions
): () => void {
  const {
    sources,
    posterEl = null,
    hdToggleEl = null,
    feedbackEl = null,
    autoplay = false,
    muted = true,
    threshold = 0.05,
    onTierChange,
  } = options;

  const v = video;
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const portraitPhoneMq = window.matchMedia(
    '(max-width: 700px) and (orientation: portrait), (max-aspect-ratio: 3/5)'
  );
  const shortLandscapeMq = window.matchMedia(
    '(max-height: 560px) and (orientation: landscape)'
  );
  const portraitMq = window.matchMedia('(orientation: portrait)');
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;

  const canPlayHd = Boolean(sources.hd) && v.canPlayType(HIGH_PROFILE_CODEC) !== '';
  const isSlowNet = Boolean(
    conn?.saveData ||
      (conn?.effectiveType && /2g|3g/.test(conn.effectiveType)) ||
      (typeof conn?.downlink === 'number' && conn.downlink > 0 && conn.downlink < 4)
  );
  const allowAutoHd =
    canPlayHd &&
    !conn?.saveData &&
    !(conn?.effectiveType && /2g|3g/.test(conn.effectiveType)) &&
    !(typeof conn?.downlink === 'number' && conn.downlink > 0 && conn.downlink < 10) &&
    window.innerWidth * window.devicePixelRatio >= 2400;

  let manualHd: boolean | undefined;
  let fallbackTier: VideoTier | null = null;
  let activeTier: VideoTier = 'desktop';
  let inView = !autoplay;
  let pageVisible = !document.hidden;
  let stallTimer: number | null = null;
  let userRequestedPlay = autoplay && !reducedMotionMq.matches && !conn?.saveData;
  let destroyed = false;
  let loadSeq = 0;

  const clearStallTimer = () => {
    if (stallTimer !== null) {
      window.clearTimeout(stallTimer);
      stallTimer = null;
    }
  };

  const setFeedback = (msg: string) => {
    if (feedbackEl) feedbackEl.textContent = msg;
  };

  const pickTier = (): VideoTier => {
    if (fallbackTier && sources[fallbackTier]) return fallbackTier;

    if (portraitPhoneMq.matches && sources.phone) {
      return 'phone';
    }

    const wantHd = canPlayHd && !portraitMq.matches && (manualHd ?? allowAutoHd);
    if (wantHd && sources.hd) {
      return 'hd';
    }

    const useCompact =
      isSlowNet ||
      shortLandscapeMq.matches ||
      window.innerWidth * window.devicePixelRatio <= 1100;

    return useCompact ? 'compact' : 'desktop';
  };

  const getSrcForTier = (tier: VideoTier): string => {
    return sources[tier] || sources.desktop || sources.compact;
  };

  const syncHdButton = () => {
    if (!hdToggleEl) return;
    hdToggleEl.hidden = !canPlayHd || portraitMq.matches;
    hdToggleEl.setAttribute('aria-pressed', String(activeTier === 'hd'));
    hdToggleEl.setAttribute(
      'aria-label',
      activeTier === 'hd' ? 'Switch video to standard quality' : 'Switch video to HD 1080p quality'
    );
  };

  const revealPicture = () => {
    v.classList.remove('opacity-0');
    v.classList.add('opacity-100');
    v.dataset.hasPicture = 'true';
    if (posterEl) {
      posterEl.classList.add('opacity-0');
    }
  };

  const hidePicture = () => {
    v.classList.remove('opacity-100');
    v.classList.add('opacity-0');
    delete v.dataset.hasPicture;
    if (posterEl) {
      posterEl.classList.remove('opacity-0');
    }
  };

  const cascadeFallback = () => {
    if (destroyed) return;
    clearStallTimer();
    const current = activeTier;

    if (current === 'hd') {
      fallbackTier = 'desktop';
    } else if (current === 'desktop') {
      fallbackTier = 'compact';
    } else if (current === 'phone') {
      fallbackTier = 'compact';
    } else {
      // Already on compact and failed
      setFeedback('Video unavailable right now. Press play to retry.');
      hidePicture();
      return;
    }

    applySource(true);
  };

  const armStallWatchdog = () => {
    clearStallTimer();
    const seq = loadSeq;
    const timeoutMs = activeTier === 'hd' ? 4000 : 6500;
    stallTimer = window.setTimeout(() => {
      if (destroyed || seq !== loadSeq) return;
      if (!v.paused && v.readyState < 3) {
        cascadeFallback();
      }
    }, timeoutMs);
  };

  const applySource = (shouldPlay: boolean) => {
    if (destroyed) return;
    const nextTier = pickTier();
    const nextSrc = getSrcForTier(nextTier);
    const currentSrcAttr = v.getAttribute('src') || '';
    const changed = currentSrcAttr !== nextSrc;

    activeTier = nextTier;
    syncHdButton();

    if (changed) {
      const prevTime = v.readyState > 0 ? v.currentTime : 0;
      const seq = ++loadSeq;
      setFeedback('');
      hidePicture();
      v.src = nextSrc;
      v.load();

      if (prevTime > 0) {
        const restoreTime = () => {
          if (!destroyed && seq === loadSeq) {
            try {
              v.currentTime = prevTime;
            } catch {
              // ignore seek errors before duration ready
            }
          }
        };
        v.addEventListener('loadedmetadata', restoreTime, { once: true });
      }
      onTierChange?.(nextTier, nextSrc);
    }

    if (shouldPlay && pageVisible && inView) {
      v.play().catch(() => {
        // Autoplay may be blocked by browser policy until user interaction
      });
      if (v.readyState < 3) armStallWatchdog();
    }
  };

  // Pre-assign poster/tier without forcing download when user hasn't asked to play
  const initialTier = pickTier();
  activeTier = initialTier;
  syncHdButton();

  if (autoplay) {
    v.muted = muted;
    v.defaultMuted = muted;
    // Set src right away only if reduced-motion and saveData are off
    if (userRequestedPlay) {
      applySource(true);
    }
  } else {
    // Non-autoplay player (e.g., Office Tour): assign best source without downloading (preload="none")
    const src = getSrcForTier(initialTier);
    if (v.getAttribute('src') !== src) {
      v.src = src;
    }
    onTierChange?.(initialTier, src);
  }

  const onPlaying = () => {
    clearStallTimer();
    setFeedback('');
    revealPicture();
  };

  const onCanPlay = () => {
    clearStallTimer();
    if (!v.paused && v.readyState >= 3) revealPicture();
  };

  const onWaiting = () => {
    if (!v.paused && pageVisible && inView) armStallWatchdog();
  };

  const onError = () => {
    if (v.error) cascadeFallback();
  };

  const onPlayIntent = () => {
    userRequestedPlay = true;
    setFeedback('');
    if (!v.getAttribute('src')) {
      applySource(true);
    } else if (v.readyState < 3) {
      armStallWatchdog();
    }
  };

  const onTimeUpdate = () => {
    if (activeTier !== 'hd' || manualHd !== undefined || document.hidden || v.paused) return;
    const q = v.getVideoPlaybackQuality?.();
    if (q && q.totalVideoFrames >= 72 && q.droppedVideoFrames > q.totalVideoFrames * 0.08) {
      fallbackTier = 'desktop';
      applySource(true);
    }
  };

  const onHdClick = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    const currentlyHd = activeTier === 'hd';
    manualHd = !currentlyHd;
    fallbackTier = null;
    applySource(userRequestedPlay || !v.paused);
  };

  const onMediaChange = () => {
    fallbackTier = null;
    const shouldResume = userRequestedPlay && !v.paused;
    applySource(shouldResume);
  };

  const onReducedMotionChange = () => {
    if (reducedMotionMq.matches) {
      userRequestedPlay = false;
      clearStallTimer();
      v.pause();
      hidePicture();
    }
  };

  const onVisibilityChange = () => {
    pageVisible = !document.hidden;
    if (!pageVisible) {
      clearStallTimer();
      if (autoplay && !v.paused) v.pause();
    } else if (autoplay && userRequestedPlay && inView) {
      applySource(true);
    }
  };

  const onPageHide = () => {
    clearStallTimer();
    v.pause();
  };

  v.addEventListener('playing', onPlaying);
  v.addEventListener('canplay', onCanPlay);
  v.addEventListener('waiting', onWaiting);
  v.addEventListener('error', onError);
  v.addEventListener('play', onPlayIntent);
  v.addEventListener('timeupdate', onTimeUpdate);
  hdToggleEl?.addEventListener('click', onHdClick);

  portraitPhoneMq.addEventListener('change', onMediaChange);
  shortLandscapeMq.addEventListener('change', onMediaChange);
  portraitMq.addEventListener('change', onMediaChange);
  reducedMotionMq.addEventListener('change', onReducedMotionChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);

  let observer: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inView = entry.isIntersecting;
        if (!autoplay) {
          if (!inView && !v.paused) v.pause();
          return;
        }
        if (inView && userRequestedPlay && pageVisible) {
          applySource(true);
        } else {
          clearStallTimer();
          v.pause();
        }
      },
      { threshold }
    );
    observer.observe(v);
  }

  return () => {
    destroyed = true;
    clearStallTimer();
    observer?.disconnect();
    v.removeEventListener('playing', onPlaying);
    v.removeEventListener('canplay', onCanPlay);
    v.removeEventListener('waiting', onWaiting);
    v.removeEventListener('error', onError);
    v.removeEventListener('play', onPlayIntent);
    v.removeEventListener('timeupdate', onTimeUpdate);
    hdToggleEl?.removeEventListener('click', onHdClick);
    portraitPhoneMq.removeEventListener('change', onMediaChange);
    shortLandscapeMq.removeEventListener('change', onMediaChange);
    portraitMq.removeEventListener('change', onMediaChange);
    reducedMotionMq.removeEventListener('change', onReducedMotionChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', onPageHide);
  };
}
