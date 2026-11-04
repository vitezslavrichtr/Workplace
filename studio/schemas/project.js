import { orderRankField } from '@sanity/orderable-document-list';
import { ImagesIcon } from '@sanity/icons/Images';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { caseStudyBlocks } from './blocks.js';

const isCS = ({ document }) => document?.kind === 'caseStudy';

// One image / GIF / video in a project. Drop several files at once onto the list.
export const mediaImage = {
  name: 'mediaImage', title: 'Image or GIF', type: 'image',
  options: { accept: 'image/*' },
  fields: [
    { name: 'crisp', title: 'Crisp', type: 'boolean', initialValue: false, description: 'For fine type, logos or sharp edges: served with gentler compression (lossless in the viewer).' },
    { name: 'hideInGrid', title: 'Hide from the grid', type: 'boolean', initialValue: false, description: 'Still shown when the project is opened, but not as its own card.' },
  ],
};
export const mediaVideo = {
  name: 'mediaVideo', title: 'Video (MP4)', type: 'file',
  options: { accept: 'video/mp4,video/webm' },
  fields: [
    { name: 'poster', title: 'Cover frame (optional)', type: 'image', description: 'Shown before the video plays. Leave empty to use its first frame automatically.' },
    { name: 'hideInGrid', title: 'Hide from the grid', type: 'boolean', initialValue: false },
  ],
};

export const project = {
  name: 'project', title: 'Project', type: 'document', icon: ImagesIcon,
  groups: [
    { name: 'main', title: 'Project', default: true },
    { name: 'story', title: 'Case study page', hidden: (ctx) => !isCS(ctx) },
    { name: 'more', title: 'More' },
  ],
  fields: [
    {
      name: 'kind', title: 'Type', type: 'string', group: 'main', initialValue: 'project',
      options: { list: [{ title: 'Design project', value: 'project' }, { title: 'Case study', value: 'caseStudy' }], layout: 'radio', direction: 'horizontal' },
      validation: (r) => r.required(),
    },
    { name: 'title', title: 'Title', type: 'string', group: 'main', validation: (r) => r.required() },
    {
      name: 'date', title: 'Date', type: 'date', group: 'main', options: { dateFormat: 'MMMM YYYY' },
      initialValue: () => new Date().toISOString().slice(0, 10),
      description: 'Sets the "Latest" order (newest first) and the year shown in the viewer.',
      validation: (r) => r.required(),
    },
    {
      name: 'cover', title: 'Cover', type: 'image', group: 'main', hidden: (ctx) => !isCS(ctx),
      description: 'The case study\'s card in Design, and the big image at the top of its page.',
      fields: mediaImage.fields.slice(0, 1),
      validation: (r) => r.custom((v, ctx) => (isCS(ctx) && !v?.asset ? 'Add a cover image.' : true)),
    },
    {
      name: 'media', title: 'Images, GIFs and videos', type: 'array', group: 'main', hidden: isCS,
      description: 'Drag files here (several at once is fine), then drag them into order. Each one becomes a card in Design.',
      of: [mediaImage, mediaVideo],
      options: { layout: 'grid' },
      validation: (r) => r.custom((v, ctx) => (!isCS(ctx) && !(v || []).length ? 'Add at least one image or video.' : true)),
    },
    {
      name: 'categories', title: 'Category', type: 'array', group: 'main',
      description: 'Where it appears in the Design filters. Case studies also appear under "Case studies" automatically.',
      of: [{ type: 'reference', to: [{ type: 'category' }], options: { disableNew: true, filter: 'isCaseStudies != true' } }],
      validation: (r) => r.custom((v, ctx) => (!isCS(ctx) && !(v || []).length ? 'Choose at least one category.' : true)),
    },
    {
      name: 'subcategories', title: 'Subcategory', type: 'array', group: 'main',
      description: 'Optional. Only the subcategories of the categories above are offered.',
      of: [{
        type: 'reference', to: [{ type: 'subcategory' }],
        options: {
          disableNew: true,
          filter: ({ document }) => ({ filter: 'category._ref in $cats', params: { cats: (document?.categories || []).map((c) => c._ref) } }),
        },
      }],
    },
    {
      name: 'tags', title: 'Tags', type: 'array', group: 'main',
      description: 'Your own labels for organising work (not shown on the site). Type to find one, or create a new tag right here.',
      of: [{ type: 'reference', to: [{ type: 'tag' }] }],
      options: { layout: 'tags' },
    },
    { name: 'description', title: 'Description', type: 'text', rows: 4, group: 'main', description: 'Shown in the viewer under "Project info". On a case study: under the intro.' },

    // Case-study page
    { name: 'intro', title: 'Intro', type: 'text', rows: 4, group: 'story', hidden: (ctx) => !isCS(ctx) },
    { name: 'client', title: 'Client', type: 'string', group: 'story', hidden: (ctx) => !isCS(ctx) },
    { name: 'role', title: 'Role', type: 'string', group: 'story', hidden: (ctx) => !isCS(ctx) },
    { name: 'projectType', title: 'Project type', type: 'string', group: 'story', hidden: (ctx) => !isCS(ctx), description: 'For example: Season identity, Broadcast package.' },
    { name: 'tools', title: 'Tools', type: 'string', group: 'story', hidden: (ctx) => !isCS(ctx), description: 'Separate with commas, e.g. Photoshop, Illustrator, After Effects. Each tool becomes a tag.' },
    {
      name: 'content', title: 'Page content', type: 'array', group: 'story', hidden: (ctx) => !isCS(ctx),
      description: 'Add blocks with the + button, drag them by the handle to reorder.',
      of: caseStudyBlocks,
    },

    { name: 'alsoInArchive', title: 'Also show in Archive', type: 'boolean', initialValue: false, group: 'more' },
    { name: 'slug', title: 'Web address', type: 'slug', group: 'more', options: { source: 'title', maxLength: 80 }, description: 'Filled in automatically from the title if left empty.' },
    orderRankField({ type: 'project', newItemPosition: 'before' }),
  ],
  orderings: [
    { title: 'Newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] },
    { title: 'Title', name: 'title', by: [{ field: 'title', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'title', kind: 'kind', date: 'date', cat0: 'categories.0.title', cat1: 'categories.1.title', cover: 'cover', m0: 'media.0' },
    prepare({ title, kind, date, cat0, cat1, cover, m0 }) {
      const cats = [cat0, cat1].filter(Boolean).join(', ');
      return {
        title: title || 'Untitled',
        subtitle: [kind === 'caseStudy' ? 'Case study' : null, cats, date ? date.slice(0, 4) : null].filter(Boolean).join(' · '),
        media: kind === 'caseStudy' ? cover : m0?.asset ? m0 : (kind === 'caseStudy' ? DocumentTextIcon : ImagesIcon),
      };
    },
  },
};
