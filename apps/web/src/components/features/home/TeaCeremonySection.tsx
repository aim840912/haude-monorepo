'use client'

/**
 * 滾動驅動泡茶動畫區段
 *
 * 本檔負責捲動進度、文字、茶葉與按鈕；茶壺、水流、茶杯、蒸氣畫在 TeaCeremonyScene。
 */

import { useRef, useState, useEffect } from 'react'
import Link from 'next/link'
import { Leaf, ArrowRight, Play } from 'lucide-react'
import { motion, useTransform, useReducedMotion } from 'framer-motion'
import { useElementScroll } from '@/hooks/useElementScroll'
import { TeaCeremonyScene } from './TeaCeremonyScene'

export function TeaCeremonySection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const [mounted, setMounted] = useState(false)
  const [forceAnimation, setForceAnimation] = useState(false)
  useEffect(() => setMounted(true), [])
  const isReduced = mounted && prefersReducedMotion && !forceAnimation

  const { scrollYProgress } = useElementScroll(containerRef, ['start 80%', 'end end'])

  // 茶葉飄落
  const leaf1Y = useTransform(scrollYProgress, [0, 0.3], ['-3%', '8%'])
  const leaf2Y = useTransform(scrollYProgress, [0.02, 0.35], ['-5%', '6%'])
  const leaf3Y = useTransform(scrollYProgress, [0.05, 0.4], ['-2%', '10%'])
  const leafOpacity = useTransform(scrollYProgress, [0, 0.05, 0.15], [0, 1, 1])

  // 文字淡入
  const text1Opacity = useTransform(scrollYProgress, [0, 0.1], [0, 1])
  const text2Opacity = useTransform(scrollYProgress, [0.3, 0.42], [0, 1])
  const text3Opacity = useTransform(scrollYProgress, [0.65, 0.78], [0, 1])

  // CTA 淡入
  const ctaOpacity = useTransform(scrollYProgress, [0.85, 0.95], [0, 1])
  const ctaY = useTransform(scrollYProgress, [0.85, 0.95], ['20px', '0px'])

  // prefers-reduced-motion：靜態版本
  if (isReduced) {
    return (
      <section ref={containerRef} className="py-24 px-6 bg-[#f8f5f0] dark:bg-[#1a120d]">
        <div className="max-w-4xl mx-auto text-center">
          <Leaf className="w-12 h-12 text-[#5d4037] mx-auto mb-6" />
          <h2 className="text-4xl md:text-5xl font-serif text-[#3e2723] dark:text-[#d7ccc8] mb-4">
            從茶園到茶杯
          </h2>
          <p className="text-[#5d4037] dark:text-[#bcaaa4] text-lg mb-2">
            精選梅山高山茶葉，三代傳承的古法製茶
          </p>
          <p className="text-[#5d4037] dark:text-[#bcaaa4] text-lg mb-8">每一口都是山林的滋味</p>
          <button
            onClick={() => {
              setForceAnimation(true)
              requestAnimationFrame(() => {
                containerRef.current?.scrollIntoView({ behavior: 'instant', block: 'start' })
              })
            }}
            className="inline-flex items-center gap-2 text-[#5d4037] hover:text-[#3e2723] border border-[#d4af37]/50 hover:border-[#d4af37] px-6 py-2.5 rounded-full text-base transition-colors mb-4"
          >
            <Play className="w-4 h-4" />
            顯示泡茶動畫
          </button>
          <br />
          <Link
            href="/products"
            className="inline-flex items-center text-[#d4af37] hover:text-[#c68a00] text-lg transition-colors"
          >
            探索產品
            <ArrowRight className="w-5 h-5 ml-2" />
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section ref={containerRef} className="relative h-[200vh] md:h-[300vh]">
      <div className="sticky top-0 h-screen overflow-hidden flex items-center justify-center">
        {/* 背景層 */}
        <div className="absolute inset-0 bg-[#f8f5f0] dark:bg-[#1a120d] z-0">
          <div className="absolute inset-0 opacity-[0.03]">
            <div className="absolute top-[10%] left-[5%] w-40 h-40 border border-[#5d4037] rounded-full" />
            <div className="absolute top-[30%] right-[10%] w-60 h-60 border border-[#5d4037] rounded-full" />
            <div className="absolute bottom-[15%] left-[15%] w-32 h-32 border border-[#5d4037] rounded-full" />
          </div>
        </div>

        {/* Text 1 */}
        <motion.div
          className="absolute left-6 md:left-[10%] top-[10%] xl:top-[15%] z-30 text-left max-w-[280px] md:max-w-md"
          style={{ opacity: text1Opacity }}
        >
          <h2 className="text-2xl md:text-4xl font-serif text-[#3e2723] dark:text-[#d7ccc8] mb-2">
            精選梅山高山茶葉
          </h2>
          <p className="text-sm md:text-base text-[#5d4037] dark:text-[#bcaaa4]">
            海拔一千公尺的純淨風土
          </p>
        </motion.div>

        {/* Text 2 */}
        <motion.div
          className="absolute right-6 md:right-[10%] top-[max(18%,136px)] xl:top-[42%] z-30 text-right max-w-[280px] md:max-w-md"
          style={{ opacity: text2Opacity }}
        >
          <h2 className="text-2xl md:text-4xl font-serif text-[#3e2723] dark:text-[#d7ccc8] mb-2">
            三代傳承的古法製茶
          </h2>
          <p className="text-sm md:text-base text-[#5d4037] dark:text-[#bcaaa4]">
            以時間與溫度淬煉風味
          </p>
        </motion.div>

        {/* Text 3 */}
        <motion.div
          className="absolute left-6 md:left-[10%] top-[78%] xl:top-[68%] z-30 text-left max-w-[280px] md:max-w-md"
          style={{ opacity: text3Opacity }}
        >
          <h2 className="text-2xl md:text-4xl font-serif text-[#3e2723] dark:text-[#d7ccc8] mb-2">
            每一口都是山林的滋味
          </h2>
          <p className="text-sm md:text-base text-[#5d4037] dark:text-[#bcaaa4]">
            從茶園到您的茶杯
          </p>
        </motion.div>

        {/* 茶葉飄落層 */}
        <motion.div
          className="absolute inset-0 z-20 pointer-events-none overflow-hidden"
          style={{ opacity: leafOpacity }}
        >
          <motion.div className="absolute left-[82%] md:left-[88%] top-[8%]" style={{ y: leaf1Y }}>
            <Leaf className="w-12 h-12 md:w-16 md:h-16 text-[#3e2723] rotate-45" />
          </motion.div>
          <motion.div className="absolute left-[78%] md:left-[85%] top-[32%]" style={{ y: leaf2Y }}>
            <Leaf className="w-10 h-10 md:w-14 md:h-14 text-[#4e342e] -rotate-30" />
          </motion.div>
          <motion.div className="absolute left-[5%] top-[64%] xl:top-[48%]" style={{ y: leaf3Y }}>
            <Leaf className="w-11 h-11 md:w-14 md:h-14 text-[#5d4037] rotate-12" />
          </motion.div>
        </motion.div>

        {/* 茶壺、水流、茶杯、蒸氣 */}
        <TeaCeremonyScene
          progress={scrollYProgress}
          className="absolute inset-x-0 top-[32%] h-[44vh] xl:top-[6%] xl:bottom-0 xl:my-auto xl:h-[62vh] xl:max-h-[640px] w-full z-20 pointer-events-none"
        />

        {/* CTA 按鈕 */}
        <motion.div
          className="absolute bottom-[1%] md:bottom-[2%] inset-x-0 z-50 text-center"
          style={{ opacity: ctaOpacity, y: ctaY }}
        >
          <Link
            href="/products"
            className="inline-flex items-center gap-2 bg-[#d4af37] hover:bg-[#c5a028] text-[#3a2a08] px-8 py-3 rounded-sm text-lg font-semibold transition-colors shadow-lg"
          >
            探索產品
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
