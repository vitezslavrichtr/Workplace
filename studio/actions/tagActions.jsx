import { useState, useEffect } from 'react';
import { useClient } from 'sanity';
import { Stack, Button, Text, Card, TextInput, Flex } from '@sanity/ui';
import { TrashIcon } from '@sanity/icons/Trash';
import { SplitHorizontalIcon } from '@sanity/icons/SplitHorizontal';

// Tags: "Merge into…" and "Delete tag" update every project that uses the tag, so no
// project is ever left pointing at a tag that no longer exists. Renaming is just editing the
// name (every project follows automatically, as they point at the tag, not its text).
const API = { apiVersion: '2025-02-19' };
const base = (id) => id.replace(/^drafts\./, '');

async function replaceTag(client, fromId, toId) {
  const docs = await client.fetch('*[_type == "project" && references($id)]{_id, tags}', { id: fromId }, { perspective: 'raw' });
  const tx = client.transaction();
  for (const d of docs) {
    const seen = new Set();
    const tags = (d.tags || []).map((t) => (t._ref === fromId ? (toId ? { ...t, _ref: toId } : null) : t))
      .filter((t) => t && !seen.has(t._ref) && seen.add(t._ref));
    tx.patch(d._id, (p) => p.set({ tags }));
  }
  tx.delete(fromId).delete(`drafts.${fromId}`);
  await tx.commit();
  return docs.length;
}

function MergeDialog({ id, title, onDone }) {
  const client = useClient(API);
  const [tags, setTags] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { client.fetch('*[_type == "tag" && _id != $id && !(_id in path("drafts.**"))] | order(lower(title)) {_id, title}', { id }).then(setTags); }, [client, id]);
  const shown = tags.filter((t) => t.title?.toLowerCase().includes(q.toLowerCase()));
  return (
    <Stack space={3} padding={4}>
      <Text size={1}>Every project tagged “{title}” gets the tag you pick instead, then “{title}” is removed.</Text>
      <TextInput placeholder="Find a tag…" value={q} onChange={(e) => setQ(e.currentTarget.value)} />
      <Stack space={2}>
        {shown.map((t) => (
          <Button key={t._id} mode="ghost" text={t.title} disabled={busy} onClick={async () => { setBusy(true); const n = await replaceTag(client, id, t._id); onDone(`Merged into “${t.title}” (${n} project${n === 1 ? '' : 's'} updated).`); }} />
        ))}
        {!shown.length && <Text size={1} muted>No other tags yet.</Text>}
      </Stack>
    </Stack>
  );
}

function MergeTagAction({ id, published, draft, onComplete }) {
  const [open, setOpen] = useState(false);
  const title = (draft || published)?.title || 'this tag';
  if (!published) return null;
  return {
    label: 'Merge into…', icon: SplitHorizontalIcon,
    onHandle: () => setOpen(true),
    dialog: open && { type: 'dialog', header: `Merge “${title}” into…`, onClose: () => { setOpen(false); onComplete(); }, content: <MergeDialog id={base(id)} title={title} onDone={() => { setOpen(false); onComplete(); }} /> },
  };
}

function DeleteTagAction({ id, published, draft, onComplete }) {
  const client = useClient(API);
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(null);
  const title = (draft || published)?.title || 'this tag';
  return {
    label: 'Delete tag', icon: TrashIcon, tone: 'critical',
    onHandle: async () => { setCount(await client.fetch('count(*[_type == "project" && references($id)])', { id: base(id) }, { perspective: 'raw' })); setOpen(true); },
    dialog: open && {
      type: 'dialog', header: `Delete “${title}”?`, onClose: () => { setOpen(false); onComplete(); },
      content: (
        <Card padding={4}>
          <Stack space={4}>
            <Text size={1}>{count ? `It will be removed from ${count} project${count === 1 ? '' : 's'}.` : 'No project uses it.'} Projects themselves are not changed otherwise.</Text>
            <Flex gap={2} justify="flex-end">
              <Button mode="ghost" text="Cancel" onClick={() => { setOpen(false); onComplete(); }} />
              <Button tone="critical" text="Delete tag" onClick={async () => { await replaceTag(client, base(id), null); setOpen(false); onComplete(); }} />
            </Flex>
          </Stack>
        </Card>
      ),
    },
  };
}

export const tagActions = (prev) => [...prev.filter((a) => a.action !== 'delete'), MergeTagAction, DeleteTagAction];
