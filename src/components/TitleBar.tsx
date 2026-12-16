import { iconUrl } from '../lib/manifest.ts';

export interface TitleBarProps {
  canFullscreen: boolean;
  onHome: () => void;
  onHelp: () => void;
  onFullscreen: () => void;
  onClose: () => void;
}

export function TitleBar({
  canFullscreen,
  onHome,
  onHelp,
  onFullscreen,
  onClose,
}: TitleBarProps) {
  return (
    <header className="titlebar">
      <button
        type="button"
        data-action="home"
        aria-label="Math Studio home"
        className="brand"
        onClick={onHome}
      >
        <img className="icon" src={iconUrl('abacus')} alt="" />
        Math Studio
      </button>
      <div className="window-buttons">
        <button
          type="button"
          aria-label="How to play"
          title="How to play"
          data-action="help"
          className="raised"
          onClick={onHelp}
        >
          ?
        </button>
        {canFullscreen ? (
          <button
            type="button"
            aria-label="Toggle full screen"
            title="Full screen"
            id="maximize"
            data-action="maximize"
            className="raised"
            onClick={onFullscreen}
          >
            <i />
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Return to title"
          title="Return to title"
          data-action="close"
          className="raised"
          onClick={onClose}
        >
          ×
        </button>
      </div>
    </header>
  );
}
