import { execFile } from 'child_process';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';

const ffprobeBinary = process.env.FFPROBE_PATH || ffprobeInstaller.path;

export function extractMetadata(filePath: any) {
  return new Promise((resolve) => {
    execFile(
      ffprobeBinary,
      [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        filePath,
      ],
      { windowsHide: true },
      (error, stdout) => {
        if (error) {
          resolve({ duration: null, width: null, height: null, hasMetadata: false });
          return;
        }

        try {
          const data = JSON.parse(stdout);
          const videoStream = data.streams?.find((stream: any) => stream.codec_type === 'video');
          const audioStream = data.streams?.find((stream: any) => stream.codec_type === 'audio');
          resolve({
            duration: Number(data.format?.duration) || null,
            width: videoStream?.width || null,
            height: videoStream?.height || null,
            codec: videoStream?.codec_name || audioStream?.codec_name || null,
            hasAudio: Boolean(audioStream),
            hasMetadata: true,
          });
        } catch {
          resolve({ duration: null, width: null, height: null, hasMetadata: false });
        }
      },
    );
  });
}
