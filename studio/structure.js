import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import { ImagesIcon } from '@sanity/icons/Images';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { ArchiveIcon } from '@sanity/icons/Archive';
import { FilterIcon } from '@sanity/icons/Filter';
import { TagsIcon } from '@sanity/icons/Tags';
import { TagIcon } from '@sanity/icons/Tag';
import { PreviewView } from './components/PreviewView.jsx';
import { TagUsage } from './components/TagUsage.jsx';

// The admin's left-hand menu.
export const structure = (S, context) =>
  S.list().title('Portfolio').items([
    orderableDocumentListDeskItem({ type: 'project', id: 'design-projects', title: 'Design projects', icon: ImagesIcon, filter: 'kind != "caseStudy"', S, context }),
    S.listItem().id('case-studies').title('Case studies').icon(DocumentTextIcon).child(
      S.documentTypeList('project').title('Case studies')
        .filter('_type == "project" && kind == "caseStudy"')
        .defaultOrdering([{ field: 'date', direction: 'desc' }])
        .initialValueTemplates([S.initialValueTemplateItem('project-caseStudy')]),
    ),
    S.listItem().id('archive').title('Archive').icon(ArchiveIcon).child(S.document().schemaType('archive').documentId('archive').title('Archive')),
    S.divider(),
    orderableDocumentListDeskItem({ type: 'category', title: 'Categories', icon: FilterIcon, S, context }),
    orderableDocumentListDeskItem({ type: 'subcategory', title: 'Subcategories', icon: TagsIcon, S, context }),
    S.documentTypeListItem('tag').title('Tags').icon(TagIcon),
  ]);

// Projects and case studies get a Preview tab next to the form; tags get a "Used in" tab.
export const defaultDocumentNode = (S, { schemaType }) => {
  if (schemaType === 'project') return S.document().views([S.view.form(), S.view.component(PreviewView).title('Preview')]);
  if (schemaType === 'tag') return S.document().views([S.view.form(), S.view.component(TagUsage).title('Used in')]);
  return S.document();
};
