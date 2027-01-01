import { RadioPlay } from './RadioPlay';
import { ScrollUp } from './ScrollUp';

export const ContentBottomFix: React.FC = () => {
    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40">
            <div className="pointer-events-auto">
                <ScrollUp />
                <RadioPlay />
            </div>
        </div>
    );
};
