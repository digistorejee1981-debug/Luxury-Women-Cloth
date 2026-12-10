import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ResilientImage } from './ResilientImage.tsx';

export function HeroSection() {
  const { heroCampaign, scrollToCatalog } = useStore();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const hasVideoFile = Boolean(heroCampaign?.videoUrl && heroCampaign.videoUrl.trim().length > 0);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasVideoFile) return;
    vid.muted = isMuted;
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, isMuted, hasVideoFile]);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const campaign = heroCampaign || {
    kicker: 'NEW SEASON, NEW STYLE',
    headline: 'Discover Your Perfect Fashion Collection.',
    subheadline: 'Autumn / Winter Atelier Edit',
    description:
      'Shop the Latest Trends with Premium Quality — fluid mulberry silk, Belgian linen, and structured Italian wool.',
    videoUrl: '',
    posterUrl: '/src/assets/images/hero_fashion_editorial_1796896543589.jpg',
    primaryCtaText: 'SHOP NOW',
    secondaryCtaText: 'EXPLORE COLLECTION',
  };

  return (
    <section className="relative w-full h-[540px] sm:h-[620px] lg:h-[680px] overflow-hidden bg-zinc-900">
      {/* Background Video or Editorial Motion Reel */}
      {hasVideoFile ? (
        <video
          ref={videoRef}
          src={campaign.videoUrl}
          poster={campaign.posterUrl}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div
          className={`absolute inset-0 w-full h-full transition-transform duration-[14000ms] ease-linear ${
            isPlaying ? 'scale-110' : 'scale-100'
          }`}
        >
          <ResilientImage
            src={campaign.posterUrl}
            alt="Maison Véra New Season Fashion Campaign"
            className="w-full h-full object-cover object-center"
          />
        </div>
      )}

      {/* Contrast Gradient Scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />

      {/* Editorial Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-14 sm:pb-20">
        <div className="max-w-2xl text-white">
          <p className="text-xs sm:text-sm font-medium tracking-[0.22em] text-stone-200 mb-3">
            {campaign.kicker}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl lg:text-[56px] font-medium leading-[1.12] tracking-tight text-balance mb-4">
            {campaign.headline}
          </h1>
          <p className="text-sm sm:text-base text-stone-200/95 leading-relaxed max-w-xl mb-8">
            {campaign.description}
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollToCatalog('All Products')}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-white text-zinc-950 text-xs font-semibold tracking-[0.14em] rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {campaign.primaryCtaText}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-white/10 backdrop-blur-sm border border-white/40 text-white text-xs font-semibold tracking-[0.14em] rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {campaign.secondaryCtaText}
            </button>
          </div>
        </div>
      </div>

      {/* Video Playback Controls (Bottom Right) */}
      <div className="absolute bottom-5 right-5 sm:bottom-8 sm:right-8 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause campaign reel' : 'Play campaign reel'}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white text-xs font-medium hover:bg-black/75 transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play'}</span>
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute campaign video' : 'Mute campaign video'}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white text-xs font-medium hover:bg-black/75 transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Sound On'}</span>
        </button>
      </div>
    </section>
  );
}
