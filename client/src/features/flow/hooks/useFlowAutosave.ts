import { useEffect, useRef } from 'react';
import useFlowStore from '../state/useFlowStore';
import { FLOW_AUTOSAVE } from '../constants/flowConstants';

export const useFlowAutosave = (onSave: any) => {
    const { isDirty, isSaving, flowId } = useFlowStore();
    const timeoutRef = useRef<any>(null);

    useEffect(() => {
        // Only autosave if there are unsaved changes, we aren't already saving, and we have a valid flow ID (not draft empty)
        if (!isDirty || isSaving || !flowId) return;

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            if (onSave) {
                onSave({ silent: true });
            }
        }, FLOW_AUTOSAVE.DEBOUNCE_MS);

        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [isDirty, isSaving, flowId, onSave]);
};

export default useFlowAutosave;
