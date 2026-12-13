import { useEffect, useRef, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import './AudioDropdown.css';

export interface AudioDropdownOption {
    id: string;
    label: string;
}

interface AudioDropdownProps {
    label?: string;
    value: string;
    options?: Array<string | AudioDropdownOption>;
    onChange: (value: string) => void;
    disabled?: boolean;
    className?: string;
}

export default function AudioDropdown({
    label,
    value,
    options = [],
    onChange,
    disabled = false,
    className = ''
}: AudioDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isDropUp, setIsDropUp] = useState(false);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    const normalizedOptions = options.map((option) =>
        typeof option === 'string' ? { id: option, label: option } : option
    );
    const selectedOption =
        normalizedOptions.find((option) => option.id === value) || normalizedOptions[0];

    useEffect(() => {
        if (!isOpen) return undefined;
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const updateDirection = () => {
            if (!dropdownRef.current) return;
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 240;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        };

        updateDirection();
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('resize', updateDirection);
        window.addEventListener('scroll', updateDirection, true);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('resize', updateDirection);
            window.removeEventListener('scroll', updateDirection, true);
        };
    }, [isOpen]);

    const handleToggle = () => {
        if (disabled) return;
        if (!isOpen && dropdownRef.current) {
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 240;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        }
        setIsOpen((previous) => !previous);
    };

    return (
        <div className={`audio-dropdown-field ${className}`.trim()}>
            {label && <span className="audio-dropdown-label">{label}</span>}
            <div
                className={`audio-dropdown-container ${isDropUp ? 'dropup' : ''} ${isOpen ? 'is-open' : ''}`}
                ref={dropdownRef}
            >
                <button
                    type="button"
                    className="audio-dropdown-btn"
                    onClick={handleToggle}
                    disabled={disabled}
                    aria-expanded={isOpen}
                >
                    <span className="audio-dropdown-selected">
                        {selectedOption?.label || value || 'Select option'}
                    </span>
                    <FiChevronDown
                        className={`audio-dropdown-chevron ${isOpen ? 'open' : ''}`}
                        size={16}
                    />
                </button>
                {isOpen && !disabled && (
                    <div className="audio-dropdown-menu">
                        {normalizedOptions.map((option) => (
                            <button
                                key={option.id}
                                type="button"
                                className={`audio-dropdown-option ${option.id === value ? 'active' : ''}`}
                                onClick={() => {
                                    onChange(option.id);
                                    setIsOpen(false);
                                }}
                            >
                                <span>{option.label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
