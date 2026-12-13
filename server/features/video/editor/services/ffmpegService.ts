import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import fs from 'fs';
import path from 'path';
import { uploadUrlToPath } from './paths.js';
import { extractMetadata } from './metadataService.js';

import ffmpeg from 'fluent-ffmpeg';
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const parseAspectRatio = (ratioStr = '16:9') => {
  if (ratioStr === '9:16') return { w: 720, h: 1280 };
  if (ratioStr === '1:1') return { w: 1080, h: 1080 };
  if (ratioStr === '4:3') return { w: 1280, h: 960 };
  return { w: 1280, h: 720 };
};

const getMediaPath = (clip: any) => {
  const url = clip.serverUrl || clip.url;

  if (!url || url.startsWith('blob:')) {
    throw new Error(`Cannot export unsaved local media: ${clip.name || clip.id}`);
  }

  const filePath = uploadUrlToPath(url);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Media file not found: ${filePath}`);
  }

  return filePath;
};

const getClipAnimation = (clip: Record<string, any> = {}) =>
  clip.animation ||
  clip.animations?.entry ||
  clip.animations?.text ||
  clip.animations?.emphasis ||
  clip.animations?.continuous ||
  null;

const getXfadeTransitionType = (transitionType: any) => {
  const map = {
    'fade': 'fade',
    'dip_black': 'fade',
    'dip_white': 'fade',
    'wipe_left': 'wipeleft',
    'wipe_right': 'wiperight',
    'wipe_up': 'wipeup',
    'wipe_down': 'wipedown',
    'push_left': 'slideleft',
    'push_right': 'slideright',
    'slide_left': 'smoothleft',
    'slide_right': 'smoothright',
    'zoom_in': 'circlecrop',
    'zoom_out': 'circleopen',
    'whip_pan': 'horzopen',
    'light_leak': 'dissolve',
    'luma_fade': 'fadeblack',
    'glitch': 'pixelize',
    'spin': 'radial',
    'blur': 'smoothup'
  };
  return (map as Record<string, string>)[transitionType] || 'fade';
};

const escapeDrawTextValue = (value = '') =>
  String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/:/g, '\\:')
    .replace(/,/g, '\\,')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/%/g, '\\%');

const getDirectorToneFrequency = (clip: Record<string, any> = {}) => {
  const name = String(clip.name || '').toLowerCase();
  if (name.includes('moody')) return 146.83;
  if (name.includes('vlog')) return 261.63;
  if (name.includes('documentary')) return 196;
  return 220;
};

const getCameraMovementFilter = (clip: any, w: any, h: any) => {
  if (!clip.cameraMovement) return '';
  const { type, intensity = 0.5, speed = 1.0 } = clip.cameraMovement;
  const d = Math.round((clip.duration || 5) * 30 / speed);
  const i = intensity;

  let z, x, y;

  switch (type) {
    case 'slow_zoom_in':
    case 'zoom_to_center':
      z = `min(1+${0.003*i}*in,1.5)`;
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case 'slow_zoom_out':
    case 'zoom_from_center':
      z = `if(eq(on,1),1.5,max(zoom-${0.003*i},1))`;
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case 'pan_left':
      z = `1.2`;
      x = `iw*${0.2*i}*(1-on/${d})`;
      y = `ih/10`;
      break;
    case 'pan_right':
      z = `1.2`;
      x = `iw*${0.2*i}*on/${d}`;
      y = `ih/10`;
      break;
    case 'tilt_up':
      z = `1.2`;
      x = `iw/4`;
      y = `ih*${0.2*i}*(1-on/${d})`;
      break;
    case 'tilt_down':
      z = `1.2`;
      x = `iw/4`;
      y = `ih*${0.2*i}*on/${d}`;
      break;
    case 'ken_burns':
      z = `min(1+${0.002*i}*in,1.4)`;
      x = `iw*${0.15*i}*on/${d}`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case 'push_in':
      z = `min(1+${0.004*i}*in,1.6)`;
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case 'pull_out':
      z = `if(eq(on,1),1.6,max(zoom-${0.004*i},1))`;
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case 'drift_right':
      z = `1.15`;
      x = `iw*${0.12*i}*on/${d}`;
      y = `ih/8`;
      break;
    case 'drift_left':
      z = `1.15`;
      x = `iw*${0.12*i}*(1-on/${d})`;
      y = `ih/8`;
      break;
    case 'orbit_cw':
      z = `1.15`;
      x = `iw/2-(iw/zoom/2)+iw*${0.08*i}*sin(2*PI*on/${d})`;
      y = `ih/2-(ih/zoom/2)+ih*${0.08*i}*cos(2*PI*on/${d})`;
      break;
    case 'orbit_ccw':
      z = `1.15`;
      x = `iw/2-(iw/zoom/2)-iw*${0.08*i}*sin(2*PI*on/${d})`;
      y = `ih/2-(ih/zoom/2)+ih*${0.08*i}*cos(2*PI*on/${d})`;
      break;
    case 'shake':
      z = `1.05`;
      x = `iw/2-(iw/zoom/2)+random(1)*${10*i}`;
      y = `ih/2-(ih/zoom/2)+random(2)*${10*i}`;
      break;
    case 'parallax':
      z = `min(1+${0.001*i}*in,1.15)`;
      x = `iw*${0.1*i}*on/${d}`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    default:
      return '';
  }

  return `zoompan=z='${z}':x='${x}':y='${y}':d=${d}:s=${w}x${h}:fps=30`;
};

export const renderVideo = (project: any, outputPath: any, exportSettings: Record<string, any> = {}, onProgress: any = null) => {
  return new Promise(async (resolve, reject) => {
    try {
      const clips = project.clips || [];
      let w = 1280;
      let h = 720;
      
      if (exportSettings.resolution) {
        const parts = exportSettings.resolution.split('x');
        if (parts.length === 2) {
          w = parseInt(parts[0], 10);
          h = parseInt(parts[1], 10);
        }
      } else {
        const res = parseAspectRatio(project.aspectRatio);
        w = res.w;
        h = res.h;
      }

      const baseDim = parseAspectRatio(project.aspectRatio);
      const scaleX = w / baseDim.w;
      const scaleY = h / baseDim.h;

      const totalDuration = Math.max(
        5,
        clips.length
          ? Math.max(...clips.map((c: any) => (c.start || 0) + (c.duration || 5)))
          : 5
      );

      const command = ffmpeg();

      command.input(`color=c=black:s=${w}x${h}:d=${totalDuration}:r=30`).inputFormat('lavfi');

      const visualClips = clips
        .filter((c: any) => ['video', 'image', 'vfx'].includes(c.kind) && !c.hidden)
        .sort((a: any, b: any) => (a.start || 0) - (b.start || 0));

      const textClips = clips
        .filter((c: any) => c.kind === 'text' && !c.hidden)
        .sort((a: any, b: any) => (a.start || 0) - (b.start || 0));

      const standaloneAudioClips = clips
        .filter((c: any) => c.kind === 'audio' && !c.muted && !c.hidden)
        .sort((a: any, b: any) => (a.start || 0) - (b.start || 0));
        
      const audioClips = [...standaloneAudioClips];
      
      for (const clip of visualClips) {
        if (clip.kind === 'video' && !clip.muted) {
          try {
            const filePath = getMediaPath(clip);
            const meta: any = await extractMetadata(filePath);
            if (meta.hasAudio) {
              audioClips.push(clip);
            }
          } catch (err) {
            console.error('Failed to probe video clip for audio:', err);
          }
        }
      }
      
      audioClips.sort((a, b) => (a.start || 0) - (b.start || 0));

      if (visualClips.length === 0 && audioClips.length === 0) {
        command
          .outputOptions('-c:v', 'libx264')
          .outputOptions('-preset', 'fast')
          .outputOptions('-pix_fmt', 'yuv420p')
          .outputOptions('-movflags', '+faststart')
          .outputOptions('-t', String(totalDuration))
          .outputOptions('-an')
          .on('progress', (p: any) => {
            if (onProgress) {
              if (typeof p.percent === 'number' && !isNaN(p.percent)) {
                onProgress(Math.max(0, Math.min(100, p.percent)));
              } else if (p.timemark) {
                const parts = p.timemark.split(':');
                if (parts.length === 3) {
                  const hours = parseFloat(parts[0]) || 0;
                  const minutes = parseFloat(parts[1]) || 0;
                  const seconds = parseFloat(parts[2]) || 0;
                  const timeInSeconds = hours * 3600 + minutes * 60 + seconds;
                  const percent = (timeInSeconds / totalDuration) * 100;
                  onProgress(Math.max(0, Math.min(100, percent)));
                }
              }
            }
          })
          .save(outputPath)
          .on('end', () => resolve(outputPath))
          .on('error', (err: any) => {
            console.error('FFmpeg Error:', err.message);
            reject(err);
          });
        return;
      }
      
      const format = exportSettings.format || 'mp4';
      const isHdr = exportSettings.hdr === true;
      const isAlpha = exportSettings.alpha === true;
      
      let videoCodec = 'libx264';
      let pixFmt = isHdr ? 'yuv420p10le' : 'yuv420p';
      
      if (format === 'mov') {
        videoCodec = 'prores_ks';
        pixFmt = isAlpha ? 'yuva444p10le' : (isHdr ? 'yuv422p10le' : 'yuv422p10le');
      } else if (format === 'webm') {
        videoCodec = 'libvpx-vp9';
        pixFmt = isAlpha ? 'yuva420p' : (isHdr ? 'yuv420p10le' : 'yuv420p');
      } else if (format === 'gif') {
        videoCodec = 'gif';
      }

      let formatOutputOptions = [
        '-c:v', videoCodec,
        '-pix_fmt', pixFmt,
        '-t', String(totalDuration)
      ];
      
      if (format === 'mp4') {
        formatOutputOptions.push('-preset', 'ultrafast', '-movflags', '+faststart');
      } else if (format === 'mov') {
        formatOutputOptions.push('-profile:v', isAlpha ? '4' : '3', '-vendor', 'apl0');
      } else if (format === 'webm') {
        formatOutputOptions.push('-b:v', '0', '-crf', '30');
      }

      if (isHdr && format !== 'gif') {
        formatOutputOptions.push('-color_primaries', 'bt2020');
        formatOutputOptions.push('-color_trc', 'smpte2084');
        formatOutputOptions.push('-colorspace', 'bt2020nc');
      }

      let filterComplex = '';
      let inputIndex = 1;
      const visualInputs: any[] = [];
      const audioInputs: any[] = [];

      for (const clip of visualClips) {
        try {
          const filePath = getMediaPath(clip);

          if (clip.kind === 'image') {
            command.input(filePath).inputOptions('-loop 1');
          } else {
            command.input(filePath);
          }

          visualInputs.push({
            clip,
            index: inputIndex,
          });

          inputIndex++;
        } catch (err: any) {
          console.warn(`Skipping clip ${clip.id}:`, err.message);
        }
      }

      for (const clip of audioClips) {
        if (clip.source === 'ai_director_tone' || (clip.directorGenerated && !clip.url)) {
          const duration = Math.max(0.5, clip.duration || totalDuration);
          const frequency = getDirectorToneFrequency(clip);
          command.input(`sine=frequency=${frequency}:sample_rate=44100:duration=${duration}`).inputFormat('lavfi');
        } else {
          const filePath = getMediaPath(clip);
          command.input(filePath);
        }

        audioInputs.push({
          clip,
          index: inputIndex,
        });

        inputIndex++;
      }

      for (const item of visualInputs) {
        const { clip, index } = item;
        const start = clip.start || 0;
        const duration = clip.duration || 5;

        let colorFilter = '';
        const f = clip.filters || {};
        const b_ui = f.brightness !== undefined ? f.brightness : 100;
        const c_ui = f.contrast !== undefined ? f.contrast : 100;
        const s_ui = f.saturate !== undefined ? f.saturate : 100;
        const sepiaAmt = f.sepia || 0;
        const hueAmt = f.hue || 0;

        const bMult = Math.max(0, b_ui) / 100;
        const cMult = Math.max(0, c_ui) / 100;
        const sMult = Math.max(0, s_ui) / 100;
        const sepiaFactor = sepiaAmt / 100;

        const aMult = clip.opacity !== undefined ? clip.opacity : 1;
        colorFilter += `colorchannelmixer=rr=${bMult}:gg=${bMult}:bb=${bMult}:aa=${aMult}`;
        colorFilter += `,eq=contrast=${cMult}:saturation=${sMult}`;

        if (sepiaFactor > 0) {
          const rr = 1 - 0.607 * sepiaFactor;
          const rg = 0.769 * sepiaFactor;
          const rb = 0.189 * sepiaFactor;
          const gr = 0.349 * sepiaFactor;
          const gg = 1 - 0.314 * sepiaFactor;
          const gb = 0.168 * sepiaFactor;
          const br = 0.272 * sepiaFactor;
          const bg = 0.534 * sepiaFactor;
          const bb = 1 - 0.869 * sepiaFactor;
          colorFilter += `,colorchannelmixer=rr=${rr}:rg=${rg}:rb=${rb}:gr=${gr}:gg=${gg}:gb=${gb}:br=${br}:bg=${bg}:bb=${bb}`;
        }

        if (hueAmt !== 0) {
          colorFilter += `,hue=h=${hueAmt}`;
        }

        if (f.fade > 0) {
          const fade = Math.min(0.35, f.fade / 260);
          colorFilter += `,colorchannelmixer=rr=${1 - fade}:gg=${1 - fade}:bb=${1 - fade}`;
        }

        if (f.grain > 0) {
          colorFilter += `,noise=alls=${Math.round(2 + f.grain * 0.45)}:allf=t+u`;
        }

        if (f.gradientTone && f.gradientTone !== 'none') {
          const gradientBalance = ({
            teal_orange: 'colorbalance=rs=0.08:gs=0.02:bs=-0.08:rm=0.02:bm=0.08',
            warm: 'colorbalance=rs=0.12:gs=0.04:bs=-0.10',
            cool: 'colorbalance=rs=-0.08:gs=0.02:bs=0.12',
            gold: 'colorbalance=rs=0.12:gs=0.08:bs=-0.12:rm=0.06:gm=0.03',
            neon: 'colorbalance=rs=-0.06:gs=0.04:bs=0.14:rm=0.08:bm=0.14',
            soft: 'colorbalance=rs=0.04:gs=0.03:bs=0.02',
          } as Record<string, string>)[f.gradientTone];
          if (gradientBalance) colorFilter += `,${gradientBalance}`;
        }

        if (f.vignette > 0) {
          const angle = Math.PI / 4 + ((100 - f.vignette) / 100) * Math.PI / 4;
          colorFilter += `,vignette=${angle}`;
        }

        if (f.lut) {
          const lutPath = path.join(process.cwd(), 'uploads', 'luts', f.lut).replace(/\\/g, '/');
          colorFilter += `,lut3d=file='${lutPath}'`;
        }

        if (clip.fx && clip.fx.length > 0) {
          if (clip.fx.includes('Blur')) colorFilter += ',boxblur=lr=4:lc=4';
          if (clip.fx.includes('Glow')) colorFilter += ',colorchannelmixer=rr=1.2:gg=1.2:bb=1.2';
          if (clip.fx.includes('Vignette')) colorFilter += ',eq=contrast=1.1:brightness=-0.1';
          if (clip.fx.includes('VHS')) colorFilter += ',eq=contrast=1.2:saturation=0.8,colorchannelmixer=rr=0.818:rg=0.231:rb=0.057:gr=0.105:gg=0.906:gb=0.050:br=0.082:bg=0.160:bb=0.739,hue=h=-10';
          if (clip.fx.includes('CRT TV')) colorFilter += ',eq=contrast=1.5:saturation=1.2,boxblur=lr=0.5:lc=0.5';
        }

        const clipOpacity = Math.max(0, Math.min(1, clip.opacity ?? 1));
        if (clipOpacity < 1 && !/aa=/.test(colorFilter)) {
          colorFilter += `,format=rgba,colorchannelmixer=aa=${clipOpacity}`;
        }

        if (colorFilter.startsWith(',')) {
          colorFilter = colorFilter.substring(1);
        }

        const mediaOffset = clip.mediaOffset || 0;
        let timeFilter = `trim=start=${mediaOffset}:duration=${duration},setpts=PTS-STARTPTS`;
        
        if (clip.speedCurve) {
          const sc = clip.speedCurve;
          if (sc.reverse) {
            timeFilter = `trim=start=${mediaOffset}:duration=${duration},reverse,setpts=PTS-STARTPTS`;
          } else if (sc.freeze) {
            timeFilter = `trim=start=${mediaOffset}:duration=${duration},setpts=PTS-STARTPTS,loop=loop=${Math.ceil(duration * 30)}:size=1:start=0`;
          } else if (sc.mode === 'constant' && sc.speed && sc.speed !== 1) {
            const factor = 1 / sc.speed;
            timeFilter = `trim=start=${mediaOffset}:duration=${duration * sc.speed},setpts=${factor}*(PTS-STARTPTS)`;
          } else if (sc.mode === 'ramp' && sc.points && sc.points.length >= 2) {
            const avgSpeed = sc.points.reduce((sum: any, p: any) => sum + p.s, 0) / sc.points.length;
            const factor = 1 / Math.max(0.1, avgSpeed);
            timeFilter = `trim=start=${mediaOffset}:duration=${duration * avgSpeed},setpts=${factor}*(PTS-STARTPTS)`;
          }
        } else if (clip.fx && clip.fx.length > 0) {
          if (clip.fx.includes('Slow Motion')) timeFilter = `trim=start=${mediaOffset}:duration=${duration},setpts=2.0*(PTS-STARTPTS)`;
          if (clip.fx.includes('Fast Motion')) timeFilter = `trim=start=${mediaOffset}:duration=${duration},setpts=0.5*(PTS-STARTPTS)`;
          if (clip.fx.includes('Reverse')) timeFilter = `trim=start=${mediaOffset}:duration=${duration},reverse,setpts=PTS-STARTPTS`;
        }
        
        let finalFilter = colorFilter ? `${colorFilter},` : '';
        const camFilter = getCameraMovementFilter(clip, w, h);
        if (camFilter) {
          finalFilter += `${camFilter},`;
        }

        filterComplex += `[${index}:v]${finalFilter}scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=black@0,setsar=1,${timeFilter}+${start}/TB[v${index}];`;
      }

      const trackGroups: Record<string, any> = {};
      visualInputs.forEach(item => {
        const trackId = item.clip.trackId || 'default';
        if (!trackGroups[trackId]) trackGroups[trackId] = [];
        trackGroups[trackId].push(item);
      });

      const mergedVisuals: any[] = [];
      let xfadeIndex = 0;

      Object.values(trackGroups).forEach(group => {
        group.sort((a: any, b: any) => (a.clip.start || 0) - (b.clip.start || 0));

        if (group.length === 0) return;

        let currentMerged = { 
          clip: group[0].clip, 
          label: `[v${group[0].index}]`, 
          start: group[0].clip.start || 0, 
          end: (group[0].clip.start || 0) + (group[0].clip.duration || 5) 
        };

        for (let i = 1; i < group.length; i++) {
          const nextItem = group[i];
          const nextClip = nextItem.clip;
          
          if (nextClip.transition) {
            const t = nextClip.transition;
            const xfadeType = getXfadeTransitionType(t.type);
            const duration = t.duration || 0.5;
            
            const currentDuration = currentMerged.end - currentMerged.start;
            const offset = currentDuration - duration;
            
            const outLabel = `[xfade${xfadeIndex++}]`;
            
            filterComplex += `${currentMerged.label}[v${nextItem.index}]xfade=transition=${xfadeType}:duration=${duration}:offset=${offset}${outLabel};`;
            
            currentMerged.label = outLabel;
            currentMerged.end += (nextClip.duration || 5) - duration;
          } else {
            mergedVisuals.push(currentMerged);
            currentMerged = { 
              clip: nextClip, 
              label: `[v${nextItem.index}]`, 
              start: nextClip.start || 0, 
              end: (nextClip.start || 0) + (nextClip.duration || 5) 
            };
          }
        }
        mergedVisuals.push(currentMerged);
      });

      let lastVideo = '[0:v]';

      const getTrackWeight = (id: any) => {
        if (!id) return 0;
        const base = id.split('-')[0];
        if (base === 'video') return 0;
        if (base === 'image') return 1;
        if (base === 'vfx') return 2;
        if (base === 'text') return 3;
        return 0;
      };

      mergedVisuals.sort((a, b) => getTrackWeight(a.clip.trackId) - getTrackWeight(b.clip.trackId));

      mergedVisuals.forEach((item, i) => {
        const { clip, label, start, end } = item;
        const output = `[bg${i}]`;
        
        let overlayFilter = `overlay=enable=between(t\\,${start}\\,${end})`;
        let xExpr = '0';
        let yExpr = '0';
        
        const animationName = getClipAnimation(clip);
        if (animationName) {
          const tRel = `(t-${start})`;
          if (animationName === 'Slide Left / Right' || animationName === 'slideUp') {
            xExpr = `if(lt(${tRel}\\,1)\\,-W+W*${tRel}\\,0)`;
          } else if (animationName === 'Bounce' || animationName === 'bounce') {
            yExpr = `if(lt(${tRel}\\,1)\\,-H+H*sin(${tRel}*PI/2)\\,-0)`;
          } else if (animationName === 'Pop Up' || animationName === 'Zoom In / Out') {
             const offset = 50 * scaleY;
             yExpr = `if(lt(${tRel}\\,1)\\,\${offset}-\${offset}*${tRel}\\,-0)`;
          } else if (animationName === 'Shake') {
             const shakeAmt = 10 * scaleX;
             xExpr = `if(lt(${tRel}\\,0.5)\\,-${shakeAmt}*sin(${tRel}*20*PI)\\,-0)`;
          }
        }
        
        overlayFilter += `:x='${xExpr}':y='${yExpr}':format=auto`;

        filterComplex += `${lastVideo}${label}${overlayFilter}${output};`;
        lastVideo = output;
      });

      if (mergedVisuals.length === 0) {
        filterComplex += `[0:v]null[bg0];`;
        lastVideo = '[bg0]';
      }

      textClips.forEach((clip: any, i: any) => {
        const start = clip.start || 0;
        const end = start + (clip.duration || 5);
        const output = i === textClips.length - 1 ? '[outv]' : `[text${i}]`;
        
        let rawText = clip.text || '';
        const maxChars = Math.max(10, Math.floor((clip.width || 420) / ((clip.fontSize || 32) * 0.6)));
        const words = rawText.split(' ');
        let lines: any[] = [];
        let curLine = '';
        for (const w of words) {
          if ((curLine + w).length > maxChars) {
            if (curLine) lines.push(curLine.trim());
            curLine = w + ' ';
          } else {
            curLine += w + ' ';
          }
        }
        if (curLine) lines.push(curLine.trim());
        
        const escapedText = escapeDrawTextValue(lines.join('\\n'));
        const color = clip.color || '#ffffff';
        const fontSize = (clip.fontSize || 32) * scaleY;
        const baseX = (clip.x || 50) * scaleX;
        const baseY = (clip.y || 50) * scaleY;
        
        let xExpr = String(baseX);
        let yExpr = String(baseY);
        
        if (clip.trackingData && clip.trackingData.frames && clip.trackingData.frames.length > 1) {
          const frames = clip.trackingData.frames;
          const startX = frames[0].x || 0;
          const startY = frames[0].y || 0;
          const endX = frames[frames.length - 1].x || 0;
          const endY = frames[frames.length - 1].y || 0;
          const dur = (frames[frames.length - 1].time || 1) - (frames[0].time || 0) || 1;
          const vx = ((endX - startX) / dur) * scaleX;
          const vy = ((endY - startY) / dur) * scaleY;
          xExpr = `${baseX}+${vx}*(t-${start})`;
          yExpr = `${baseY}+${vy}*(t-${start})`;
        }
        
        const strokeW = (clip.strokeWidth || 0) * scaleX;

        const animationName = getClipAnimation(clip);
        const tRel = `(t-${start})`;
        const opacity = Math.max(0, Math.min(1, clip.opacity ?? 1));
        let alphaExpr = String(opacity);
        let drawXExpr = xExpr;
        let drawYExpr = yExpr;
        let drawFontSizeExpr = String(fontSize);

        if (animationName === 'Fade In / Out' || animationName === 'fade') {
          alphaExpr = `if(lt(${tRel}\\,1)\\,${opacity}*${tRel}\\,if(gt(t\\,${end - 1})\\,${opacity}*max(${end}-t\\,0)\\,${opacity}))`;
        } else if (animationName === 'Typewriter Effect' || animationName === 'typewriter') {
          alphaExpr = `if(lt(${tRel}\\,1.5)\\,${opacity}*(${tRel}/1.5)\\,${opacity})`;
        } else if (animationName === 'Slide Left / Right') {
          drawXExpr = `if(lt(${tRel}\\,1)\\,-500+(${baseX + 500})*${tRel}\\,${baseX})`;
        } else if (animationName === 'Bounce' || animationName === 'bounce') {
          drawYExpr = `if(lt(${tRel}\\,1)\\,-200+(${baseY + 200})*sin(${tRel}*PI/2)\\,${baseY})`;
        } else if (animationName === 'Text Animation' || animationName === 'Caption Animation' || animationName === 'Subtitle Animation' || animationName === 'Kinetic Typography' || animationName === 'slideUp') {
          const startY = baseY + (50 * scaleY);
          drawYExpr = `if(lt(${tRel}\\,0.5)\\,${startY}-(${startY} - ${baseY})*${tRel}/0.5\\,${baseY})`;
          alphaExpr = `if(lt(${tRel}\\,0.5)\\,${opacity}*${tRel}/0.5\\,${opacity})`;
        } else if (animationName === 'Pop Up' || animationName === 'Zoom In / Out') {
          const smallFont = Math.max(1, fontSize - (10 * scaleY));
          drawFontSizeExpr = `if(lt(${tRel}\\,1)\\,${smallFont}+(${fontSize} - ${smallFont})*${tRel}\\,${fontSize})`;
          alphaExpr = `if(lt(${tRel}\\,1)\\,${opacity}*${tRel}\\,${opacity})`;
        }

        let drawtext = `drawtext=text='${escapedText}':x='${drawXExpr}':y='${drawYExpr}':fontsize='${drawFontSizeExpr}':fontcolor=${color}`;

        if (strokeW > 0) {
          drawtext += `:borderw=${strokeW}:bordercolor=${clip.strokeColor || 'black'}`;
        }
        
        if (clip.shadow) {
          drawtext += `:shadowx=2:shadowy=2:shadowcolor=black@0.8`;
        }
        if (clip.glow) {
          drawtext += `:shadowx=0:shadowy=0:shadowcolor=${color}@0.9`;
        }

        drawtext += `:alpha='${alphaExpr}'`;
        drawtext += `:enable='between(t,${start},${end})'`;

        filterComplex += `${lastVideo}${drawtext}${output};`;
        lastVideo = output;
      });

      if (textClips.length === 0) {
        filterComplex += `${lastVideo}null[outv];`;
      }

      for (const item of audioInputs) {
        const { clip, index } = item;
        const startMs = Math.round((clip.start || 0) * 1000);
        const duration = clip.duration || totalDuration;
        const mediaOffset = clip.mediaOffset || 0;
        const volume = clip.volume !== undefined ? clip.volume : 1;

        let audioFilterChain = `[${index}:a]atrim=start=${mediaOffset}:duration=${duration},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,adelay=${startMs}|${startMs},volume=${volume}`;

        if (clip.audioFade) {
          const fadeIn = clip.audioFade.fadeIn || 0;
          const fadeOut = clip.audioFade.fadeOut || 0;
          if (fadeIn > 0) {
            audioFilterChain += `,afade=t=in:st=0:d=${fadeIn}`;
          }
          if (fadeOut > 0) {
            const fadeOutStart = Math.max(0, duration - fadeOut);
            audioFilterChain += `,afade=t=out:st=${fadeOutStart}:d=${fadeOut}`;
          }
        }

        if (clip.audioEffects?.eq) {
          const eq = clip.audioEffects.eq;
          const bass = eq.bass || 0;
          const mid = eq.mid || 0;
          const treble = eq.treble || 0;
          if (bass !== 0 || mid !== 0 || treble !== 0) {
            let eqFilters: any[] = [];
            if (bass !== 0) eqFilters.push(`equalizer=f=100:width_type=o:width=2:g=${bass}`);
            if (mid !== 0) eqFilters.push(`equalizer=f=1000:width_type=o:width=2:g=${mid}`);
            if (treble !== 0) eqFilters.push(`equalizer=f=8000:width_type=o:width=2:g=${treble}`);
            audioFilterChain += `,${eqFilters.join(',')}`;
          }
        }

        filterComplex += `${audioFilterChain}[a${index}];`;
      }

      const audioCodec = format === 'webm' ? 'libopus' : 'aac';

      if (format === 'gif') {
        command.outputOptions('-map', '[gifout]');
        command.outputOptions('-an');
      } else if (audioInputs.length > 1) {
        const duckingClips = audioInputs.filter(item => item.clip.audioEffects?.auto_ducking);
        const nonDuckingClips = audioInputs.filter(item => !item.clip.audioEffects?.auto_ducking);

        if (duckingClips.length > 0 && nonDuckingClips.length > 0) {
          if (nonDuckingClips.length === 1 && duckingClips.length === 1) {
            filterComplex += `[a${nonDuckingClips[0].index}][a${duckingClips[0].index}]sidechaincompress=threshold=0.02:ratio=6:attack=200:release=1000[outa];`;
          } else {
            const audioLabels = audioInputs.map((item) => `[a${item.index}]`).join('');
            filterComplex += `${audioLabels}amix=inputs=${audioInputs.length}:duration=longest:dropout_transition=0[outa];`;
          }
        } else {
          const audioLabels = audioInputs.map((item) => `[a${item.index}]`).join('');
          filterComplex += `${audioLabels}amix=inputs=${audioInputs.length}:duration=longest:dropout_transition=0[outa];`;
        }

        command.outputOptions('-map', '[outv]');
        command.outputOptions('-map', '[outa]');
        command.outputOptions('-c:a', audioCodec);
        command.outputOptions('-b:a', '192k');
      } else if (audioInputs.length === 1) {
        command.outputOptions('-map', '[outv]');
        command.outputOptions('-map', `[a${audioInputs[0].index}]`);
        command.outputOptions('-c:a', audioCodec);
        command.outputOptions('-b:a', '192k');
      } else {
        command.outputOptions('-map', '[outv]');
        command.outputOptions('-an');
      }

      const normalizedFilter = filterComplex.endsWith(';') ? filterComplex.slice(0, -1) : filterComplex;

      if (format === 'gif') {
        command
          .complexFilter(`${normalizedFilter}[outv]split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`)
          .outputOptions(formatOutputOptions)
          .on('progress', (p: any) => {
            if (onProgress) {
              if (typeof p.percent === 'number' && !isNaN(p.percent)) {
                onProgress(Math.max(0, Math.min(100, p.percent)));
              } else if (p.timemark) {
                const parts = p.timemark.split(':');
                if (parts.length === 3) {
                  const hours = parseFloat(parts[0]) || 0;
                  const minutes = parseFloat(parts[1]) || 0;
                  const seconds = parseFloat(parts[2]) || 0;
                  const timeInSeconds = hours * 3600 + minutes * 60 + seconds;
                  const percent = (timeInSeconds / totalDuration) * 100;
                  onProgress(Math.max(0, Math.min(100, percent)));
                }
              }
            }
          })
          .save(outputPath)
          .on('end', () => resolve(outputPath))
          .on('error', (err: any) => {
            console.error('FFmpeg Error:', err.message);
            reject(err);
          });
      } else {
        command
          .complexFilter(normalizedFilter)
          .outputOptions(formatOutputOptions)
          .on('progress', (p: any) => {
            if (onProgress) {
              if (typeof p.percent === 'number' && !isNaN(p.percent)) {
                onProgress(Math.max(0, Math.min(100, p.percent)));
              } else if (p.timemark) {
                const parts = p.timemark.split(':');
                if (parts.length === 3) {
                  const hours = parseFloat(parts[0]) || 0;
                  const minutes = parseFloat(parts[1]) || 0;
                  const seconds = parseFloat(parts[2]) || 0;
                  const timeInSeconds = hours * 3600 + minutes * 60 + seconds;
                  const percent = (timeInSeconds / totalDuration) * 100;
                  onProgress(Math.max(0, Math.min(100, percent)));
                }
              }
            }
          })
          .save(outputPath)
          .on('end', () => resolve(outputPath))
          .on('error', (err: any) => {
            console.error('FFmpeg Error:', err.message);
            reject(err);
          });
      }
    } catch (error) {
      reject(error);
    }
  });
};

export const applyInterpolation60FPS = (inputPath: any, outputPath: any, onProgress: any = null) => {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoFilters('minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1')
      .outputOptions([
        '-c:v libx264',
        '-preset fast',
        '-crf 18',
        '-pix_fmt yuv420p',
        '-c:a copy',
        '-movflags +faststart'
      ])
      .on('progress', (p: any) => {
        if (onProgress && typeof p.percent === 'number') onProgress(Math.min(100, Math.max(0, p.percent)));
      })
      .save(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', (err: any) => {
        console.warn('Advanced interpolation failed, falling back to frame rate blending:', err.message);
        ffmpeg(inputPath)
          .outputOptions(['-r 60', '-c:v libx264', '-preset ultrafast', '-c:a copy', '-movflags +faststart'])
          .save(outputPath)
          .on('end', () => resolve(outputPath))
          .on('error', reject);
      });
  });
};

export const applyVideoInpainting = (inputPath: any, outputPath: any, bbox = { x: 10, y: 10, w: 100, h: 50 }, onProgress: any = null) => {
  return new Promise((resolve, reject) => {
    const x = Math.max(0, Math.round(bbox.x || 10));
    const y = Math.max(0, Math.round(bbox.y || 10));
    const w = Math.max(10, Math.round(bbox.w || 100));
    const h = Math.max(10, Math.round(bbox.h || 50));

    ffmpeg(inputPath)
      .videoFilters(`delogo=x=${x}:y=${y}:w=${w}:h=${h}:show=0`)
      .outputOptions([
        '-c:v libx264',
        '-preset fast',
        '-crf 20',
        '-pix_fmt yuv420p',
        '-c:a copy',
        '-movflags +faststart'
      ])
      .on('progress', (p: any) => {
        if (onProgress && typeof p.percent === 'number') onProgress(Math.min(100, Math.max(0, p.percent)));
      })
      .save(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject);
  });
};

export const applyVideoBackgroundRemoval = (inputPath: any, outputPath: any, options: Record<string, any> = {}, onProgress: any = null) => {
  return new Promise((resolve, reject) => {
    const keyColor = options.keyColor || '0x00FF00';
    const similarity = options.similarity || 0.3;
    const blend = options.blend || 0.1;
    const outputFormat = options.format || 'webm';

    if (outputFormat === 'webm') {
      ffmpeg(inputPath)
        .videoFilters(`colorkey=${keyColor}:${similarity}:${blend}`)
        .outputOptions([
          '-c:v libvpx-vp9',
          '-pix_fmt yuva420p',
          '-auto-alt-ref 0',
          '-b:v 2M',
          '-c:a copy'
        ])
        .on('progress', (p: any) => {
          if (onProgress && typeof p.percent === 'number') onProgress(Math.min(100, Math.max(0, p.percent)));
        })
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    } else {
      const bgColor = options.backgroundColor || '0x000000';
      ffmpeg(inputPath)
        .complexFilter([
          `[0:v]colorkey=${keyColor}:${similarity}:${blend}[keyed]`,
          `color=c=${bgColor}:s=1280x720:d=10[bg]`,
          `[bg][keyed]overlay=shortest=1[outv]`
        ])
        .outputOptions([
          '-map [outv]',
          '-c:v libx264',
          '-preset fast',
          '-pix_fmt yuv420p',
          '-c:a copy',
          '-movflags +faststart'
        ])
        .on('progress', (p: any) => {
          if (onProgress && typeof p.percent === 'number') onProgress(Math.min(100, Math.max(0, p.percent)));
        })
        .save(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    }
  });
};
