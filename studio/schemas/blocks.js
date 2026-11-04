import { ImageIcon } from '@sanity/icons/Image';
import { ImagesIcon } from '@sanity/icons/Images';
import { PlayIcon } from '@sanity/icons/Play';
import { BlockContentIcon } from '@sanity/icons/BlockContent';
import { TextIcon } from '@sanity/icons/Text';
import { BlockquoteIcon } from '@sanity/icons/Blockquote';
import { RemoveIcon } from '@sanity/icons/Remove';
import { SparklesIcon } from '@sanity/icons/Sparkles';
import { createElement } from 'react';
import { GalleryThumb } from '../components/GalleryThumb.jsx';

// Case-study page blocks. Each is one card in the "Page content" list: add with +, drag to
// reorder, duplicate or remove from its menu.
const crisp = { name: 'crisp', title: 'Crisp', type: 'boolean', initialValue: false, description: 'Gentler compression for fine type and sharp edges.' };
const width = (initialValue) => ({ name: 'width', title: 'Width', type: 'string', initialValue, options: { list: [{ title: 'Full width', value: 'full' }, { title: 'Inset', value: 'inset' }], layout: 'radio', direction: 'horizontal' } });
const caption = { name: 'caption', title: 'Caption (optional)', type: 'string' };
const thumb = (url, kind) => () => createElement(GalleryThumb, { url, kind });

// Gallery items: still images and GIFs share the image slot (as before, so existing galleries
// stay valid); MP4 videos get their own. Dropping several files sorts each into the right one.
// GIFs and videos show a moving thumbnail with a "GIF" / "Video" label.
const galleryImage = {
  type: 'image', fields: [crisp], options: { accept: 'image/*' },
  preview: {
    select: { asset: 'asset', ext: 'asset.extension', url: 'asset.url', name: 'asset.originalFilename' },
    prepare: ({ asset, ext, url, name }) => (ext === 'gif'
      ? { title: name || 'GIF', subtitle: 'GIF', media: thumb(url, 'gif') }
      : { title: name || 'Image', subtitle: 'Image', media: asset ? { asset } : ImageIcon }),
  },
};
const galleryVideo = {
  name: 'galleryVideo', title: 'Video (MP4)', type: 'file', options: { accept: 'video/mp4,video/webm' },
  preview: {
    select: { url: 'asset.url', name: 'asset.originalFilename' },
    prepare: ({ url, name }) => ({ title: name || 'Video', subtitle: 'Video', media: thumb(url, 'video') }),
  },
};

