import { formatTime } from '../constants';
import './TimelineRuler.css';

export default function TimelineRuler({ zoom = 72, duration = 60 }) {
  const ticks = [];

  let majorInterval = 10;
  if (zoom >= 120) majorInterval = 1;
  else if (zoom >= 60) majorInterval = 2;
  else if (zoom >= 35) majorInterval = 5;
  else majorInterval = 10;

  const minorInterval = majorInterval / 5;

  // Use a small epsilon to fix floating point math issues in the loop
  for (let s = 0; s <= duration; s += minorInterval) {
    // Avoid floating point precision issues (e.g. 0.2 + 0.2 = 0.4000000000000001)
    const timeSec = Math.round(s * 100) / 100;
    const isMajor = timeSec % majorInterval === 0;

    ticks.push(
      <div
        key={timeSec}
        style={{ position: 'absolute', bottom: 0, left: `${timeSec * zoom}px` }}
        className={isMajor ? 'major' : 'minor'}
      >
        <div className="ve-ruler-tick" />
        {isMajor && (
          <div 
            className="ve-ruler-label" 
            style={{ transform: 'translateX(-50%)' }}
          >
            {formatTime(timeSec)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="ve-timeline-ruler" aria-label="Timeline ruler">
      {ticks}
    </div>
  );
}
