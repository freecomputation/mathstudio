import { iconUrl, imageWebUrl } from '../lib/manifest.ts';

export interface CampusSceneProps {
  hasResume: boolean;
  resumeTitle?: string;
  storageAvailable: boolean;
  onFair: () => void;
  onStartOrResume: () => void;
}

export function CampusScene({
  hasResume,
  resumeTitle,
  storageAvailable,
  onFair,
  onStartOrResume,
}: CampusSceneProps) {
  return (
    <>
      <img
        className="wordmark"
        src={imageWebUrl('wordmark')}
        alt="Math Studio"
      />
      <div id="entry">
        <div className="campus-actions">
          <button
            type="button"
            className="chunk"
            data-action="resume"
            onClick={onStartOrResume}
          >
            <img className="icon" src={iconUrl('play')} alt="" />
            {hasResume ? 'Continue' : 'Start'}
          </button>
          <button type="button" className="chunk fair-open" data-action="fair" onClick={onFair}>
            <img className="icon" src={iconUrl('star')} alt="" />
            Puzzle Fair
          </button>
        </div>
        {resumeTitle && storageAvailable && <span className="bookmark">{resumeTitle}</span>}
        {!storageAvailable ? (
          <p className="storageNotice" role="status">
            Browser storage is unavailable — progress saves to your active session only.
          </p>
        ) : null}
      </div>
    </>
  );
}