export const caseStudyBlocks = [
  {
    name: 'csImage', title: 'Image', type: 'object', icon: ImageIcon,
    fields: [
      { name: 'image', title: 'Image', type: 'image', fields: [crisp], validation: (r) => r.required() },
      width('full'),
      caption,
    ],
    preview: { select: { media: 'image', caption: 'caption', width: 'width' }, prepare: ({ media, caption, width }) => ({ title: 'Image', subtitle: [width === 'inset' ? 'Inset' : 'Full width', caption].filter(Boolean).join(' · '), media }) },
  },
  {
    name: 'csGallery', title: 'Gallery', type: 'object', icon: ImagesIcon,
    fields: [
      { name: 'images', title: 'Images, GIFs and videos', type: 'array', of: [galleryImage, galleryVideo], options: { layout: 'grid' }, description: 'Drop several images, GIFs and MP4 videos at once; drag to reorder. GIFs play as they are; videos play silently on a loop.', validation: (r) => r.min(2).error('A gallery needs at least 2 items.') },
      { name: 'columns', title: 'Columns', type: 'number', initialValue: 2, options: { list: [2, 3], layout: 'radio', direction: 'horizontal' }, description: 'Images in a row share one height, so nothing is cropped. 2 columns also suit before / after.' },
      caption,
    ],
    preview: {
      select: { i0: 'images.0', images: 'images', columns: 'columns' },
      prepare: ({ i0, images, columns }) => {
        // The preview receives the list as an object keyed by position, not an array.
        const list = Array.isArray(images) ? images : Object.values(images || {}), videos = list.filter((m) => m?._type === 'galleryVideo').length;
        return { title: 'Gallery', subtitle: [`${list.length} items`, videos ? `${videos} video${videos > 1 ? 's' : ''}` : null, `${columns || 2} columns`].filter(Boolean).join(' · '), media: i0?._type === 'galleryVideo' ? ImagesIcon : i0 };
      },
    },
  },
  {
    name: 'csAnimation', title: 'Animation / GIF', type: 'object', icon: SparklesIcon,
    description: 'A looping animation without sound. GIFs are turned into small, smooth video loops automatically.',
    fields: [
      { name: 'animation', title: 'GIF', type: 'image', options: { accept: 'image/gif,image/webp,image/png' } },
      { name: 'video', title: '…or an MP4 loop', type: 'file', options: { accept: 'video/mp4,video/webm' } },
      width('inset'),
      caption,
    ],
    validation: (r) => r.custom((v) => (v?.animation?.asset || v?.video?.asset ? true : 'Add a GIF or an MP4.')),
    preview: { select: { media: 'animation', video: 'video.asset.originalFilename' }, prepare: ({ media, video }) => ({ title: 'Animation', subtitle: video || (media ? 'GIF' : 'Empty'), media: media || SparklesIcon }) },
  },
  {
    name: 'csVideo', title: 'Video', type: 'object', icon: PlayIcon,
    description: 'A video with sound and play controls.',
    fields: [
      { name: 'file', title: 'Video file (MP4)', type: 'file', options: { accept: 'video/mp4,video/webm' }, validation: (r) => r.required() },
      { name: 'poster', title: 'Cover frame (optional)', type: 'image', description: 'Leave empty to use the first frame.' },
      width('full'),
      caption,
    ],
    preview: { select: { name: 'file.asset.originalFilename', media: 'poster' }, prepare: ({ name, media }) => ({ title: 'Video', subtitle: name, media: media || PlayIcon }) },
  },
  {
    name: 'csText', title: 'Text', type: 'object', icon: TextIcon,
    fields: [{ name: 'text', title: 'Text', type: 'array', of: [{ type: 'block', styles: [{ title: 'Normal', value: 'normal' }], lists: [], marks: { decorators: [{ title: 'Bold', value: 'strong' }, { title: 'Italic', value: 'em' }], annotations: [] } }] }],
    preview: { select: { text: 'text' }, prepare: ({ text }) => ({ title: 'Text', subtitle: (text || []).map((b) => (b.children || []).map((c) => c.text).join('')).join(' ').slice(0, 90) }) },
  },
  {
    name: 'csHeading', title: 'Heading', type: 'object', icon: BlockContentIcon,
    fields: [{ name: 'text', title: 'Heading', type: 'string', validation: (r) => r.required() }],
    preview: { select: { title: 'text' }, prepare: ({ title }) => ({ title: title || 'Heading', subtitle: 'Heading' }) },
  },
  {
    name: 'csQuote', title: 'Quote', type: 'object', icon: BlockquoteIcon,
    fields: [
      { name: 'text', title: 'Quote', type: 'text', rows: 3, validation: (r) => r.required() },
      { name: 'attribution', title: 'Who said it (optional)', type: 'string' },
    ],
    preview: { select: { title: 'text', by: 'attribution' }, prepare: ({ title, by }) => ({ title: title ? `“${title}”` : 'Quote', subtitle: by ? `— ${by}` : 'Quote' }) },
  },
  {
    name: 'csDivider', title: 'Divider', type: 'object', icon: RemoveIcon,
    fields: [{ name: 'style', title: 'Style', type: 'string', initialValue: 'ruler', readOnly: true, hidden: true }],
    preview: { prepare: () => ({ title: 'Divider' }) },
  },
];
