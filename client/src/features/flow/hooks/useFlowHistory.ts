import useFlowStore from '../state/useFlowStore';

export const useFlowHistory = () => {
    const { past, future, undo, redo, recordHistory } = useFlowStore();

    const canUndo = past.length > 0;
    const canRedo = future.length > 0;

    return {
        canUndo,
        canRedo,
        undo,
        redo,
        recordHistory,
        historyLength: past.length,
        currentIndex: past.length
    };
};

export default useFlowHistory;
