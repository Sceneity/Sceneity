import React, { useRef, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { useImageStore } from '../hooks/useImageStore';
import { useClickOutside } from '../hooks/useClickOutside';
import { SIZE_PRESETS } from '../constants/sizes';

const AspectRatioDropdown = () => {
    const { selectedSize, setSelectedSize } = useImageStore();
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
            const menuHeight = 240;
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
            const menuHeight = 240;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        }
        setIsOpen((prev) => !prev);
    };

    const selectedOption = SIZE_PRESETS.find(s => s.id === selectedSize) || SIZE_PRESETS[0];

    return (
        <div className="controls-section">
            <span className="controls-label">Aspect Ratio</span>
            <div className={`aspect-ratio-dropdown-container ${isDropUp ? 'dropup' : ''} ${isOpen ? 'is-open' : ''}`} ref={dropdownRef}>
                <button 
                    className="aspect-ratio-selector-btn" 
                    onClick={handleToggle}
                    type="button"
                    aria-expanded={isOpen}
                >
                    <div className="selected-ratio-info">
                        <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <div className={`ratio-box-preview ratio-${(selectedOption?.id || '1:1').replace(':', '-')}`}></div>
                        </div>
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
                        {SIZE_PRESETS.map(opt => (
                            <button
                                key={opt.id}
                                className={`aspect-ratio-option ${selectedSize === opt.id ? 'active' : ''}`}
                                onClick={() => {
                                    setSelectedSize(opt.id);
                                    setIsOpen(false);
                                }}
                                type="button"
                            >
                                <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <div className={`ratio-box-preview ratio-${opt.id.replace(':', '-')}`}></div>
                                </div>
                                <span className="ratio-option-label">{opt.label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default React.memo(AspectRatioDropdown);
