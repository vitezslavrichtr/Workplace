import { useEffect, useState } from 'react';
import { useClient } from 'sanity';
import { Card, Stack, Text, Heading, Button, Box } from '@sanity/ui';
import { CogIcon } from '@sanity/icons/Cog';
import { CheckmarkCircleIcon } from '@sanity/icons/CheckmarkCircle';

// One-click setup: creates the filter categories, their subcategories and starter tags,
// exactly as the website uses them today. Safe to press twice (it skips what exists).
const CATEGORIES = [
  ['case-studies', 'Case studies', 'C', []],
  ['esports', 'Esports', 'E', ['Counter Strike 2', 'Valorant']],
  ['sports', 'Sports', 'S', ['Hockey', 'American Football', 'Football']],
  ['social-media', 'Social Media', 'M', ['Gaming']],
  ['thumbnails', 'Thumbnails', 'T', ['IRL', 'Gaming']],
  ['posters', 'Posters', 'P', ['Movies']],
  ['3d', '3D', '3', []],
  ['stream-overlays', 'Stream Overlays', 'O', []],
];
const TAGS = ['Hockey', 'Matchday', 'Player Graphics', 'Jersey', 'Branding', 'Campaign', 'Social', 'Motion', '3D', 'Experimental'];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rank = (i) => `0|${(100000 + i * 5000).toString(36).padStart(6, '0')}:`; // valid order ranks, spaced for later drags

function SetupTool() {
  const client = useClient({ apiVersion: '2025-02-19' });
  const [state, setState] = useState({ loading: true });
  const load = () => client.fetch('{"cats": count(*[_type == "category"]), "subs": count(*[_type == "subcategory"]), "tags": count(*[_type == "tag"])}').then((c) => setState({ ...c, loading: false }));
  useEffect(() => { load(); }, []);

  async function run() {
    setState((s) => ({ ...s, busy: true }));
    const tx = client.transaction();
    let s = 0;
    CATEGORIES.forEach(([id, title, badge, subs], i) => {
      tx.createIfNotExists({ _id: `category-${id}`, _type: 'category', title, badge, orderRank: rank(i), ...(id === 'case-studies' ? { isCaseStudies: true } : {}) });
      subs.forEach((sub) => {
        tx.createIfNotExists({ _id: `subcategory-${id}-${slug(sub)}`, _type: 'subcategory', title: sub, category: { _type: 'reference', _ref: `category-${id}` }, orderRank: rank(s++) });
      });
    });
    TAGS.forEach((t) => tx.createIfNotExists({ _id: `tag-${slug(t)}`, _type: 'tag', title: t }));
    tx.createIfNotExists({ _id: 'archive', _type: 'archive', items: [] });
    await tx.commit();
    await load();
  }

  const done = state.cats > 0;
  return (
    <Box padding={5} style={{ maxWidth: 640 }}>
      <Stack space={5}>
        <Heading size={2}>Setup</Heading>
        <Text size={2} muted>Creates your Design filter categories (Case studies, Esports, Sports, Social Media, Thumbnails, Posters, 3D, Stream Overlays), their subcategories (Counter Strike 2, Valorant, Hockey, American Football, Football, Gaming, IRL, Movies), a starter set of tags and the Archive page. You only need to do this once.</Text>
        {state.loading ? <Text size={1}>Checking…</Text> : (
          <Card padding={4} radius={3} tone={done ? 'positive' : 'default'} border>
            <Stack space={4}>
              <Text size={1}>{state.cats} categories · {state.subs} subcategories · {state.tags} tags</Text>
              {done
                ? <Text size={1}><CheckmarkCircleIcon /> Set up. Edit them any time under Categories, Subcategories and Tags.</Text>
                : <Button tone="primary" text={state.busy ? 'Creating…' : 'Create categories, subcategories and tags'} disabled={state.busy} onClick={run} />}
            </Stack>
          </Card>
        )}
      </Stack>
    </Box>
  );
}

export const setupTool = { name: 'setup', title: 'Setup', icon: CogIcon, component: SetupTool };
