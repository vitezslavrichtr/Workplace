import { orderRankField, orderRankOrdering } from '@sanity/orderable-document-list';
import { FilterIcon } from '@sanity/icons/Filter';
import { TagIcon } from '@sanity/icons/Tag';
import { TagsIcon } from '@sanity/icons/Tags';
import { ArchiveIcon } from '@sanity/icons/Archive';

// Categories: the Design filter bar, in the order you drag them.
export const category = {
  name: 'category', title: 'Category', type: 'document', icon: FilterIcon,
  fields: [
    { name: 'title', title: 'Name', type: 'string', validation: (r) => r.required() },
    { name: 'badge', title: 'Badge', type: 'string', description: 'The letter shown on cards and in the filter bar, e.g. S for Sports.', validation: (r) => r.required().max(2) },
    { name: 'isCaseStudies', title: 'This is the "Case studies" category', type: 'boolean', initialValue: false, readOnly: true, hidden: ({ document }) => !document?.isCaseStudies, description: 'Case studies are added to it automatically.' },
    orderRankField({ type: 'category' }),
  ],
  orderings: [orderRankOrdering],
  preview: { select: { title: 'title', badge: 'badge' }, prepare: ({ title, badge }) => ({ title, subtitle: badge ? `Badge: ${badge}` : '' }) },
};

// Subcategories: the dropdown under a category, e.g. Sports → Hockey.
export const subcategory = {
  name: 'subcategory', title: 'Subcategory', type: 'document', icon: TagsIcon,
  fields: [
    { name: 'title', title: 'Name', type: 'string', validation: (r) => r.required() },
    { name: 'category', title: 'Belongs to', type: 'reference', to: [{ type: 'category' }], options: { disableNew: true }, validation: (r) => r.required() },
    { name: 'icon', title: 'Icon (optional)', type: 'file', options: { accept: 'image/svg+xml' }, description: 'A small 14×14 SVG for the dropdown. Hockey, Football, Counter Strike 2 and the others already have built-in icons.' },
    orderRankField({ type: 'subcategory' }),
  ],
  orderings: [orderRankOrdering],
  preview: { select: { title: 'title', cat: 'category.title' }, prepare: ({ title, cat }) => ({ title, subtitle: cat ? `${cat} → ${title}` : 'No category' }) },
};

// Tags: your own organisation, not shown on the site.
export const tag = {
  name: 'tag', title: 'Tag', type: 'document', icon: TagIcon,
  fields: [{
    name: 'title', title: 'Name', type: 'string',
    validation: (r) => r.required().custom(async (value, ctx) => {
      if (!value) return true;
      const id = ctx.document._id.replace(/^drafts\./, '');
      const n = await ctx.getClient({ apiVersion: '2025-02-19' }).fetch('count(*[_type == "tag" && lower(title) == lower($t) && !(_id in [$id, "drafts." + $id])])', { t: value.trim(), id });
      return n ? 'A tag with this name already exists — use Merge instead.' : true;
    }),
  }],
  orderings: [{ title: 'Name', name: 'title', by: [{ field: 'title', direction: 'asc' }] }],
  preview: { select: { title: 'title' } },
};

// Archive: one page with every Archive image, in the order you drag them.
export const archive = {
  name: 'archive', title: 'Archive', type: 'document', icon: ArchiveIcon,
  fields: [{
    name: 'items', title: 'Archive', type: 'array',
    description: 'Drag images or videos here (many at once is fine), then drag them into order. Title and date are optional.',
    options: { layout: 'grid' },
    of: [
      { type: 'image', name: 'archiveImage', title: 'Image or GIF', fields: [
        { name: 'title', title: 'Title (optional)', type: 'string' },
        { name: 'date', title: 'Date (optional)', type: 'date', options: { dateFormat: 'MMMM YYYY' } },
        { name: 'crisp', title: 'Crisp', type: 'boolean', initialValue: false },
      ] },
      { type: 'file', name: 'archiveVideo', title: 'Video (MP4)', options: { accept: 'video/mp4,video/webm' }, fields: [
        { name: 'title', title: 'Title (optional)', type: 'string' },
        { name: 'poster', title: 'Cover frame (optional)', type: 'image' },
      ] },
    ],
  }],
  preview: { prepare: () => ({ title: 'Archive' }) },
};

// Written by the site build (GIF → video, video size + poster). Never edited by hand.
export const derivedMedia = {
  name: 'derivedMedia', title: 'Processed media', type: 'document',
  readOnly: true,
  fields: [
    { name: 'source', type: 'string' },
    { name: 'video', type: 'file' },
    { name: 'poster', type: 'image' },
    { name: 'width', type: 'number' },
    { name: 'height', type: 'number' },
  ],
};
