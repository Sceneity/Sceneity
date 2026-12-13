import React from 'react';
import { Check, Loader2, Circle, X } from 'lucide-react';

export default function GenerationProgress({ status }: { status: string | null }) {
    const steps = [
        'Queued',
        'Generating Lyrics',
        'Generating Music',
        'Audio Processing',
        'Uploading',
        'Completed'
    ];

    const isFailed = status === 'Failed';
    const currentIndex = isFailed || !status ? -1 : steps.indexOf(status);

    return (
        <div className="generation-progress-container">
            <h4>Status: <span>{status}</span></h4>
            <div className="generation-progress-steps">
                {steps.map((step, index) => {
                    let stepClass = 'pending';
                    let IconEl = Circle;

                    if (isFailed) {
                        stepClass = 'failed';
                        IconEl = X;
                    } else if (index < currentIndex) {
                        stepClass = 'completed';
                        IconEl = Check;
                    } else if (index === currentIndex) {
                        stepClass = 'active';
                        IconEl = Loader2;
                    }

                    return (
                        <div key={step} className={`generation-progress-step ${stepClass}`}>
                            <span className="generation-progress-step-icon">
                                <IconEl size={10} />
                            </span>
                            <span>{step}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
