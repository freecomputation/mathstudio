import type { LearnerProgress, PrizeDefinition } from '../../shared/types.ts';
import { iconUrl, manifest } from '../lib/manifest.ts';

export interface CabinetSceneProps {
  prizes: PrizeDefinition[];
  progress: LearnerProgress;
  onInspectPrize: (prize: PrizeDefinition) => void;
}

export function CabinetScene({ prizes, progress, onInspectPrize }: CabinetSceneProps) {
  const earnedSet = new Set(progress.earnedPrizeIds);
  const pedestals = manifest.images.cabinet.pedestals;
  const width = manifest.images.cabinet.width;
  const height = manifest.images.cabinet.height;

  return (
    <>
      {prizes.map((prize) => {
        const isEarned = earnedSet.has(prize.prizeId);
        const completed = prize.requiredActivityIds.filter(id=>progress.completedActivityIds.includes(id)).length;
        const goal = completed + '/' + prize.requiredActivityIds.length;
        const pedestal = pedestals[prize.index] ?? { x: 408, y: 437 };
        const leftPct = `${((pedestal.x / width) * 100).toFixed(2)}%`;
        const bottomPct = `${(((height - pedestal.y) / height) * 100).toFixed(2)}%`;

        return (
          <button
            key={prize.prizeId}
            type="button"
            className={`award ${isEarned ? 'earned' : ''}`}
            data-action={`award-${prize.prizeId}`}
            data-prize-id={prize.prizeId}
            style={{ left: leftPct, bottom: bottomPct }}
            aria-label={`${prize.name}${isEarned ? ', earned' : ', '+goal+' complete, view requirements'}`}
            onClick={() => onInspectPrize(prize)}
          >
            <span
              className="prize"
              style={{
                ['--px' as string]: `${(prize.index % 3) * 50}%`,
                ['--py' as string]: prize.index >= 3 ? '100%' : '0%',
              }}
              aria-hidden="true"
            />
            <span className="status">
              {isEarned ? <img className="icon" src={iconUrl('star')} alt="" /> : null}
              {prize.name}{!isEarned && <small>{goal}</small>}
            </span>
          </button>
        );
      })}
    </>
  );
}
