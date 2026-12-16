import { iconUrl, imageWebUrl } from '../lib/manifest.ts';

export interface CampusSceneProps {
  hasResume: boolean;
  resumeTitle?: string;
  storageAvailable: boolean;
  onStartOrResume: () => void;
}

export function CampusScene({
  hasResume,
  resumeTitle,
  storageAvailable,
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
        <button
          type="button"
          className="chunk"
          data-action="resume"
          onClick={onStartOrResume}
        >
          <img className="icon" src={iconUrl('play')} alt="" />
          {hasResume ? 'Continue' : 'Start'}
        </button>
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
