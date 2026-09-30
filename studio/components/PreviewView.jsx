import { useEffect, useMemo, useRef, useState } from 'react';
import { useClient } from 'sanity';
import { Card, Text, Box } from '@sanity/ui';
import { normalize } from '../../shared/content.mjs';

// Preview tab: the real website in a frame, showing the draft you're editing (updates as you
// type). It uses exactly the same code as the published site, so what you see is what you get.
const SITE = (process.env.SANITY_STUDIO_SITE_URL || 'https://chilldesign.net').replace(/\/$/, '');

export function PreviewView({ document: { displayed } }) {
  const client = useClient({ apiVersion: '2025-02-19' });
  const frame = useRef(null);
  const [ready, setReady] = useState(false);
  const [lookup, setLookup] = useState(null);
  const { projectId, dataset } = client.config();
  // Draft images aren't in the site's cache yet, so the preview reads them straight from Sanity.
  const media = useMemo(() => ({ host: 'https://cdn.sanity.io', projectId, dataset }), [projectId, dataset]);

  const refs = JSON.stringify([...(displayed?.categories || []), ...(displayed?.subcategories || [])].map((r) => r._ref));
  useEffect(() => {
    client.fetch('*[_type in ["category", "subcategory", "derivedMedia"]]', {}, { perspective: 'previewDrafts' }).then(setLookup);
  }, [client, refs]);

  useEffect(() => {
    const onMsg = (e) => { if (e.origin === SITE && e.data?.type === 'chill-preview-ready') setReady(true); };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const project = useMemo(() => {
    if (!displayed || !lookup) return null;
    const doc = { ...displayed, _id: String(displayed._id).replace(/^drafts\./, '') };
    return normalize([...lookup, doc], { media }).content.projects[0] || null;
  }, [displayed, lookup, media]);

  useEffect(() => {
    if (ready && project?.media?.length) frame.current?.contentWindow?.postMessage({ type: 'chill-preview', project, media }, SITE);
  }, [ready, project, media]);

  return (
    <Box style={{ position: 'relative', height: '100%' }}>
      {!project?.media?.length && (
        <Card padding={4} tone="caution" style={{ position: 'absolute', inset: '12px 12px auto', zIndex: 1 }}>
          <Text size={1}>Add {displayed?.kind === 'caseStudy' ? 'a cover' : 'an image'} to see the preview.</Text>
        </Card>
      )}
      <iframe ref={frame} title="Preview" src={`${SITE}/?preview`} style={{ width: '100%', height: '100%', border: 0, display: 'block' }} />
    </Box>
  );
}
