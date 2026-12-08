import type { LearningPath, StepStatus } from '../types';

interface PathViewProps {
  path: LearningPath;
  busy: boolean;
  onStepStatus: (stepId: number, status: StepStatus) => void;
  onRegenerate: () => void;
}

export function PathView({ path, busy, onStepStatus, onRegenerate }: PathViewProps) {
  const { progress } = path;
  const next = progress.next;

  return (
    <section className="card">
      <div className="path-header">
        <h2>3 · Learning path</h2>
        <span className={path.generatedBy === 'llm' ? 'badge badge-llm' : 'badge badge-graph'}>
          {path.generatedBy === 'llm' ? 'agent-generated' : 'graph fallback'}
        </span>
      </div>

      <div className="progress-row">
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
        </div>
        <span className="progress-label">
          {progress.done}/{progress.total} steps · {progress.percent}% · ~{path.totalHours}h total
        </span>
      </div>

      {next && (
        <p className="next-up">
          <strong>Next up:</strong> {next.title} ({next.skill})
        </p>
      )}

      {path.skipped.length > 0 && (
        <p className="note">
          <strong>Suggested skips:</strong> {path.skipped.join(', ')}
        </p>
      )}

      {path.notes.map((note, index) => (
        <p key={index} className="note">
          {note}
        </p>
      ))}

      {path.warnings.map((warning, index) => (
        <p key={index} className="warning">
          {warning}
        </p>
      ))}

      <ol className="steps">
        {path.steps.map((step) => (
          <li
            key={step.id}
            className={`step step-${step.status}${next?.id === step.id ? ' step-next' : ''}`}
          >
            <div className="step-index">{step.position + 1}</div>
            <div className="step-body">
              <div className="step-title">
                {step.title}
                <span className="step-skill">{step.skill}</span>
                <span className="step-hours">{step.hours}h</span>
              </div>
              <p className="step-description">{step.description}</p>
              <p className="step-reason">
                <em>Why: {step.reason}</em>
              </p>
              <div className="step-actions">
                <button
                  type="button"
                  className={step.status === 'done' ? 'status done' : 'status'}
                  disabled={busy}
                  onClick={() => onStepStatus(step.id, 'done')}
                >
                  Done
                </button>
                <button
                  type="button"
                  className={step.status === 'in_progress' ? 'status active' : 'status'}
                  disabled={busy}
                  onClick={() => onStepStatus(step.id, 'in_progress')}
                >
                  In progress
                </button>
                <button
                  type="button"
                  className={step.status === 'pending' ? 'status active' : 'status'}
                  disabled={busy}
                  onClick={() => onStepStatus(step.id, 'pending')}
                >
                  Pending
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <button className="secondary" onClick={onRegenerate} disabled={busy}>
        Regenerate path
      </button>
    </section>
  );
}
