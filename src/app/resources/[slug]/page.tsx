import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { CebuPitch } from '@/components/artifacts/cebu-pitch'
import { EmpathyJourneyMap } from '@/components/artifacts/empathy-journey-map'
import { ProblemTree } from '@/components/artifacts/problem-tree'
import { Bmc } from '@/components/artifacts/bmc'
import { Vpc } from '@/components/artifacts/vpc'
import { ComparativeMatrix } from '@/components/artifacts/comparative-matrix'
import { PitchPresenter } from '@/components/artifacts/PitchPresenter'

const resources = {
  'cebu-pitch': { title: 'Cebu Pitch', Component: CebuPitch },
  'empathy-journey-map': { title: 'Empathy Journey Map', Component: EmpathyJourneyMap },
  'problem-tree': { title: 'Problem Tree', Component: ProblemTree },
  bmc: { title: 'Business Model Canvas', Component: Bmc },
  vpc: { title: 'Value Proposition Canvas', Component: Vpc },
  'comparative-matrix': { title: 'Comparative Matrix', Component: ComparativeMatrix },
} as const

type ResourceSlug = keyof typeof resources

export function generateStaticParams() {
  return Object.keys(resources).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return { title: resources[slug as ResourceSlug]?.title ?? 'Resource' }
}

export default async function ResourcePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const resource = resources[slug as ResourceSlug]
  if (!resource) notFound()
  if (slug === 'cebu-pitch') return <PitchPresenter><CebuPitch /></PitchPresenter>
  return <resource.Component />
}
