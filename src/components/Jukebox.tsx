import { useEffect, useState } from 'react';
import { channels, playCue, setRoom, sound, type SoundRoom, type Mix } from '../lib/audio.ts';
import { imageWebUrl, iconUrl } from '../lib/manifest.ts';

const rooms = Object.keys(channels) as SoundRoom[];
export function Jukebox({ onChange, onClose }: {onChange: (muted: boolean) => void; onClose: () => void}) {
  const [original] = useState(() => sound()?.status().scene ?? 'campus');
  const [room, choose] = useState<SoundRoom>(original);
  const [mix, refresh] = useState(() => sound()?.status());
  const index = rooms.indexOf(room);
  const tracks = window.StudioScore?.tracks;
  useEffect(() => () => setRoom(original), [original]);

  if (!mix?.available || !tracks) return <p>Sound is unavailable. You can still play every lesson.</p>;
  const playing = !mix.muted && mix.music > 0;
  function adjust(update: Partial<Mix>) {
    const next = sound()?.set(update);
    if (next) {
      refresh(next);
      onChange(next.muted || (!next.music && !next.effects));
    }
  }
  function select(i: number) {
    const target = rooms[(i + rooms.length) % rooms.length];
    choose(target);
    setRoom(target);
    playCue('flip');
  }
  return (
    <>
      <div className="deck" data-playing={playing}>
        <div className="sleeve" style={{ backgroundImage: 'url(' + imageWebUrl(room) + ')' }}>
          <span aria-hidden="true" className="record" />
        </div>
        <div className="track" aria-live="polite">
          <small>{'0'+(index+1)} / 07 &nbsp; {channels[room]}</small>
          <strong>{tracks[room].title}</strong>
          <small>{playing ? tracks[room].bpm + ' BPM  ·  ' + tracks[room].beats + '/4' : 'Music off'}</small>
        </div>
      </div>
      <div className="transport">
        <button type="button" className="raised" aria-label="Previous track" onClick={()=>select(index-1)}>
          <img alt="" className="icon" src={iconUrl('back')}/>
        </button>
        <select aria-label="Preview a theme" value={room} onChange={e=>select(rooms.indexOf(e.target.value as SoundRoom))}>
          {rooms.map((id,i)=><option key={id} value={id}>0{i+1} · {channels[id]}</option>)}
        </select>
        <button type="button" className="raised" aria-label="Next track" onClick={()=>select(index+1)}>
          <img alt="" className="icon" src={iconUrl('next')}/>
        </button>
      </div>
      {(['music','effects'] as const).map(channel=>(
        <label key={channel} className="mix-strip">
          <span>{channel==='music'?'Music':'Effects'}</span>
          <input type="range" aria-label={channel==='music'?'Music volume':'Effects volume'}
            min="0" max="100" value={mix[channel]} onChange={e=>adjust({[channel]:Number(e.target.value)})}/>
          <output>{mix[channel]}%</output>
        </label>
      ))}
      <div className="mix-caption" role="status">
        {mix.muted ? 'Unmute to hear the mix.' : !mix.music ? 'Raise Music to hear the score.' :
          room===original ? 'The music follows you from room to room.' : 'Close to return to your room’s theme.'}
        {!mix.persistent && ' Settings last for this visit.'}
      </div>
      <div className="row">
        <button type="button" className="raised" data-action="mute-mix" onClick={()=>{
          adjust(!mix.music && !mix.effects ? {music:36,effects:60,muted:false} : {muted:!mix.muted});
          playCue('confirm');
        }}>{!mix.music&&!mix.effects?'Restore':mix.muted?'Unmute':'Mute'}</button>
        <button type="button" className="raised" data-action="test-cue" disabled={mix.muted||!mix.effects} onClick={()=>playCue('test')}>Test</button>
        <button type="button" className="raised" onClick={onClose}>Done</button>
      </div>
    </>
  );
}
