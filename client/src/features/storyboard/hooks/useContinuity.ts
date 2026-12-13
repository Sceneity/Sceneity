import { useState, useCallback, useEffect } from 'react';
import storyboardApi from '../api/storyboardApi';
import { toast } from 'react-toastify';

export function useContinuity(storyboardId: any, { refetchStoryboard }: any = {}) {
    const [continuityData, setContinuityData] = useState<any>(null);
    const [isChecking, setIsChecking] = useState(false);
    const [isFixing, setIsFixing] = useState(false);

    const checkContinuity = useCallback(async (isInitial = false) => {
        if (!storyboardId) return;
        try {
            setIsChecking(true);
            const res = await storyboardApi.checkContinuity(storyboardId);
            setContinuityData(res.data);
            return res.data;
        } catch (err) {
            console.error('Continuity check failed:', err);
            if (!isInitial) {
                toast.error('Failed to run continuity audit');
            }
        } finally {
            setIsChecking(false);
        }
    }, [storyboardId]);

    useEffect(() => {
        if (storyboardId) {
            checkContinuity(true);
        }
    }, [storyboardId, checkContinuity]);

    const autoFixIssue = useCallback(async (issueId: any) => {
        try {
            setIsFixing(true);
            await storyboardApi.autoFixIssue(issueId);
            toast.success('Continuity issue resolved');
            await checkContinuity();
            refetchStoryboard?.();
        } catch (err) {
            console.error('Auto fix issue failed:', err);
            toast.error('Failed to auto-fix issue');
        } finally {
            setIsFixing(false);
        }
    }, [checkContinuity, refetchStoryboard]);

    const autoFixAll = useCallback(async () => {
        if (!storyboardId) return;
        try {
            setIsFixing(true);
            const res = await storyboardApi.autoFixAll(storyboardId);
            toast.success(`Resolved ${res.data?.fixedCount || 0} continuity issues!`);
            await checkContinuity();
            refetchStoryboard?.();
        } catch (err) {
            console.error('Auto fix all failed:', err);
            toast.error('Failed to auto-fix issues');
        } finally {
            setIsFixing(false);
        }
    }, [storyboardId, checkContinuity, refetchStoryboard]);

    return {
        continuityData,
        isChecking,
        isFixing,
        checkContinuity,
        autoFixIssue,
        autoFixAll
    };
}
