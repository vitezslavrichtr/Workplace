import { ImageIcon } from '@sanity/icons/Image';
import { ImagesIcon } from '@sanity/icons/Images';
import { PlayIcon } from '@sanity/icons/Play';
import { BlockContentIcon } from '@sanity/icons/BlockContent';
import { TextIcon } from '@sanity/icons/Text';
import { BlockquoteIcon } from '@sanity/icons/Blockquote';
import { RemoveIcon } from '@sanity/icons/Remove';
import { SparklesIcon } from '@sanity/icons/Sparkles';

// Case-study page blocks. Each is one card in the "Page content" list: add with +, drag to
// reorder, duplicate or remove from its menu.
const crisp = { name: 'crisp', title: 'Crisp', type: 'boolean', initialValue: false, description: 'Gentler compression for fine type and sharp edges.' };
const width = (initialValue) => ({ name: 'width', title: 'Width', type: 'string', initialValue, options: { list: [{ title: 'Full width', value: 'full' }, { title: 'Inset', value: 'inset' }], layout: 'radio', direction: 'horizontal' } });
const caption = { name: 'caption', title: 'Caption (optional)', type: 'string' };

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
      { name: 'images', title: 'Images', type: 'array', of: [{ type: 'image', fields: [crisp] }], options: { layout: 'grid' }, description: 'Drop several images at once; drag to reorder.', validation: (r) => r.min(2).error('A gallery needs at least 2 images.') },
      { name: 'columns', title: 'Columns', type: 'number', initialValue: 2, options: { list: [2, 3], layout: 'radio', direction: 'horizontal' }, description: 'Images in a row share one height, so nothing is cropped. 2 columns also suit before / after.' },
      caption,
    ],
    preview: { select: { i0: 'images.0', images: 'images', columns: 'columns' }, prepare: ({ i0, images, columns }) => ({ title: 'Gallery', subtitle: `${(images || []).length} images · ${columns || 2} columns`, media: i0 }) },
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
