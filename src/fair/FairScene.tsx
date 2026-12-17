import { useEffect, useRef, type CSSProperties } from 'react';
import { iconUrl } from '../lib/manifest.ts';
import { LEVELS, TOTAL } from './progress.ts';
import { booths, type Fair } from './useFair.ts';
import './fair.css';

function Icon({name}: {name:string}) {
  return <img alt="" className="icon" src={iconUrl(name)} />;
}

function Prize({index}: {index:number}) {
  return <span aria-hidden="true" className="prize" style={{'--px':index*50+'%','--py':'0%'} as CSSProperties} />;
}

function Midway({fair}: {fair:Fair}) {
  const { screen, state, stamps, counts, group, stars, picks } = fair;
  const { title } = booths[group];
  const complete = stars === TOTAL;
  if (screen === 'levels') {
    return <>
      <h1>{title}</h1>
      <p>Choose a puzzle. A pencil marks a game in progress.</p>
      <div className="fair-levels">
        {Array.from({length:LEVELS}, (_,i) => {
          const key = LEVELS * group + i;
          const status = state.drafts[key] ? 'pencil' : state.wins[key] ? 'star' : '';
          const name = booths[group].game.describe(i).name;
          return <button type="button" key={i} data-level={i} title={name}
            aria-label={`Puzzle ${i+1}. ${name}${state.wins[key] ? '. Solved' : ''}${state.drafts[key] ? '. Resume' : ''}`}
            onClick={()=>fair.start(key)}>
            {i+1}{status && <Icon name={status}/>}
          </button>;
        })}
      </div>
    </>;
  }
  if (screen === 'prizes') {
    return <>
      <h1>{complete ? 'Fair champion!' : 'Ribbon case'}</h1>
      <p>{complete ? 'All 36 stars and all three ribbons are yours!' : 'Collect all 12 stars in a game to earn its ribbon.'}</p>
      <div className="fair-booths fair-ribbons">
        {booths.map((b,i)=><button type="button" key={b.title} data-ribbon={i}
          className={counts[i]===LEVELS?'is-earned':''} onClick={()=>fair.go('levels',i)}>
          <span className="fair-medal"><Icon name="medal"/></span>
          <strong>{b.ribbon}</strong>
          <small>{b.title} · {counts[i]}/12</small>
        </button>)}
      </div>
      <p className="fair-count">Daily tickets earned · {state.tickets.length}</p>
    </>;
  }
  const daily = screen === 'daily';
  return <>
    <h1>{daily ? stamps.length===3 ? 'Ticket earned!' : 'Daily Triple' : 'Puzzle Fair'}</h1>
    <p>{!daily ? 'Choose a game. Earn a gold star for each puzzle you solve.' :
        stamps.length===3 ? 'All three solved! Come back tomorrow for a new set.' :
        'Solve today’s three puzzles to earn a ticket. Replays count!'}</p>
    <div className="fair-booths">
      {booths.map((b,i) => {
        const done = daily ? stamps.includes(picks[i]) : counts[i] === LEVELS;
        return <button key={b.title} type="button" data-booth={i} onClick={()=>daily ? fair.start(picks[i],true) : fair.go('levels',i)}>
          <Prize index={i}/>
          <strong>{b.title}</strong>
          <small><Icon name={done ? 'check' : daily ? 'play' : 'star'}/>
            {daily ? (done ? 'Solved' : 'Puzzle '+ (picks[i] % LEVELS + 1)) : counts[i]+'/12 · '+b.topic}
          </small>
        </button>;
      })}
    </div>
  </>;
}

function Playboard({fair}: {fair:Fair}) {
  const {game, moves, level, group, won, notice, reward, id, state} = fair;
  const {name,task} = game.describe(level);
  const message = won ? game.explain(level,moves) : notice==='hint' ? game.hint(level,moves)
    : notice==='retry' ? game.feedback(level,moves) : '';
  return <>
    <div className="fair-banner">
      <span>{booths[group].title}</span>
      <span>{fair.dailyRun ? 'Daily · ' : ''}{level + 1} / 12</span>
      {state.wins[id] && <Icon name="star"/>}
    </div>
    <aside className="fair-note" aria-live="polite">
      <h1>{name}</h1>
      <p>{task}</p>
      {message && <div className={'fair-response '+notice}>
        <strong>{won ? reward : notice==='hint' ? 'A clue' : 'Keep going!'}</strong>
        <p>{message}</p>
      </div>}
    </aside>
    <div className="fair-playfield" data-puzzle={id}>
      <game.Board key={id} level={level} moves={moves} locked={won} onChange={fair.update}/>
    </div>
    {won && <div className="fair-sparkles" aria-hidden="true">
      {Array.from({length:11},(_,i)=><span key={i} style={{left:(5+i*9)+'%',animationDelay:(i%4)*.11+'s'}}><Icon name="star"/></span>)}
    </div>}
  </>;
}

