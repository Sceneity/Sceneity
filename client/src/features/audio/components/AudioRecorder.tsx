import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, RotateCcw, Check } from 'lucide-react';
import './AudioRecorder.css';

export default function AudioRecorder({ onRecordingComplete, maxSeconds = 60, label = 'Record with Microphone' }: any) {
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioBlob, setAudioBlob] = useState<any>(null);
    const [audioUrl, setAudioUrl] = useState<any>(null);
    const [isPlayingPreview, setIsPlayingPreview] = useState(false);
    const [error, setError] = useState('');

    const mediaRecorderRef = useRef<any>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const timerIntervalRef = useRef<any>(null);
    const audioPlayerRef = useRef<any>(null);

    useEffect(() => {
        return () => {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            if (audioUrl) URL.revokeObjectURL(audioUrl);
        };
    }, [audioUrl]);

    const formatTimer = (seconds: any) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const startRecording = async () => {
        setError('');
        setAudioBlob(null);
        setAudioUrl(null);
        setRecordingTime(0);
        audioChunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
                const url = URL.createObjectURL(blob);
                const file = new File([blob], `mic-recording-${Date.now()}.mp3`, { type: 'audio/mp3' });
                setAudioBlob(blob);
                setAudioUrl(url);

                if (onRecordingComplete) {
                    onRecordingComplete(blob, file);
                }

                // Stop all mic tracks
                stream.getTracks().forEach((track) => track.stop());
            };

            mediaRecorder.start(200);
            setIsRecording(true);

            timerIntervalRef.current = setInterval(() => {
                setRecordingTime((prev) => {
                    if (prev + 1 >= maxSeconds) {
                        stopRecording();
                        return maxSeconds;
                    }
                    return prev + 1;
                });
            }, 1000);
        } catch (err) {
            console.error('Microphone error:', err);
            setError('Microphone access denied or not found. Please check browser permissions.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
            }
        }
    };

    const resetRecording = () => {
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioBlob(null);
        setAudioUrl(null);
        setRecordingTime(0);
        setIsRecording(false);
        setIsPlayingPreview(false);
    };

    const togglePreview = () => {
        if (!audioPlayerRef.current) return;
        if (isPlayingPreview) {
            audioPlayerRef.current.pause();
            setIsPlayingPreview(false);
        } else {
            audioPlayerRef.current.play();
            setIsPlayingPreview(true);
        }
    };

    return (
        <div className="audio-recorder-container">
            {error && <div className="recorder-error-msg">{error}</div>}

            {!isRecording && !audioUrl && (
                <button
                    type="button"
                    className="recorder-start-btn"
                    onClick={startRecording}
                >
                    <div className="recorder-mic-icon-circle">
                        <Mic size={20} />
                    </div>
                    <div className="recorder-btn-text">
                        <strong>{label}</strong>
                        <small>Click to record audio (up to {maxSeconds}s)</small>
                    </div>
                </button>
            )}

            {isRecording && (
                <div className="recorder-active-box">
                    <div className="recording-indicator-pulse">
                        <div className="pulse-dot"></div>
                        <span>RECORDING</span>
                    </div>

                    <div className="recorder-waveform-bars">
                        <span className="bar b1"></span>
                        <span className="bar b2"></span>
                        <span className="bar b3"></span>
                        <span className="bar b4"></span>
                        <span className="bar b5"></span>
                        <span className="bar b6"></span>
                        <span className="bar b7"></span>
                    </div>

                    <div className="recorder-timer-text">
                        {formatTimer(recordingTime)} / {formatTimer(maxSeconds)}
                    </div>

                    <button
                        type="button"
                        className="recorder-stop-btn"
                        onClick={stopRecording}
                    >
                        <Square size={16} fill="currentColor" /> Stop Recording
                    </button>
                </div>
            )}

            {audioUrl && !isRecording && (
                <div className="recorder-complete-box">
                    <audio
                        ref={audioPlayerRef}
                        src={audioUrl}
                        onEnded={() => setIsPlayingPreview(false)}
                    />
                    <div className="complete-info">
                        <div className="complete-badge">
                            <Check size={14} /> Recorded ({formatTimer(recordingTime || 5)})
                        </div>
                        <span className="complete-sub">Ready for use</span>
                    </div>

                    <div className="complete-actions">
                        <button
                            type="button"
                            className="preview-play-btn"
                            onClick={togglePreview}
                            title={isPlayingPreview ? 'Pause' : 'Play Preview'}
                        >
                            {isPlayingPreview ? <Pause size={16} /> : <Play size={16} />}
                        </button>
                        <button
                            type="button"
                            className="re-record-btn"
                            onClick={resetRecording}
                            title="Re-record"
                        >
                            <RotateCcw size={15} /> Re-record
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
