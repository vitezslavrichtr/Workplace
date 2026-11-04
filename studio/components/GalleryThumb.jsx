import { PlayIcon } from '@sanity/icons/Play';
import { SparklesIcon } from '@sanity/icons/Sparkles';

// A Gallery item's thumbnail in the admin: the video's first frame, or the GIF as it plays,
// with a small label so videos and GIFs stand apart from still images at a glance.
const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', display: 'block' }; // whole frame, like the image thumbnails
const badge = {
  position: 'absolute', left: 6, bottom: 6, display: 'flex', alignItems: 'center', gap: 2,
  padding: '2px 7px 2px 4px', borderRadius: 999, background: 'rgba(0, 0, 0, .72)', color: '#fff',
  font: '500 11px/16px Inter, system-ui, sans-serif', letterSpacing: '.02em', pointerEvents: 'none',
};

export function GalleryThumb({ url, kind }) {
  const video = kind === 'video';
  return (
    <span style={{ position: 'relative', display: 'block', width: '100%', height: '100%', minHeight: 33, overflow: 'hidden' }}>
      {url && (video
        ? <video src={`${url}#t=0.1`} muted playsInline preload="metadata" style={fill} />
        : <img src={url} alt="" loading="lazy" decoding="async" style={fill} />)}
      <span style={badge}>
        {video ? <PlayIcon style={{ fontSize: 17 }} /> : <SparklesIcon style={{ fontSize: 15 }} />}
        {video ? 'Video' : 'GIF'}
      </span>
    </span>
  );
}
