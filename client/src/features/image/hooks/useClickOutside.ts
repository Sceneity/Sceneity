import { useEffect, useRef, type RefObject } from 'react';

/**
 * Hook that alerts clicks outside of the passed ref.
 * Uses a ref to store the callback to avoid re-registering
 * the event listener on every render when callers pass inline functions.
 */
export const useClickOutside = <T extends HTMLElement = HTMLElement>(
    ref: RefObject<T | null>,
    callback: () => void,
): void => {
    const callbackRef = useRef(callback);

    // Keep the ref current without re-registering the listener
    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && event.target instanceof Node && !ref.current.contains(event.target)) {
                callbackRef.current();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [ref]);
};
