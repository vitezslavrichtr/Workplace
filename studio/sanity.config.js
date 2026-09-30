import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemas/index.js';
import { structure, defaultDocumentNode } from './structure.js';
import { setupTool } from './tools/setup.jsx';
import { tagActions } from './actions/tagActions.jsx';

// Set once in Cloudflare Pages (admin project) → Settings → Variables:
//   SANITY_STUDIO_PROJECT_ID, and optionally SANITY_STUDIO_DATASET, SANITY_STUDIO_SITE_URL.
const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'set-sanity-studio-project-id';
const dataset = process.env.SANITY_STUDIO_DATASET || 'production';
const SYSTEM = ['archive', 'derivedMedia'];

export default defineConfig({
  name: 'chilldesign',
  title: 'chilldesign',
  projectId,
  dataset,
  plugins: [structureTool({ title: 'Portfolio', structure, defaultDocumentNode })],
  tools: (prev) => [...prev, setupTool],
  schema: {
    types: schemaTypes,
    templates: (prev) => [
      ...prev.filter((t) => !SYSTEM.includes(t.schemaType)),
      { id: 'project-caseStudy', title: 'Case study', schemaType: 'project', value: { kind: 'caseStudy' } },
    ],
  },
  document: {
    // "+ Create" menu: projects, case studies, categories, subcategories, tags.
    newDocumentOptions: (prev) => prev.filter((i) => !SYSTEM.includes(i.templateId)),
    actions: (prev, { schemaType }) => {
      if (schemaType === 'tag') return tagActions(prev);
      if (schemaType === 'archive') return prev.filter((a) => !['duplicate', 'delete', 'unpublish'].includes(a.action));
      if (schemaType === 'derivedMedia') return [];
      return prev;
    },
  },
});
