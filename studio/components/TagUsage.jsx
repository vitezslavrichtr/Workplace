import { useEffect, useState } from 'react';
import { useClient } from 'sanity';
import { IntentLink } from 'sanity/router';
import { Box, Stack, Text, Card } from '@sanity/ui';

// "Used in" tab on a tag: every project and case study that carries it, each one clickable.
export function TagUsage({ documentId }) {
  const client = useClient({ apiVersion: '2025-02-19' });
  const [items, setItems] = useState(null);
  const id = String(documentId).replace(/^drafts\./, '');
  useEffect(() => {
    client.fetch('*[_type == "project" && references($id) && !(_id in path("drafts.**"))] | order(date desc) {_id, title, kind, date}', { id }).then(setItems);
  }, [client, id]);
  return (
    <Box padding={4}>
      <Stack space={3}>
        {items === null && <Text size={1} muted>Loading…</Text>}
        {items?.length === 0 && <Text size={1} muted>No project uses this tag yet.</Text>}
        {items?.map((p) => (
          <Card key={p._id} padding={3} radius={2} border>
            <IntentLink intent="edit" params={{ id: p._id, type: 'project' }} style={{ textDecoration: 'none', color: 'inherit' }}>
              <Text size={1} weight="medium">{p.title || 'Untitled'}</Text>
              <Box marginTop={2}><Text size={1} muted>{[p.kind === 'caseStudy' ? 'Case study' : 'Design project', p.date?.slice(0, 4)].filter(Boolean).join(' · ')}</Text></Box>
            </IntentLink>
          </Card>
        ))}
      </Stack>
    </Box>
  );
}
