import { iconUrl } from '../lib/manifest.ts';

export interface ToolbarProps {
  scene: 'campus' | 'book' | 'cabinet' | 'lesson';
  completedCount: number;
  totalLessons: number;
  earnedPrizeCount: number;
  totalPrizes: number;
  muted: boolean;
  hasActiveLesson: boolean;
  lessonIndex: number;
  onNavigateScene: (scene: 'campus' | 'book' | 'cabinet') => void;
  onResume: () => void;
  onToggleSound: () => void;
  onHelp: () => void;
  onPreviousLesson: () => void;
  onNextLesson: () => void;
  onHint: () => void;
  onOpenCalculator: () => void;
  onListen: () => void;
}

export function Toolbar({
  scene,
  completedCount,
  totalLessons,
  earnedPrizeCount,
  totalPrizes,
  muted,
  hasActiveLesson,
  lessonIndex,
  onNavigateScene,
  onResume,
  onToggleSound,
  onHelp,
  onPreviousLesson,
  onNextLesson,
  onHint,
  onOpenCalculator,
  onListen,
}: ToolbarProps) {
  if (scene === 'campus') {
    return (
      <footer id="tools" aria-label="Studio controls">
        <button type="button" className="wide" data-action="book" onClick={() => onNavigateScene('book')}>
          <img className="icon" src={iconUrl('book')} alt="" />
          Lessons
        </button>
        <button type="button" className="wide" data-action="cabinet" onClick={() => onNavigateScene('cabinet')}>
          <img className="icon" src={iconUrl('trophy')} alt="" />
          Trophies
        </button>
        <div className="readout">
          {completedCount > 0 ? `${completedCount} of ${totalLessons} solved` : 'Welcome!'}
        </div>
        <button type="button" className="wide" data-action="toggle" onClick={onToggleSound}>
          <img className="icon" src={iconUrl(muted ? 'muted' : 'sound')} alt="" />
          {muted ? 'Sound off' : 'Sound on'}
        </button>
        <button type="button" className="wide" data-action="help" onClick={onHelp}>
          <img className="icon" src={iconUrl('help')} alt="" />
          Help
        </button>
      </footer>
    );
  }

  if (scene === 'book') {
    return (
      <footer id="tools" aria-label="Studio controls">
        <button type="button" className="wide" data-action="home" onClick={() => onNavigateScene('campus')}>
          <img className="icon" src={iconUrl('home')} alt="" />
          Home
        </button>
        <button type="button" className="wide" data-action="cabinet" onClick={() => onNavigateScene('cabinet')}>
          <img className="icon" src={iconUrl('trophy')} alt="" />
          Trophies
        </button>
        <div className="readout">{completedCount} of {totalLessons} solved</div>
        <button type="button" data-action="help" onClick={onHelp}>
          <img className="icon" src={iconUrl('help')} alt="" />
          Help
        </button>
        <button type="button" className="wide" data-action="resume" onClick={onResume}>
          <img className="icon" src={iconUrl('play')} alt="" />
          {hasActiveLesson ? 'Resume' : 'Start'}
        </button>
      </footer>
    );
  }

  if (scene === 'cabinet') {
    return (
      <footer id="tools" aria-label="Studio controls">
        <button type="button" className="wide" data-action="home" onClick={() => onNavigateScene('campus')}>
          <img className="icon" src={iconUrl('home')} alt="" />
          Home
        </button>
        <button type="button" className="wide" data-action="book" onClick={() => onNavigateScene('book')}>
          <img className="icon" src={iconUrl('book')} alt="" />
          Lessons
        </button>
        <div className="readout">{earnedPrizeCount} of {totalPrizes} earned</div>
        <button type="button" data-action="help" onClick={onHelp}>
          <img className="icon" src={iconUrl('help')} alt="" />
          Help
        </button>
        <button type="button" className="wide" data-action="resume" onClick={onResume}>
          <img className="icon" src={iconUrl('play')} alt="" />
          {hasActiveLesson ? 'Resume' : 'Start'}
        </button>
      </footer>
    );
  }

  const isLast = lessonIndex >= totalLessons - 1;
  return (
    <footer id="tools" aria-label="Studio controls">
      <button type="button" className="wide" data-action="previous" onClick={onPreviousLesson}>
        <img className="icon" src={iconUrl('back')} alt="" />
        Back
      </button>
      <button type="button" data-action="book" onClick={() => onNavigateScene('book')}>
        <img className="icon" src={iconUrl('book')} alt="" />
        Lessons
      </button>
      <button type="button" data-action="hint" onClick={onHint}>
        <img className="icon" src={iconUrl('hint')} alt="" />
        Hint
      </button>
      <button type="button" className="calc-tool" data-action="calc" onClick={onOpenCalculator}>
        <img className="icon" src={iconUrl('calculator')} alt="" />
        Calculator
      </button>
      <button type="button" data-action="listen" onClick={onListen}>
        <img className="icon" src={iconUrl('sound')} alt="" />
        Listen
      </button>
      <div className="readout">
        Lesson {lessonIndex + 1} of {totalLessons}
      </div>
      <button type="button" className="wide go" data-action="next" onClick={onNextLesson}>
        {isLast ? 'Finish' : 'Next'}
        <img className="icon" src={iconUrl('next')} alt="" />
      </button>
    </footer>
  );
}
