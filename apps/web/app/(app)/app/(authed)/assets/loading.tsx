import { ASSET_WORDS } from '@/lib/assets'

/** ASSETS' OWN SKELETON (R-98): the library's pills and sort, its line and its tiles, in the grid `uploader.tsx` draws. Two rows at 1440. */
export default function Loading() {
  return (
    <div className="flex flex-col gap-[18px] p-[16px_20px] tablet:p-[20px_24px]" aria-busy>
      {/* The skeleton is decoration; this line is what a screen reader gets meanwhile. */}
      <p className="sr-only">{ASSET_WORDS.loading}</p>
      <div aria-hidden className="flex gap-2">
        {['w-[72px]', 'w-[74px]', 'w-[68px]'].map((w) => (
          <div key={w} className={`h-[29px] rounded-pill bg-paper-sunk coarse:h-11 ${w}`} />
        ))}
        <div className="ml-auto h-8 w-[89px] rounded-sm bg-paper-sunk coarse:h-11" />
      </div>
      <p className="text-[12.5px] text-ink-soft">{ASSET_WORDS.tradeOff}</p>
      <div aria-hidden className="grid grid-cols-2 gap-[14px] tablet:grid-cols-3 min-[1200px]:grid-cols-5">
        {Array.from({ length: 10 }, (_, n) => (
          <div key={n} className="aspect-[4/3] rounded-thumb bg-paper-sunk" />
        ))}
      </div>
    </div>
  )
}
