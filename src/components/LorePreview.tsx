import { ColorText } from '../lib/colors'
import { ItemIcon } from './ItemIcon'
import type { Quest } from '../types'

/** Renders a quest icon the way it shows up in the BattlePass menu. */
export function LorePreview({ quest }: { quest: Quest }) {
  return (
    <div className="mc-tooltip mc-font inline-block max-w-full min-w-72 rounded-sm p-2">
      <div className="mb-1 flex items-center gap-2">
        <ItemIcon id={quest.item.material} size={20} />
        <span>
          <ColorText text={quest.item.name} />
        </span>
      </div>
      {quest.item.lore.map((line, i) => (
        <div key={i} className="whitespace-pre-wrap">
          <ColorText text={line} defaultColor="#AAAAAA" />
        </div>
      ))}
    </div>
  )
}
