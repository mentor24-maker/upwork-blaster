import { Fragment } from 'react';
import { appDatabase } from '../../lib/app_db.ts';
import {
  DEFAULT_SETTINGS,
  LIST_KEYS,
  listPreferenceVersions,
  MAX_ITEM_LENGTH,
  WEIGHT_KEYS,
  WEIGHT_LABELS,
  type ListKey,
} from '../../lib/preferences.ts';
import { preferencesStrip } from '../../lib/messages.ts';
import { MessageStrip } from '../message_strip.tsx';
import { DataTable } from '../data_table.tsx';
import { PageTop } from '../page_top.tsx';
import { WeightsTotal } from './weights_total.tsx';

const savedAt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });

const LISTS: Record<ListKey, { label: string; hint: string }> = {
  themes: { label: 'Search Themes', hint: 'The kinds of work you want, one per line.' },
  requiredTech: { label: 'Technology You Work In', hint: 'One per line, e.g. Next.js. A job that needs these is a better fit.' },
  unsupportedTech: { label: 'Technology You Do Not Take', hint: 'One per line. A job that requires one of these is excluded.' },
  exclusions: {
    label: 'Hard Exclusions',
    hint: 'One rule per line, e.g. "The post forbids AI tools". A job that meets one is set aside, not scored.',
  },
};

export default async function PreferencesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[]; error?: string | string[]; total?: string | string[] }>;
}) {
  const { saved, error, total } = await searchParams;
  const versions = listPreferenceVersions(appDatabase());
  const current = versions[0];
  const settings = current?.settings ?? DEFAULT_SETTINGS;
  const justSaved = typeof saved === 'string' && current && String(current.version) === saved ? current : undefined;
  const message = preferencesStrip({ error, total }, justSaved);

  return (
    <main>
      <MessageStrip message={message} />
      <PageTop
        title="Preferences"
        note="What you want, and how jobs are ranked; each save is a new version."
        actions={
          <button type="submit" form="preferences-form" className="btn btn-save">
            Save as a New Version
          </button>
        }
      />
      <p>
        {current ? (
          <>
            In force: <strong>version {current.version}</strong>, saved {savedAt(current.createdAt)} Mountain time.
          </>
        ) : (
          <>Nothing saved yet. The form starts from the plan’s suggested themes and weights.</>
        )}{' '}
        A score can always say which preferences it used.
      </p>

      <form id="preferences-form" method="post" action="/api/preferences">
        {LIST_KEYS.map((key) => (
          <label key={key} className="field">
            <span className="field-label">{LISTS[key].label}</span>
            <span className="field-hint">{LISTS[key].hint}</span>
            <textarea className="w-long" name={key} rows={6} defaultValue={settings[key].join('\n')} />
          </label>
        ))}

        <fieldset className="fieldset-narrow">
          <legend>Ranking Weights (They Must Total 100)</legend>
          <div className="field-grid">
            {WEIGHT_KEYS.map((key) => (
              <Fragment key={key}>
                <label className="field-label" htmlFor={`weight_${key}`}>
                  {WEIGHT_LABELS[key]}
                </label>
                <input
                  id={`weight_${key}`}
                  className="w-number"
                  type="number"
                  name={`weight_${key}`}
                  min={0}
                  max={100}
                  step={1}
                  required
                  defaultValue={settings.weights[key]}
                />
              </Fragment>
            ))}
            <WeightsTotal names={WEIGHT_KEYS.map((k) => `weight_${k}`)} />
          </div>
        </fieldset>
        <p className="muted">Each line can be up to {MAX_ITEM_LENGTH} characters.</p>
      </form>

      {versions.length > 0 ? (
        <>
          <h2>Versions</h2>
          <DataTable
            caption="Saved versions of the preferences"
            columns={[
              { key: 'version', label: 'Version' },
              { key: 'saved', label: 'Saved (Mountain Time)' },
              { key: 'weights', label: 'Weights' },
              { key: 'themes', label: 'Themes' },
              { key: 'exclusions', label: 'Exclusions' },
            ]}
            rows={versions.map((v) => ({
              id: `version-${v.version}`,
              text: '',
              sort: {},
              cells: {
                version: (
                  <>
                    <strong>Version {v.version}</strong>
                    {v === current ? ' (in force)' : ''}
                  </>
                ),
                saved: savedAt(v.createdAt),
                weights: WEIGHT_KEYS.map((k) => v.settings.weights[k]).join(' / '),
                themes: v.settings.themes.length,
                exclusions: v.settings.exclusions.length,
              },
            }))}
          />
        </>
      ) : null}
    </main>
  );
}
