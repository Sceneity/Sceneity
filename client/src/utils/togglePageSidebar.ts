import type { Dispatch, SetStateAction } from 'react';

/** Toggle mobile sidebar overlay or desktop sidebar collapse. */
export function togglePageSidebar(
    setSidebarOpen: Dispatch<SetStateAction<boolean>>,
    setIsDesktopSidebarOpen?: Dispatch<SetStateAction<boolean>>
): void {
    if (window.matchMedia('(max-width: 768px)').matches) {
        setSidebarOpen(true);
    } else if (setIsDesktopSidebarOpen) {
        setIsDesktopSidebarOpen((prev) => !prev);
    } else {
        setSidebarOpen(true);
    }
}
