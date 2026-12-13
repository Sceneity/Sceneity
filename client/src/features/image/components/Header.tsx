import React from 'react';
import Header from '../../../components/Header';
import { togglePageSidebar } from '../../../utils/togglePageSidebar';
import ImageTabs from './ImageTabs';
import { useImageStore } from '../hooks/useImageStore';

const ImagePageHeader = () => {
    const { setSidebarOpen, setIsDesktopSidebarOpen } = useImageStore();

    return (
        <Header
            logoTo="/image"
            onMenuClick={() => togglePageSidebar(setSidebarOpen as any, setIsDesktopSidebarOpen as any)}
            right={<ImageTabs />}
        />
    );
};

export default React.memo(ImagePageHeader);
