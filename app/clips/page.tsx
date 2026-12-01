import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import ClipStudio from '@/components/clips/ClipStudio'

export const metadata: Metadata = {
  title: 'Clip Studio — Cut Long Videos into Short Clips',
  description:
    'Cut long videos into short vertical clips for YouTube Shorts, Instagram Reels and TikTok. Upload a video or paste a YouTube link.',
}

export default function ClipsPage() {
  return (
    <>
      <Navbar />
      <ClipStudio />
      <Footer />
    </>
  )
}