export function FairScene({fair, storageAvailable}: {fair:Fair; storageAvailable:boolean}) {
  const {screen, won, notice, id} = fair;
  const root = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const heading = root.current?.querySelector('h1');
    heading?.setAttribute('tabindex','-1');
    heading?.focus({preventScroll:true});
    if (root.current?.parentElement) root.current.parentElement.scrollTop = 0;
  },[screen,id]);
  const playing = screen === 'play';
  return <div ref={root} className="fair-stage" data-fair={screen}>
    <div className={'prof '+(won || screen==='prizes' ? 'win' : notice==='hint'?'guide':notice==='retry'?'think':'')} aria-hidden="true"/>
    {playing ? <Playboard fair={fair}/> : <div className="fair-midway"><Midway fair={fair}/></div>}
    {(!storageAvailable || fair.temporary) && <span className="fair-temp" role="status">Session only · browser save unavailable</span>}
  </div>;
}

type ToolProps = { label: string; icon: string; action: string; run: ()=>void; disabled?: boolean; go?: boolean };
function Tool({label,icon,action,run,disabled,go}: ToolProps) {
  return <button type="button" data-action={action} className={go?'fair-go':''} disabled={disabled} onClick={run}>
    <Icon name={icon}/>{label}
  </button>;
}

export function FairTools({fair,home}: {fair:Fair;home:()=>void}) {
  const {screen,state,won,group,moves,dailyRun,nextDaily,remaining} = fair;
  const hub = screen==='hub';
  const play = screen==='play';
  const options = screen==='daily' ? fair.picks : screen==='levels'
    ? Array.from({length:LEVELS},(_,i)=>group*LEVELS+i) : Array.from({length:TOTAL},(_,i)=>i);
  const resume = state.last !== null && options.includes(state.last) ? state.last
    : options.find(n=>state.drafts[n]);
  const pending = screen==='daily' ? nextDaily : options.find(n=>!state.wins[n]);
  const nextLabel = dailyRun ? nextDaily === undefined ? 'Ticket' : 'Next' : remaining === undefined ? 'Ribbons' : 'Next';
  return <footer id="tools" className="fair-tools" aria-label="Puzzle Fair controls" data-playing={play}>
    {play ? <>
      <Tool action="levels" label={dailyRun?'Daily':'Puzzles'} icon="map" run={fair.back}/>
      <Tool action="undo" label="Undo" icon="back" run={()=>fair.update(moves.slice(0,-1),'unmark')} disabled={won || !moves.length}/>
      <Tool action="clear" label="Clear" icon="retry" run={()=>fair.update([],'erase')} disabled={won || !moves.length}/>
      <div className="readout"><Icon name="star"/>{fair.counts[group]} / 12</div>
      {won ? <>
        <Tool action="replay" label="Replay" icon="play" run={()=>fair.start(fair.id,dailyRun)}/>
        <Tool action="next" label={nextLabel} icon="next" run={fair.next} go/>
      </> : <>
        <Tool action="hint" label={fair.notice==='hint'?'Hide hint':'Hint'} icon="hint" run={fair.hint}/>
        <Tool action="check" label="Check" icon="check" run={fair.check} go/>
      </>}
    </> : <>
      {hub ? <Tool action="home" label="Home" icon="home" run={home}/> :
        <Tool action="fair" label="Fair" icon="back" run={()=>fair.go('hub')}/>}
      <Tool action="daily" label="Daily Triple" icon="star" run={()=>fair.go('daily')} disabled={screen==='daily'}/>
      <div className="readout">{fair.stars} / {TOTAL} stars</div>
      <Tool action="prizes" label="Ribbons" icon="medal" run={()=>fair.go('prizes')} disabled={screen==='prizes'}/>
      <Tool action={resume===undefined?'quick-play':'resume-puzzle'}
        label={resume!==undefined?'Resume':pending===undefined?'Replay':screen==='daily'?'Play daily':'Play'}
        icon="play" go run={()=>fair.start(resume ?? pending ?? options[0],screen==='daily')}/>
    </>}
  </footer>;
}
