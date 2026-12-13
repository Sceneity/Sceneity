import Header from '../../../components/Header';
import type { AudioTabId } from '../types';
import AudioTabs from './AudioTabs';
import './AudioHeader.css';

interface AudioHeaderProps {
    onMenuClick: () => void;
    onTabChange?: (tabId: AudioTabId) => void;
}

export default function AudioHeader({ onMenuClick, onTabChange }: AudioHeaderProps) {
    return <Header logoTo="/audio" sticky onMenuClick={onMenuClick} right={<AudioTabs onTabChange={onTabChange} />} />;
}
