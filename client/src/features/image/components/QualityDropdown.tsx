import React, { useRef, useState } from 'react';
import { FiChevronDown, FiActivity } from 'react-icons/fi';
import { useImageStore } from '../hooks/useImageStore';
import { useClickOutside } from '../hooks/useClickOutside';

const QUALITY_PRESETS = [
    { id: '720p', label: '720p' },
    { id: '1080p', label: '1080p' },
    { id: '2k', label: '2K' },
    { id: '4k', label: '4K' }
];

const QualityDropdown = () => {
    const { selectedQuality, setSelectedQuality } = useImageStore();
    const [isOpen, setIsOpen] = useState(false);
    const [isDropUp, setIsDropUp] = useState(false);
    const dropdownRef = useRef<any>(null);

    useClickOutside(dropdownRef, () => setIsOpen(false));

    React.useEffect(() => {
        if (!isOpen) return undefined;
        const updateDirection = () => {
            if (!dropdownRef.current) return;
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 200;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        };
        updateDirection();
        window.addEventListener('resize', updateDirection);
        window.addEventListener('scroll', updateDirection, true);
        return () => {
            window.removeEventListener('resize', updateDirection);
            window.removeEventListener('scroll', updateDirection, true);
        };
    }, [isOpen]);

    const handleToggle = () => {
        if (!isOpen && dropdownRef.current) {
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 200;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        }
        setIsOpen((prev) => !prev);
    };

    const selectedOption = QUALITY_PRESETS.find(q => q.id === selectedQuality) || QUALITY_PRESETS[0];

    return (
        <div className="controls-section">
            <span className="controls-label">Quality</span>
            <div className={`aspect-ratio-dropdown-container ${isDropUp ? 'dropup' : ''} ${isOpen ? 'is-open' : ''}`} ref={dropdownRef}>
                <button 
                    className="aspect-ratio-selector-btn" 
                    onClick={handleToggle}
                    type="button"
                    aria-expanded={isOpen}
                >
                    <div className="selected-ratio-info">
                        <FiActivity size={15} style={{ color: '#8b5cf6', opacity: 0.8 }} />
                        <span className="selected-ratio-label">{selectedOption?.label}</span>
                    </div>
                    <FiChevronDown 
                        size={16} 
                        style={{
                            transition: 'transform 0.2s ease',
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                        }}
                    />
                </button>
                
                {isOpen && (
                    <div className="aspect-ratio-dropdown-menu">
                        {QUALITY_PRESETS.map(opt => (
                            <button
                                key={opt.id}
                                className={`aspect-ratio-option ${selectedQuality === opt.id ? 'active' : ''}`}
                                onClick={() => {
                                    setSelectedQuality(opt.id);
                                    setIsOpen(false);
                                }}
                                type="button"
                            >
                                <span className="ratio-option-label" style={{ marginLeft: '4px' }}>{opt.label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default React.memo(QualityDropdown);
