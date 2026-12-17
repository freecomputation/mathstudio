import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type {
  AttemptSubmission,
  CatalogResponse,
  DiagramSpec,
  GuidedBarState,
  LearnerProgress,
  LessonPayload,
  LessonStage,
  PracticeActivity,
  ProgressStatePatch,
} from '../shared/types.ts';
import {
  fetchCatalog,
  fetchLesson,
  fetchProgress,
  requestPracticeVariant,
  resetProgress,
  saveProgressState,
  submitAttempt,
} from './lib/api.ts';
import { cancelSpeech, playCue, speakNarration, sound, setRoom } from './lib/audio.ts';
import { renderDiagramFromSpec } from './lib/diagrams.ts';
import { imageWebUrl, preloadForState } from './lib/manifest.ts';
import {
  clearLocalSnapshot,
  getOrCreateProfileId,
  getStoredMuted,
  isStorageAvailable,
  readLocalSnapshot,
  setStoredMuted,
  writeLocalSnapshot,
} from './lib/storage.ts';
import { BookScene } from './components/BookScene.tsx';
import { CabinetScene } from './components/CabinetScene.tsx';
import { CampusScene } from './components/CampusScene.tsx';
import { LessonScene, type AttemptUiState } from './components/LessonScene.tsx';
import { MenuBar } from './components/MenuBar.tsx';
import { StudioDialog, type ActiveDialogState } from './components/StudioDialog.tsx';
import { TitleBar } from './components/TitleBar.tsx';
import { useFair } from './fair/useFair.ts';
import { FairScene, FairTools } from './fair/FairScene.tsx';
import { Toolbar } from './components/Toolbar.tsx';

type Scene = 'campus' | 'book' | 'cabinet' | 'lesson' | 'fair';

function createAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `att-${crypto.randomUUID()}`;
  }
  return `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function emptyClientProgress(profileId: string): LearnerProgress {
  return {
    profileId,
    revision: 0,
    activeLessonId: null,
    lessons: {},
    completedActivityIds: [],
    earnedPrizeIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function App() {
  const [profileId] = useState<string>(() => getOrCreateProfileId());
  const fair = useFair(profileId);
  const [storageAvailable] = useState<boolean>(() => isStorageAvailable());
  const [muted, setMuted] = useState(() => {
    const state = sound()?.status();
    return state ? state.muted || !(state.music || state.effects) : getStoredMuted();
  });
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [progress, setProgress] = useState<LearnerProgress>(
    () => readLocalSnapshot() ?? emptyClientProgress(profileId),
  );
  const [scene, setScene] = useState<Scene>('campus');
  const [activeLesson, setActiveLesson] = useState<LessonPayload | null>(null);
  const [activePractice, setActivePractice] = useState<PracticeActivity | null>(null);
  const [variantStep, setVariantStep] = useState(0);
  const [attemptState, setAttemptState] = useState<AttemptUiState>({
    status: 'idle',
    selectedChoiceId: null,
  });
  const [hintOpen, setHintOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ActiveDialogState>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [loadingLessonId, setLoadingLessonId] = useState<string | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const lessonCacheRef = useRef<Map<string, LessonPayload>>(new Map());
  const pendingPatchRef = useRef<ProgressStatePatch | null>(null);
  const pendingAttemptRef = useRef<AttemptSubmission | null>(null);
  const saveSeqRef = useRef(0);
  const navigation = useRef(0);
  const attemptBusy = useRef(false);
  const variantBusy = useRef(false);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const initPromiseRef = useRef<Promise<CatalogResponse | null> | null>(null);
  const userNavigatedRef = useRef(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const canFullscreen =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  const openLesson = useCallback(
    async (lessonId: string, overrideStage?: LessonStage, cue: 'lesson'|'next'|'previous'|'start' = 'lesson') => {
      const token = ++navigation.current;
      variantBusy.current = false;
      ++saveSeqRef.current;
      playCue(cue);
      userNavigatedRef.current = true;
      cancelSpeech();
      setHintOpen(false);
      setLoadError(null);
      setSaveStatus('idle');
      setSaveError(null);
      pendingAttemptRef.current = null;

      let lesson = lessonCacheRef.current.get(lessonId);
      let practice: PracticeActivity;
      const savedStep = progressRef.current.lessons[lessonId]?.variantStep ?? 0;
      if (!lesson || savedStep) {
        setLoadingLessonId(lessonId);
        setScene('lesson');
      }
      try {
        if (!lesson) {
          lesson = await fetchLesson(lessonId);
          lessonCacheRef.current.set(lessonId, lesson);
        }
        if (token !== navigation.current) return;
        practice = savedStep ? await requestPracticeVariant(lessonId, savedStep) : lesson.practice;
      } catch (err) {
        if (token !== navigation.current) return;
        setLoadingLessonId(null);
        setScene('book');
        setLoadError(err instanceof Error ? err.message : 'Unable to load lesson');
        return;
      }
      if (token !== navigation.current) return;
      setLoadingLessonId(null);

      const currentProgress = progressRef.current;
      const savedLesson = currentProgress.lessons[lesson.lessonId];
      const targetStage: LessonStage = overrideStage ?? savedLesson?.stage ?? 'introduce';

      setActiveLesson(lesson);
      setActivePractice(practice);
      setVariantStep(savedStep);

      if (
        savedLesson?.lastConfirmedAttempt &&
        savedLesson.lastConfirmedAttempt.activityId === practice.activityId
      ) {
        setAttemptState({
          status: 'confirmed',
          selectedChoiceId: savedLesson.lastConfirmedAttempt.choiceId,
          outcome: savedLesson.lastConfirmedAttempt.outcome,
          feedback: savedLesson.lastConfirmedAttempt.feedback,
          explanation: savedLesson.lastConfirmedAttempt.explanation,
        });
      } else {
        setAttemptState({ status: 'idle', selectedChoiceId: null });
      }

      setScene('lesson');
      setLiveText(`${lesson.lessonTitle}. ${practice.question}`);

      const patch: ProgressStatePatch = {
        lessonId: lesson.lessonId,
        revision: lesson.revision,
        stage: targetStage,
        variantStep: savedStep,
        guidedBar: savedLesson?.guidedBar,
        active: true,
      };
      pendingPatchRef.current = patch;

      // Optimistically reflect active lesson locally
      setProgress((prev) => {
        const next: LearnerProgress = {
          ...prev,
          activeLessonId: lesson!.lessonId,
          lessons: {
            ...prev.lessons,
            [lesson!.lessonId]: {
              lessonId: lesson!.lessonId,
              revision: lesson!.revision,
              stage: targetStage,
              variantStep: savedStep,
              guidedBar: prev.lessons[lesson!.lessonId]?.guidedBar,
              lastConfirmedAttempt: prev.lessons[lesson!.lessonId]?.lastConfirmedAttempt,
              updatedAt: new Date().toISOString(),
            },
          },
        };
        writeLocalSnapshot(next);
        return next;
      });

      const seq = ++saveSeqRef.current;
      setSaveStatus('saving');
      saveQueueRef.current = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          try {
            const confirmed = await saveProgressState(profileId, patch);
            if (seq === saveSeqRef.current) {
              setProgress(confirmed);
              writeLocalSnapshot(confirmed);
              setSaveStatus('saved');
            }
          } catch (err) {
            if (seq === saveSeqRef.current) {
              setSaveStatus('error');
              setSaveError(err instanceof Error ? err.message : 'Save failed');
            }
          }
        });
      await saveQueueRef.current;
    },
    [profileId],
  );

  // Make the pending course load available before the very first Start click.
  useLayoutEffect(() => {
    let active = true;
    const boot = Promise.all([fetchCatalog(), fetchProgress(profileId)])
      .then(([cat, prog]) => {
        if (!active) return null;
        setCatalog(cat);
        // Opening the fair or book during startup must still load the bookmark.
        if (saveSeqRef.current === 0) {
          progressRef.current = prog;
          setProgress(prog);
          writeLocalSnapshot(prog);
        }
        if (!userNavigatedRef.current) {
          const hash = window.location.hash.slice(1);
          if (hash === 'book' || hash === 'cabinet' || hash === 'fair') {
            setScene(hash);
          } else if (hash) {
            const match = cat.lessons.find(
              (l) => l.lessonId === hash || l.slug === hash,
            );
            if (match) {
              void openLesson(match.lessonId);
            }
          }
        }
        return cat;
      })
      .catch((err) => {
        if (!active) return null;
        setLoadError(err instanceof Error ? err.message : 'Unable to reach lesson service');
        return null;
      });
    initPromiseRef.current = boot;
    return () => {
      active = false;
    };
  }, [openLesson, profileId]);

  const lessons = catalog?.lessons ?? [];
  const prizes = catalog?.prizes ?? [];

  const activeLessonIndex = useMemo(() => {
    const id = loadingLessonId ?? activeLesson?.lessonId;
    if (!id) return 0;
    const idx = lessons.findIndex((l) => l.lessonId === id);
    return idx >= 0 ? idx : 0;
  }, [activeLesson, lessons, loadingLessonId]);

  useEffect(() => {
    const nextLesson = lessons[activeLessonIndex + 1];
    preloadForState({
      scene,
      room: activeLesson?.room,
      nextRoom: nextLesson?.room,
    });
  }, [scene, activeLesson?.room, activeLessonIndex, lessons]);

  const room = scene === 'fair' ? 'arcade' : scene !== 'lesson' ? scene : (loadingLessonId
    ? lessons.find(l => l.lessonId === loadingLessonId)?.room : activeLesson?.room);
  useEffect(() => { if (room) setRoom(room); }, [room]);
  useEffect(() => {
    if (loadingLessonId) return;
    stageRef.current?.focus({ preventScroll:true });
    if (stageRef.current) stageRef.current.scrollTop=0;
    if (window.scrollY>0) window.scrollTo(0,0);
  }, [scene, activeLesson?.lessonId, loadingLessonId]);
  useEffect(() => {
    if (!dialog) return;
    cancelSpeech();
    switch(dialog.kind) {
      case 'mixer': case 'about': playCue('flip'); break;
      case 'report': playCue('book'); break;
      case 'calculator': playCue('calculator'); break;
      case 'zoom': playCue('zoom'); break;
      case 'help': playCue('help'); break;
      case 'award': playCue(progressRef.current.earnedPrizeIds.includes(dialog.prize.prizeId) ? 'award' : 'locked'); break;
      case 'closeNotice': case 'reset': playCue('tap'); break;
    }
  }, [dialog]);

  const navigateScene = useCallback((nextScene: Exclude<Scene,'lesson'>) => {
    userNavigatedRef.current = true;
    navigation.current++;
    variantBusy.current = false;
    setLoadingLessonId(null);
    cancelSpeech();
    if (nextScene === 'fair') fair.show('hub');
    playCue(nextScene === 'campus' ? 'home' : nextScene === 'fair' ? 'start' : nextScene);
    setHintOpen(false);
    setScene(nextScene);
    stageRef.current?.focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }, []);

  const handleResume = useCallback(async () => {
    let currentLessons = lessons;
    if (currentLessons.length === 0 && initPromiseRef.current) {
      const token = navigation.current;
      const cat = await initPromiseRef.current;
      if (token !== navigation.current) return;
      if (cat) currentLessons = cat.lessons;
    }
    const activeId = progressRef.current.activeLessonId;
    if (activeId && currentLessons.some((l) => l.lessonId === activeId)) {
      void openLesson(activeId, undefined, 'start');
      return;
    }
    const completedSet = new Set(progressRef.current.completedActivityIds);
    const firstIncomplete = currentLessons.find(
      (l) => !l.activityIds.every((id) => completedSet.has(id)),
    );
    if (scene === 'campus' && !activeId && currentLessons.length > 0) {
      navigateScene('book');
      return;
    }
    if (firstIncomplete) {
      void openLesson(firstIncomplete.lessonId);
    } else if (currentLessons[0]) {
      void openLesson(currentLessons[0].lessonId);
    }
  }, [lessons, navigateScene, openLesson, scene]);

  const handleStageChange = useCallback(
    async (nextStage: LessonStage, guidedBar?: GuidedBarState, step=variantStep) => {
      if (!activeLesson) return;
      cancelSpeech();
      if (!guidedBar && step === variantStep) {
        if (nextStage === 'review') playCue('book');
        else if (nextStage === 'practice' && activeLesson.guidedKind !== 'fifths') playCue('start');
        else if (nextStage !== 'practice') playCue('previous');
      }
      setHintOpen(false);
      if (nextStage === 'introduce' || nextStage === 'explore') {
        setAttemptState((prev) =>
          prev.status === 'error' ? prev : { status: 'idle', selectedChoiceId: null },
        );
      }

      const existingLesson = progressRef.current.lessons[activeLesson.lessonId];
      const mergedGuidedBar = guidedBar ?? existingLesson?.guidedBar;

      const patch: ProgressStatePatch = {
        lessonId: activeLesson.lessonId,
        revision: activeLesson.revision,
        stage: nextStage,
        variantStep: step,
        guidedBar: mergedGuidedBar,
        active: true,
      };
      pendingPatchRef.current = patch;

      setProgress((prev) => {
        const cur = prev.lessons[activeLesson.lessonId];
        const next: LearnerProgress = {
          ...prev,
          activeLessonId: activeLesson.lessonId,
          lessons: {
            ...prev.lessons,
            [activeLesson.lessonId]: {
              lessonId: activeLesson.lessonId,
              revision: activeLesson.revision,
              stage: nextStage,
              variantStep: step,
              guidedBar: guidedBar ?? cur?.guidedBar,
              lastConfirmedAttempt: cur?.lastConfirmedAttempt,
              updatedAt: new Date().toISOString(),
            },
          },
        };
        writeLocalSnapshot(next);
        return next;
      });

      const seq = ++saveSeqRef.current;
      setSaveStatus('saving');
      setSaveError(null);
      saveQueueRef.current = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          try {
            const saved = await saveProgressState(profileId, patch);
            if (seq === saveSeqRef.current) {
              setProgress(saved);
              writeLocalSnapshot(saved);
              setSaveStatus('saved');
            }
          } catch (err) {
            if (seq === saveSeqRef.current) {
              setSaveStatus('error');
              setSaveError(err instanceof Error ? err.message : 'Save failed');
            }
          }
        });
      await saveQueueRef.current;
    },
    [activeLesson, profileId, variantStep],
  );

  const sendAttemptSubmission = useCallback(
    async (submission: AttemptSubmission) => {
      if (attemptBusy.current) return;
      attemptBusy.current = true;
      cancelSpeech();
      const token = navigation.current;
      const seq = ++saveSeqRef.current;
      pendingAttemptRef.current = submission;
      setAttemptState({
        status: 'submitting',
        selectedChoiceId: submission.choiceId,
      });
      setSaveStatus('saving');
      setSaveError(null);

      try {
        const pending = saveQueueRef.current.then(() => submitAttempt(profileId, submission));
        saveQueueRef.current = pending.then(() => {}, () => {});
        const result = await pending;
        if (token !== navigation.current || seq !== saveSeqRef.current) {
          if (seq === saveSeqRef.current) {
            setProgress(result.progress);
            writeLocalSnapshot(result.progress);
          }
          return;
        }
        pendingAttemptRef.current = null;
        setProgress(result.progress);
        writeLocalSnapshot(result.progress);
        setSaveStatus('saved');

        setAttemptState({
          status: 'confirmed',
          selectedChoiceId: result.choiceId,
          outcome: result.outcome,
          feedback: result.feedback,
          explanation: result.explanation,
        });
        setLiveText(result.feedback);

        if (result.outcome === 'correct') {
          playCue(result.newPrizeIds.length ? 'trophy' : 'correct');
          if (result.newPrizeIds.length > 0) {
            const firstPrize = prizes.find((p) => p.prizeId === result.newPrizeIds[0]);
            if (firstPrize) {
              setDialog({
                kind: 'trophyEarned',
                prize: firstPrize,
                reason: result.explanation,
              });
            }
          }
        } else {
          playCue('retry');
        }
      } catch (err) {
        if (token !== navigation.current || seq !== saveSeqRef.current) return;
        setSaveStatus('error');
        const message = err instanceof Error ? err.message : 'Network error';
        setSaveError(message);
        setAttemptState({
          status: 'error',
          selectedChoiceId: submission.choiceId,
          errorMessage: message,
        });
      } finally {
        attemptBusy.current = false;
      }
    },
    [prizes, profileId],
  );

  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      if (!activeLesson || !activePractice) return;
      setHintOpen(false);
      const submission: AttemptSubmission = {
        attemptId: createAttemptId(),
        activityId: activePractice.activityId,
        revision: activePractice.revision,
        choiceId,
      };
      void sendAttemptSubmission(submission);
    },
    [activeLesson, activePractice, sendAttemptSubmission],
  );

  const handleRetryAttempt = useCallback(() => {
    if (!pendingAttemptRef.current) return;
    void sendAttemptSubmission(pendingAttemptRef.current);
  }, [sendAttemptSubmission]);

  const handleRetrySaveState = useCallback(async () => {
    if (!pendingPatchRef.current) return;
    setSaveStatus('saving');
    setSaveError(null);
    try {
      const saved = await saveProgressState(profileId, pendingPatchRef.current);
      setProgress(saved);
      writeLocalSnapshot(saved);
      setSaveStatus('saved');
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Save failed');
    }
  }, [profileId]);

  const handleReplayLesson = useCallback(() => {
    if (!activeLesson) return;
    setAttemptState({ status: 'idle', selectedChoiceId: null });
    setVariantStep(0);
    playCue('erase');
    setActivePractice(activeLesson.practice);
    setHintOpen(false);
    const resetBar: GuidedBarState | undefined =
      activeLesson.guidedKind === 'fifths'
        ? { split: false, total: 5, selectedIndices: [], checked: false }
        : undefined;
    void handleStageChange('introduce', resetBar, 0);
  }, [activeLesson, handleStageChange]);

  const handleRequestVariant = useCallback(async () => {
    if (!activeLesson || variantBusy.current || attemptBusy.current) return;
    const token = navigation.current;
    variantBusy.current = true;
    const nextStep = variantStep % 6 + 1;
    try {
      const variant = await requestPracticeVariant(
        activeLesson.lessonId,
        nextStep,
        activePractice?.activityId,
      );
      if (token !== navigation.current) return;
      playCue('next');
      setVariantStep(nextStep);
      setActivePractice(variant);
      setAttemptState({ status: 'idle', selectedChoiceId: null });
      setHintOpen(false);
      void handleStageChange('practice', undefined, nextStep);
    } catch {
      if (token === navigation.current) setDialog({kind:'readAlong',notice:true,title:'Practice',text:'The next problem could not load. Your progress is unchanged. Close this window and try again.'});
    } finally {
      if (token===navigation.current) variantBusy.current=false;
    }
  }, [activeLesson, activePractice?.activityId, handleStageChange, variantStep]);

  const handleHint = useCallback(() => {
    if (scene !== 'lesson' || !activeLesson) return;
    playCue(hintOpen?'close':'hint');
    setHintOpen(!hintOpen);
    // The lesson's status region announces the hint for the current stage.
    setLiveText(hintOpen ? 'Hint closed' : '');
  }, [activeLesson, hintOpen, scene]);

  const handleZoomDiagram = useCallback((title: string, spec: DiagramSpec) => {
    const rendered = renderDiagramFromSpec(spec);
    if (!rendered.ok) return;
    setDialog({
      kind: 'zoom',
      title,
      svg: rendered.svg,
      description: rendered.description,
    });
  }, []);

  const handleListen = useCallback(() => {
    if (scene !== 'lesson' || !activeLesson || !activePractice) return;
    const savedStage = progressRef.current.lessons[activeLesson.lessonId]?.stage ?? 'introduce';
    let text = '';
    if (savedStage === 'introduce' || savedStage === 'explore') {
      const barInfo =
        activeLesson.guidedKind === 'fifths'
          ? (() => {
              const bar = progressRef.current.lessons[activeLesson.lessonId]?.guidedBar;
              if (!bar?.split) {
                return 'This bar is one whole. How can we share it equally among five friends?';
              }
              return `${bar.selectedIndices.length} of 5 equal parts marked.`;
            })()
          : renderDiagramFromSpec(activeLesson.workedExample.figure).ok
            ? `${(renderDiagramFromSpec(activeLesson.workedExample.figure) as { ok: true; description: string }).description} ${activeLesson.workedExample.explanation}`
            : activeLesson.workedExample.explanation;
      text = `${activeLesson.lessonTitle}. ${activeLesson.introduction} ${barInfo}`;
    } else if (savedStage === 'practice') {
      const diag = renderDiagramFromSpec(activePractice.figure);
      const desc = diag.ok ? diag.description : '';
      text = `${activePractice.question} ${desc} Choices. ${activePractice.choices.map((c) => c.label).join(', ')}.`;
    } else {
      text = `${activeLesson.lessonTitle}. ${attemptState.explanation ?? activeLesson.review.summary}`;
    }
    speakNarration(text, (readable) => {
      setDialog({ kind: 'readAlong', title: activeLesson.lessonTitle, text: readable });
    });
  }, [activeLesson, activePractice, attemptState.explanation, scene]);

  const handleMixChange = useCallback((off: boolean) => {
    setMuted(off);
    setStoredMuted(off);
  }, []);
  const handleToggleSound = useCallback(() => {
    const next = !muted;
    cancelSpeech();
    const mix = sound()?.status();
    sound()?.set(!next && !mix?.effects && !mix?.music ?
      {muted:false,music:36,effects:60} : {muted:next});
    handleMixChange(next);
    if (!next) playCue('confirm');
    setLiveText(next ? 'Music and effects muted' : 'Sound on');
  }, [muted, handleMixChange]);

  const handlePreviousLesson = useCallback(() => {
    if (activeLessonIndex <= 0) {
      navigateScene('book');
    } else {
      void openLesson(lessons[activeLessonIndex - 1].lessonId, undefined, 'previous');
    }
  }, [activeLessonIndex, lessons, navigateScene, openLesson]);

  const handleNextLesson = useCallback(() => {
    if (activeLessonIndex >= lessons.length - 1) {
      const completedSet = new Set(progressRef.current.completedActivityIds);
      const completedCount = lessons.filter((l) =>
        l.activityIds.every((id) => completedSet.has(id)),
      ).length;
      const nextIncomplete = lessons.find(
        (l) => !l.activityIds.every((id) => completedSet.has(id)),
      );
      if (completedCount >= lessons.length) {
        playCue('finish');
      }
      if (completedCount < lessons.length) playCue('book');
      setDialog({
        kind: 'finish',
        completedCount,
        totalLessons: lessons.length,
        nextLesson: nextIncomplete,
      });
    } else {
      void openLesson(lessons[activeLessonIndex + 1].lessonId, undefined, 'next');
    }
  }, [activeLessonIndex, lessons, openLesson]);

  const handleConfirmReset = useCallback(async () => {
    const token = ++navigation.current;
    ++saveSeqRef.current;
    try {
      const reset = saveQueueRef.current.then(() => resetProgress(profileId));
      saveQueueRef.current = reset.then(()=>{},()=>{});
      const fresh = await reset;
      if (token !== navigation.current) return;
      fair.reset();
      clearLocalSnapshot();
      setProgress(fresh);
      writeLocalSnapshot(fresh);
    } catch {
      if (token === navigation.current) setDialog({kind:'readAlong',notice:true, title:'Reset failed', text:'Your saved progress is still here. Try again when the course service is available.'});
      return;
    }
    setActiveLesson(null);
    setActivePractice(null);
    setAttemptState({ status: 'idle', selectedChoiceId: null });
    setSaveStatus('idle');
    setSaveError(null);
    navigateScene('campus');
  }, [navigateScene, profileId]);

  const handleFullscreen = useCallback(async () => {
    playCue('flip');
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setDialog({
        kind: 'closeNotice',
        storageAvailable,
      });
    }
  }, [storageAvailable]);

  // Global keyboard shortcuts matching preview & ANTIGRAVITY.md specification
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || dialog !== null || menuOpen || event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (scene === 'fair' && fair.screen !== 'hub') {
        if (event.key === 'Escape') {
          event.preventDefault();
          fair.back();
        } else if (fair.screen === 'play' && event.key.toLowerCase() === 'h') {
          event.preventDefault();
          fair.hint();
        }
        return;
      }
      if (event.key === 'Escape' && scene !== 'campus') {
        event.preventDefault();
        navigateScene(scene === 'lesson' ? 'book' : 'campus');
        return;
      }
      if (scene !== 'lesson' || !activeLesson || !activePractice || loadingLessonId) return;

      const stage = progressRef.current.lessons[activeLesson.lessonId]?.stage ?? 'introduce';
      if (stage === 'practice' && ['1', '2', '3'].includes(event.key)) {
        const idx = Number(event.key) - 1;
        const choice = activePractice.choices[idx];
        if (choice) {
          event.preventDefault();
          handleSelectChoice(choice.id);
        }
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePreviousLesson();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNextLesson();
        return;
      }
      if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        handleHint();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    activeLesson,
    activePractice,
    dialog,
    handleHint,
    handleNextLesson,
    handlePreviousLesson,
    handleSelectChoice,
    fair,
    menuOpen,
    loadingLessonId,
    navigateScene,
    scene,
  ]);

  const completedLessonsCount = useMemo(() => {
    const completedSet = new Set(progress.completedActivityIds);
    return lessons.filter((l) => l.activityIds.every((id) => completedSet.has(id))).length;
  }, [lessons, progress.completedActivityIds]);

  const stageCssVars = useMemo((): CSSProperties => {
    const pendingRoom = loadingLessonId
      ? lessons.find((l) => l.lessonId === loadingLessonId)?.room
      : undefined;
    const room = pendingRoom ?? activeLesson?.room;
    let stageBg = `url(${imageWebUrl('campus')})`;
    if (scene === 'fair') stageBg = `url(${imageWebUrl('arcade')})`;
    else if (scene === 'book') stageBg = `url(${imageWebUrl('book')})`;
    else if (scene === 'cabinet') stageBg = `url(${imageWebUrl('cabinet')})`;
    else if (scene === 'lesson' && room) stageBg = `url(${imageWebUrl(room)})`;

    return {
      ['--stage-bg' as string]: stageBg,
      ['--prof-bg' as string]: `url(${imageWebUrl('professor')})`,
      ['--prizes-bg' as string]: `url(${imageWebUrl('prizes')})`,
      ['--panorama-bg' as string]: `url(${imageWebUrl('panoramas')})`,
    };
  }, [activeLesson, lessons, loadingLessonId, scene]);

  const currentStage = activeLesson
    ? progress.lessons[activeLesson.lessonId]?.stage ?? 'introduce'
    : 'introduce';

  const earnedPrizeNames = useMemo(
    () =>
      prizes
        .filter((p) => progress.earnedPrizeIds.includes(p.prizeId))
        .map((p) => p.name),
    [prizes, progress.earnedPrizeIds],
  );

  return (
    <>
      <div id="window">
        <TitleBar
          canFullscreen={canFullscreen}
          onHome={() => navigateScene('campus')}
          onHelp={() => setDialog({ kind: 'help' })}
          onFullscreen={() => void handleFullscreen()}
          onClose={() => {
            if (scene === 'campus') {
              setDialog({ kind: 'closeNotice', storageAvailable });
            } else {
              navigateScene('campus');
            }
          }}
        />

        <MenuBar
          scene={scene}
          inPracticeOrDiagram={
            scene === 'lesson' && (currentStage === 'practice' || currentStage === 'introduce')
          }
          muted={muted}
          lessons={lessons}
          onNavigateScene={navigateScene}
          onOpenLesson={(lessonId) => void openLesson(lessonId)}
          onResetConfirm={() => setDialog({ kind: 'reset' })}
          onOpenCalculator={() => setDialog({ kind: 'calculator' })}
          onHint={handleHint}
          onZoom={() => {
            if (!activeLesson || !activePractice) return;
            const spec =
              currentStage === 'practice'
                ? activePractice.figure
                : activeLesson.workedExample.figure;
            handleZoomDiagram(activeLesson.lessonTitle, spec);
          }}
          onToggleSound={handleToggleSound}
          onListen={handleListen}
          onHelp={() => setDialog({ kind: 'help' })}
          onAbout={() => setDialog({ kind: 'about' })}
          onMenuOpenChange={setMenuOpen}
          onMixer={() => setDialog({kind:'mixer'})}
          onReport={() => setDialog({kind:'report'})}
        />

        <main
          id="stage"
          ref={stageRef}
          tabIndex={-1}
          data-scene={scene}
          data-room={
            scene === 'lesson'
              ? (loadingLessonId
                  ? lessons.find((l) => l.lessonId === loadingLessonId)?.room
                  : activeLesson?.room)
              : undefined
          }
          style={stageCssVars}
        >
          {loadError ? (
            <div className="feedbackRow">
              <div className="feedback error" role="alert">
                <span className="feedbackText">{loadError}</span>
                <button className="raised retryBtn" type="button" onClick={()=>window.location.reload()}>Reconnect</button>
              </div>
            </div>
          ) : null}

          {scene === 'campus' ? (
            <CampusScene
              onFair={() => navigateScene('fair')}
              hasResume={Boolean(progress.activeLessonId)}
              resumeTitle={lessons.find(l=>l.lessonId===progress.activeLessonId)?.title}
              storageAvailable={storageAvailable}
              onStartOrResume={() => void handleResume()}
            />
          ) : null}

          {scene === 'fair' && <FairScene fair={fair} storageAvailable={storageAvailable} />}

          {scene === 'book' ? (
            <BookScene
              lessons={lessons}
              progress={progress}
              onSelectLesson={(lessonId) => void openLesson(lessonId)}
            />
          ) : null}

          {scene === 'cabinet' ? (
            <CabinetScene
              prizes={prizes}
              progress={progress}
              onInspectPrize={(prize) => setDialog({ kind: 'award', prize })}
            />
          ) : null}

          {scene === 'lesson' && loadingLessonId ? (
            <>
              <div className="prof" aria-hidden="true" />
              <section className="board" aria-label="Loading lesson">
                <h1>
                  {lessons.find((l) => l.lessonId === loadingLessonId)?.title ?? 'Loading'}
                </h1>
                <p className="prose">Opening lesson...</p>
              </section>
            </>
          ) : scene === 'lesson' && activeLesson && activePractice ? (
            <LessonScene
              key={activeLesson.lessonId}
              lesson={activeLesson}
              savedState={progress.lessons[activeLesson.lessonId]}
              activePractice={activePractice}
              attemptState={attemptState}
              hintOpen={hintOpen}
              saveStatus={saveStatus}
              saveError={saveError}
              isCompleted={activeLesson.lessonId
                ? lessons
                    .find((l) => l.lessonId === activeLesson.lessonId)
                    ?.activityIds.every((id) => progress.completedActivityIds.includes(id)) ??
                  false
                : false}
              earnedPrizeNames={earnedPrizeNames}
              onStageChange={(nextStage, bar) => void handleStageChange(nextStage, bar)}
              onSelectChoice={handleSelectChoice}
              onRetryAttempt={handleRetryAttempt}
              onRetrySaveState={() => void handleRetrySaveState()}
              onRequestHint={handleHint}
              onZoomDiagram={handleZoomDiagram}
              onReplayLesson={handleReplayLesson}
              onRequestVariant={() => void handleRequestVariant()}
              onOpenLesson={(lessonId) => void openLesson(lessonId)}
              onOpenCabinet={() => navigateScene('cabinet')}
            />
          ) : null}
        </main>

        {scene === 'fair' ? <FairTools fair={fair} home={() => navigateScene('campus')} /> : <Toolbar
          scene={scene}
          completedCount={completedLessonsCount}
          totalLessons={lessons.length || 12}
          earnedPrizeCount={progress.earnedPrizeIds.length}
          totalPrizes={prizes.length || 6}
          muted={muted}
          hasActiveLesson={Boolean(progress.activeLessonId)}
          lessonIndex={activeLessonIndex}
          onNavigateScene={navigateScene}
          onResume={() => void handleResume()}
          onToggleSound={handleToggleSound}
          onHelp={() => setDialog({ kind: 'help' })}
          onPreviousLesson={handlePreviousLesson}
          onNextLesson={handleNextLesson}
          onHint={handleHint}
          onOpenCalculator={() => setDialog({ kind: 'calculator' })}
          onListen={handleListen}
        />}

        <div id="live" role="status" aria-live="polite" className="sr">
          {liveText}
        </div>
      </div>

      <StudioDialog
        dialog={dialog}
        fairStars={fair.stars}
        lessons={lessons}
        progress={progress}
        onClose={() => {playCue('close');setDialog(null)}}
        onMixChange={handleMixChange}
        onOpenBook={() => navigateScene('book')}
        onOpenCabinet={() => navigateScene('cabinet')}
        onOpenLesson={(lessonId) => void openLesson(lessonId)}
        onConfirmReset={() => void handleConfirmReset()}
      />
    </>
  );
}
