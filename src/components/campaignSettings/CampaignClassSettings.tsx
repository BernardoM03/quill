import { useState } from 'react';

import { useCollection } from '../../packs/usePacks';
import { suspended } from '../../packs/suspended';
import { SectionHeader, type SectionMode } from './SectionHeader';
import { Toggle } from './Toggle';
import { toggleId } from './toggleId';
import { refusalText } from './saveAllowed';

// Allowed classes as a read-only grid, or toggle rows when editing.
// A class and its subclasses change in one onChange call because the server checks them together.
function ClassSettingsBody({ allowedClasses, allowedSubclasses, onChange }: {
  allowedClasses: string[] | null;
  allowedSubclasses: string[] | null;
  // Rejects with the server's reason when it refuses the change.
  onChange: (changes: { classes?: string[]; subclasses?: string[] }) => Promise<void>;
}) {
  const classes = useCollection('classes');
  const subclasses = useCollection('subclasses');
  const [mode, setMode] = useState<SectionMode>('view');
  // The refused toggle's message, shown inside the class box it came from.
  const [rule, setRule] = useState<{ classId: string; text: string } | null>(null);

  let body;
  {
    const classList = [...classes.values()];
    const subclassList = [...subclasses.values()];
    const selectedClasses = allowedClasses ?? classList.map(classEntry => classEntry.id);
    const selectedSubclasses = allowedSubclasses ?? subclassList.map(subclass => subclass.id);
    const subclassesOf = (classId: string) => subclassList.filter(subclass => subclass.classId === classId);
    const allowedClassList = classList.filter(classEntry => selectedClasses.includes(classEntry.id));

    // The server refuses leaving no classes or a class without subclasses, and its reason shows in the class's box.
    const toggleClass = (classId: string) => {
      const next = toggleId(selectedClasses, classId);
      setRule(null);
      // Turning a class on whose subclasses are all off: turn its subclasses back on too.
      const subs = subclassesOf(classId).map(subclass => subclass.id);
      const changes = next.includes(classId) && subs.length > 0 && !subs.some(id => selectedSubclasses.includes(id))
        ? { classes: next, subclasses: [...selectedSubclasses, ...subs] }
        : { classes: next };
      onChange(changes).catch(err => setRule({ classId, text: refusalText(err) }));
    };

    const toggleSubclass = (classId: string, subclassId: string) => {
      const next = toggleId(selectedSubclasses, subclassId);
      setRule(null);
      onChange({ subclasses: next }).catch(err => setRule({ classId, text: refusalText(err) }));
    };

    if (mode === 'view') body = allowedClassList.length === 0 ? <p className="setting-error">No classes allowed. Characters can't be created until one is.</p> : (
      <div className="toggle-grid-wrap">
        <div className="toggle-grid">
          {allowedClassList.map(cls => (
            <div key={cls.id} className="view-cell">
              <span>{cls.name}</span>
              <span className="view-cell__sub">
                {subclassesOf(cls.id).filter(subclass => selectedSubclasses.includes(subclass.id)).map(subclass => subclass.name).join(', ') || 'No subclasses (Recommended: Enable at least one)'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
    else body = (
      <div className="class-list">
        {classList.map(cls => {
          const classOn = selectedClasses.includes(cls.id);
          return (
            <div key={cls.id} className="class-cell">
              <Toggle
                label={cls.name}
                checked={classOn}
                onChange={() => toggleClass(cls.id)}
              />
              {classOn && (
                <div className="subclass-grid">
                  {subclassesOf(cls.id).map(sub => (
                    <Toggle
                      key={sub.id}
                      className="subclass-row"
                      label={sub.name}
                      checked={selectedSubclasses.includes(sub.id)}
                      onChange={() => toggleSubclass(cls.id, sub.id)}
                    />
                  ))}
                </div>
              )}
              {rule?.classId === cls.id && <p className="setting-error class-cell__error">{rule.text}</p>}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="setting-section">
      <SectionHeader caption="Allowed Classes" mode={mode} onModeChange={setMode} />
      {body}
    </div>
  );
}

export const ClassSettings = suspended(ClassSettingsBody, <p>Loading…</p>);
