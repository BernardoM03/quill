import { QUESTION_PROMPT_MAX_LENGTH } from "../../api/campaigns";
import type { Question } from "../../datatypes/generated/campaign-settings";
import "./CampaignSettings.css";

// One editable custom question row with prompt input, required checkbox, and reorder/remove controls.
export function QuestionRow({ question, index, total, disabled, onChange, onMove, onRemove }: {
    question: Question;
    index: number;
    total: number;
    disabled: boolean;
    onChange: (patch: Partial<Question>) => void;
    onMove: (by: number) => void;
    onRemove: () => void;
}) {
    return (
        <div className="custom-questions__row">
            <input
                className="campaign-name__input"
                aria-label={`Question ${index + 1}`}
                placeholder="What do you want to ask?"
                value={question.prompt}
                maxLength={QUESTION_PROMPT_MAX_LENGTH}
                disabled={disabled}
                autoFocus={index === total - 1 && !question.prompt}
                onChange={event => onChange({ prompt: event.target.value })}
            />
            <label className="custom-questions__required">
                <input
                    type="checkbox"
                    checked={question.required}
                    disabled={disabled}
                    onChange={event => onChange({ required: event.target.checked })}
                />
                Required
            </label>
            <button type="button" className="icon-button" aria-label="Move up" disabled={disabled || index === 0} onClick={() => onMove(-1)}>↑</button>
            <button type="button" className="icon-button" aria-label="Move down" disabled={disabled || index === total - 1} onClick={() => onMove(1)}>↓</button>
            <button type="button" className="icon-button" aria-label="Remove question" disabled={disabled} onClick={onRemove}>×</button>
        </div>
    );
}
