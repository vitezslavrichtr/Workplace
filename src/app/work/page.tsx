import { IndexState } from '@/components/IndexState'
import { WorkIndex } from '@/components/WorkIndex'
import { site } from '@/content/site'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'Index',
  description: `Selected work by ${site.name} — esports and sports graphic design, brand systems, tournament graphics, apparel and thumbnails.`,
  path: '/work',
})

/**
 * The catalogue is rendered on the server, complete, in both views.
 * <IndexState> reads the address and decides what is shown.
 */
export default function WorkPage() {
  return (
    <>
      <WorkIndex />
      <IndexState />
    </>
  )
}
