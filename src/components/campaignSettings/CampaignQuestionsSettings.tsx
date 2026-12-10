import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { v4 as uuidv4 } from "uuid";

import { MAX_QUESTIONS } from "../../api/campaigns";
import type { Question } from "../../datatypes/generated/campaign-settings";
import type { campaignSettingsQuestionsAction } from "../../loaders/campaignRoute";
import { Glyph } from "../Glyph";
import { PageSection } from "../PageSection";
import { QuestionRow } from "./QuestionRow";
import { useReadOnly } from "./ReadOnly";
import "./CampaignSettings.css";

// The GM's custom questions for the wizard's Details step.
// Editing works on a copy that replaces the whole list on save.
export function CampaignQuestionsSettings({ questions }: { questions: Question[] }) {
    const fetcher = useFetcher<typeof campaignSettingsQuestionsAction>();
    const saving = fetcher.state !== 'idle';
    const readOnly = useReadOnly();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<Question[]>([]);
    const [showError, setShowError] = useState(false);

    const error = showError && fetcher.data && 'error' in fetcher.data ? fetcher.data.error : null;

    // Close the editor once a save succeeds; the loader revalidates and passes the new questions.
    useEffect(() => {
        if (fetcher.state === 'idle' && fetcher.data && 'ok' in fetcher.data) setEditing(false);
    }, [fetcher.state, fetcher.data]);

    function startEditing() {
        setDraft(questions.map(q => ({ ...q })));
        setShowError(false);
        setEditing(true);
    }

    const change = (index: number, patch: Partial<Question>) => {
        setShowError(false);
        setDraft(list => list.map((q, i) => (i === index ? { ...q, ...patch } : q)));
    };
    const remove = (index: number) => {
        setShowError(false);
        setDraft(list => list.filter((_, i) => i !== index));
    };
    const move = (index: number, by: number) => setDraft(list => {
        const next = [...list];
        const [question] = next.splice(index, 1);
        next.splice(index + by, 0, question);
        return next;
    });
    const add = () => {
        setShowError(false);
        setDraft(list => [...list, { id: uuidv4(), prompt: '', required: false }]);
    };

    if (!editing || readOnly) {
        return (
            <PageSection className="custom-questions">
                <div className="campaign-description__header">
                    <span className="setting-caption">Custom Questions</span>
                    {!readOnly && (
                        <button type="button" className="icon-button" aria-label="Edit custom questions" onClick={startEditing}>
                            <Glyph name="pen" size={14} />
                        </button>
                    )}
                </div>
                {questions.length === 0 ? (
                    <p className="muted">No custom questions.</p>
                ) : (
                    <ol className="custom-questions__list">
                        {questions.map(question => (
                            <li key={question.id}>
                                {question.prompt}
                                <span className="setting-hint">{question.required ? 'Required' : 'Optional'}</span>
                            </li>
                        ))}
                    </ol>
                )}
            </PageSection>
        );
    }

    return (
        <PageSection title="Custom Questions" className="custom-questions">
            <fetcher.Form method="post" action="questions" onSubmit={() => setShowError(true)}>
                <input type="hidden" name="questions" value={JSON.stringify(draft)} />
                {draft.map((question, i) => (
                    <QuestionRow
                        key={question.id}
                        question={question}
                        index={i}
                        total={draft.length}
                        disabled={saving}
                        onChange={patch => change(i, patch)}
                        onMove={by => move(i, by)}
                        onRemove={() => remove(i)}
                    />
                ))}
                <div className="campaign-description__actions">
                    {error && <p className="campaign-name__error">{error}</p>}
                    <button type="button" className="setting-button setting-button--quiet" disabled={saving || draft.length >= MAX_QUESTIONS} onClick={add}>
                        Add Question
                    </button>
                    <button type="button" className="setting-button setting-button--quiet" disabled={saving} onClick={() => setEditing(false)}>
                        Cancel
                    </button>
                    <button type="submit" className="setting-button" disabled={saving}>
                        {saving ? 'Saving…' : 'Save'}
                    </button>
                </div>
            </fetcher.Form>
        </PageSection>
    );
}
