import { useEffect, useMemo, useRef, useState } from 'react'
import {
  filterInternships,
  getEffectiveInternshipStatus,
  internshipDomains,
  internshipStatuses,
  internshipWorkModes,
  isValidApplicationUrl,
} from '../data/internships'

const emptyFilters = { search: '', domain: '', workMode: '', status: '', duration: '' }

function formatDate(value) {
  if (!value) return null
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function StatusBadge({ status }) {
  return <span className={`internship-status internship-status--${status}`}>{status}</span>
}

function ApplyLink({ internship, className = '' }) {
  const validUrl = isValidApplicationUrl(internship.applicationUrl)

  return validUrl
    ? <a className={className} href={internship.applicationUrl} target="_blank" rel="noopener noreferrer">Apply Now <span aria-hidden="true">↗</span></a>
    : <span className={`${className} internship-apply-unavailable`} aria-label="Application link unavailable">Application link unavailable</span>
}

function InternshipCard({ internship, onViewDetails }) {
  const status = getEffectiveInternshipStatus(internship)
  const deadline = formatDate(internship.applicationDeadline)

  return (
    <article className="internship-card">
      <div className="internship-card__topline">
        <span className="internship-card__domain">{internship.domain}</span>
        <StatusBadge status={status} />
      </div>
      <h3 className="internship-card__title">{internship.title}</h3>
      <p className="internship-card__description">{internship.description}</p>
      <div className="internship-card__facts">
        <span><strong>Duration</strong>{internship.duration}</span>
        <span><strong>Work mode</strong>{internship.workMode}</span>
        {internship.stipend && <span><strong>Stipend</strong>{internship.stipend}</span>}
        {internship.openings != null && <span><strong>Openings</strong>{internship.openings}</span>}
        {deadline && <span><strong>Apply by</strong>{deadline}</span>}
      </div>
      {internship.skills?.length > 0 && (
        <ul className="internship-card__skills" aria-label="Required skills">
          {internship.skills.map((skill) => <li key={skill}>{skill}</li>)}
        </ul>
      )}
      <div className="internship-card__actions">
        <button className="internship-button internship-button--secondary" type="button" onClick={() => onViewDetails(internship)}>View Details</button>
        <ApplyLink internship={internship} className="internship-button internship-button--primary" />
      </div>
    </article>
  )
}

export default function InternshipListings({
  internships = [],
  loading = false,
  error = null,
}) {
  const [filters, setFilters] = useState(emptyFilters)
  const [selectedInternship, setSelectedInternship] = useState(null)
  const detailsDialogRef = useRef(null)
  const durations = useMemo(() => [...new Set(internships.map(({ duration }) => duration).filter(Boolean))].sort(), [internships])
  const results = useMemo(() => filterInternships(internships, filters), [internships, filters])
  const hasActiveFilters = Object.values(filters).some(Boolean)

  useEffect(() => {
    if (selectedInternship && detailsDialogRef.current && !detailsDialogRef.current.open) {
      detailsDialogRef.current.showModal()
    }
  }, [selectedInternship])

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const handleDialogClose = () => setSelectedInternship(null)

  return (
    <div className="internships-listing">
      <style>{`
        .internships-listing { margin-top: 38px; }
        .internship-filters { display: grid; grid-template-columns: minmax(220px, 1.6fr) repeat(4, minmax(130px, 1fr)) auto; gap: 10px; align-items: end; padding: 18px; border: 1px solid rgba(15,119,116,.14); border-radius: 17px; background: rgba(255,255,255,.82); }
        .internship-filter { display: grid; min-width: 0; gap: 7px; }
        .internship-filter label { color: #35545d; font-size: .73rem; font-weight: 800; }
        .internship-filter input, .internship-filter select { width: 100%; min-width: 0; height: 42px; padding: 0 11px; border: 1px solid rgba(15,119,116,.2); border-radius: 9px; outline: none; background: #fff; color: #123541; font: inherit; font-size: .8rem; }
        .internship-filter input:focus, .internship-filter select:focus { border-color: #0f7774; box-shadow: 0 0 0 3px rgba(15,119,116,.1); }
        .internship-filter input::placeholder { color: #91a1a5; }
        .internship-clear { height: 42px; padding: 0 10px; border: 0; border-radius: 9px; background: transparent; color: #0f7774; font: inherit; font-size: .78rem; font-weight: 800; white-space: nowrap; text-decoration: underline; text-underline-offset: 3px; }
        .internship-clear:disabled { color: #9aabad; cursor: not-allowed; text-decoration: none; }
        .internship-results-count { margin: 20px 0 0; color: #506971; font-size: .84rem; font-weight: 700; }
        .internship-card-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-top: 14px; }
        .internship-card { display: flex; min-width: 0; flex-direction: column; padding: 24px; border: 1px solid rgba(15,119,116,.16); border-radius: 18px; background: #fff; box-shadow: 0 14px 36px rgba(18,53,65,.07); transition: transform .24s ease, border-color .24s ease, box-shadow .24s ease; }
        .internship-card:hover { transform: translateY(-3px); border-color: rgba(15,119,116,.38); box-shadow: 0 19px 42px rgba(18,53,65,.1); }
        .internship-card__topline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .internship-card__domain { color: #0f7774; font-size: .72rem; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
        .internship-status { flex: 0 0 auto; border: 1px solid; border-radius: 999px; padding: 5px 9px; font-size: .67rem; font-weight: 850; letter-spacing: .06em; text-transform: uppercase; }
        .internship-status--open { border-color: rgba(22,115,74,.2); background: #edf7f0; color: #16734a; }
        .internship-status--upcoming { border-color: rgba(152,104,10,.22); background: #fbf5e8; color: #98680a; }
        .internship-status--closed { border-color: rgba(80,105,113,.2); background: #f1f5f4; color: #61777d; }
        .internship-card__title { margin: 17px 0 0; color: #123541; font-size: 1.35rem; font-weight: 850; letter-spacing: -.025em; line-height: 1.25; }
        .internship-card__description { margin: 10px 0 0; color: #506971; font-size: .9rem; line-height: 1.7; }
        .internship-card__facts { display: flex; flex-wrap: wrap; gap: 9px 18px; margin-top: 19px; }
        .internship-card__facts span { display: grid; gap: 3px; color: #35545d; font-size: .8rem; }
        .internship-card__facts strong { color: #819397; font-size: .66rem; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; }
        .internship-card__skills { display: flex; flex-wrap: wrap; gap: 7px; margin: 18px 0 0; padding: 0; list-style: none; }
        .internship-card__skills li { padding: 5px 9px; border: 1px solid rgba(15,119,116,.12); border-radius: 999px; background: #f2f8f6; color: #35545d; font-size: .72rem; font-weight: 700; }
        .internship-card__actions { display: flex; flex-wrap: wrap; gap: 9px; margin-top: auto; padding-top: 22px; }
        .internship-button { display: inline-flex; min-height: 42px; align-items: center; justify-content: center; gap: 8px; padding: 0 14px; border: 1px solid; border-radius: 10px; font: inherit; font-size: .8rem; font-weight: 800; text-decoration: none; transition: transform .2s ease, background .2s ease, border-color .2s ease; }
        .internship-button:hover:not(.internship-apply-unavailable) { transform: translateY(-1px); }
        .internship-button--secondary { border-color: rgba(15,119,116,.25); background: #fff; color: #0f7774; }
        .internship-button--secondary:hover { background: #edf6f3; }
        .internship-button--primary { border-color: #0f7774; background: #0f7774; color: #fff; }
        .internship-button--primary:hover { background: #0b6663; }
        .internship-apply-unavailable { border-color: #dce7e4; background: #f4f7f6; color: #8a9b9e; cursor: not-allowed; }
        .internship-listing-state { display: grid; min-height: 190px; place-content: center; justify-items: center; margin-top: 14px; padding: 28px; border: 1px solid rgba(15,119,116,.15); border-radius: 18px; background: #fff; text-align: center; box-shadow: 0 14px 36px rgba(18,53,65,.06); }
        .internship-listing-state h3 { margin: 0; color: #123541; font-size: 1.05rem; font-weight: 800; line-height: 1.55; }
        .internship-listing-state p { margin: 8px 0 0; color: #506971; font-size: .88rem; line-height: 1.65; }
        .internship-details-dialog { position: fixed; inset: 0; width: min(100% - 32px, 760px); max-width: none; max-height: min(90vh, 880px); margin: auto; padding: 0; overflow: auto; border: 1px solid rgba(15,119,116,.2); border-radius: 20px; background: #f7fbf9; color: #123541; box-shadow: 0 24px 90px rgba(18,53,65,.28); }
        .internship-details-dialog::backdrop { background: rgba(18,53,65,.58); backdrop-filter: blur(4px); }
        .internship-details { padding: clamp(22px, 5vw, 38px); }
        .internship-details__topline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .internship-details__close { width: 36px; height: 36px; border: 1px solid rgba(15,119,116,.17); border-radius: 50%; background: #fff; color: #35545d; font-size: 1.2rem; }
        .internship-details__title { margin: 19px 0 0; color: #123541; font-size: clamp(1.7rem, 5vw, 2.4rem); font-weight: 900; letter-spacing: -.04em; line-height: 1.1; }
        .internship-details__description { margin: 12px 0 0; color: #506971; line-height: 1.75; }
        .internship-details__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; margin-top: 24px; }
        .internship-details__item { padding: 14px; border: 1px solid rgba(15,119,116,.12); border-radius: 12px; background: #fff; }
        .internship-details__item strong { display: block; color: #819397; font-size: .66rem; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
        .internship-details__item span { display: block; margin-top: 5px; color: #35545d; font-size: .88rem; line-height: 1.55; overflow-wrap: anywhere; }
        .internship-details__section { margin-top: 22px; }
        .internship-details__section h3 { margin: 0; color: #123541; font-size: .92rem; font-weight: 850; }
        .internship-details__section p, .internship-details__section ul { margin: 8px 0 0; color: #506971; font-size: .88rem; line-height: 1.7; }
        .internship-details__section ul { padding-left: 20px; }
        .internship-details__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; }
        @media (max-width: 1050px) { .internship-filters { grid-template-columns: repeat(3, minmax(0, 1fr)); }.internship-filter--search { grid-column: span 2; } }
        @media (max-width: 700px) { .internships-listing { margin-top: 28px; }.internship-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 13px; }.internship-filter--search { grid-column: 1 / -1; }.internship-clear { justify-self: start; }.internship-card-grid { grid-template-columns: 1fr; gap: 13px; }.internship-card { padding: 20px; }.internship-details__grid { grid-template-columns: 1fr; } }
        @media (prefers-reduced-motion: reduce) { .internship-card, .internship-button { transition: none !important; } }
      `}</style>

      <div className="internship-filters" role="search" aria-label="Filter internship opportunities">
        <div className="internship-filter internship-filter--search">
          <label htmlFor="internship-search">Search opportunities</label>
          <input
            id="internship-search"
            type="search"
            placeholder="Search title, domain, or skills"
            value={filters.search}
            onChange={(event) => updateFilter('search', event.target.value)}
          />
        </div>
        <div className="internship-filter">
          <label htmlFor="internship-domain">Domain</label>
          <select id="internship-domain" value={filters.domain} onChange={(event) => updateFilter('domain', event.target.value)} disabled={internshipDomains.length === 0}>
            <option value="">All domains</option>
            {internshipDomains.map((domain) => <option value={domain} key={domain}>{domain}</option>)}
          </select>
        </div>
        <div className="internship-filter">
          <label htmlFor="internship-work-mode">Work mode</label>
          <select id="internship-work-mode" value={filters.workMode} onChange={(event) => updateFilter('workMode', event.target.value)}>
            <option value="">All work modes</option>
            {internshipWorkModes.map((mode) => <option value={mode} key={mode}>{mode}</option>)}
          </select>
        </div>
        <div className="internship-filter">
          <label htmlFor="internship-status">Status</label>
          <select id="internship-status" value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="">All statuses</option>
            {internshipStatuses.map((status) => <option value={status} key={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}
          </select>
        </div>
        <div className="internship-filter">
          <label htmlFor="internship-duration">Duration</label>
          <select id="internship-duration" value={filters.duration} onChange={(event) => updateFilter('duration', event.target.value)} disabled={durations.length === 0}>
            <option value="">All durations</option>
            {durations.map((duration) => <option value={duration} key={duration}>{duration}</option>)}
          </select>
        </div>
        <button className="internship-clear" type="button" onClick={() => setFilters(emptyFilters)} disabled={!hasActiveFilters}>Clear Filters</button>
      </div>

      {loading ? (
        <div className="internship-listing-state" role="status"><h3>Loading internship opportunities…</h3></div>
      ) : error ? (
        <div className="internship-listing-state" role="alert"><h3>Internship opportunities could not be loaded.</h3><p>{error}</p></div>
      ) : results.length > 0 ? (
        <>
          <p className="internship-results-count" aria-live="polite">{results.length} {results.length === 1 ? 'opportunity' : 'opportunities'}</p>
          <div className="internship-card-grid">
            {results.map((internship) => <InternshipCard key={internship.id} internship={internship} onViewDetails={setSelectedInternship} />)}
          </div>
        </>
      ) : (
        <div className="internship-listing-state" role="status" aria-live="polite">
          <h3>{hasActiveFilters ? 'No internships match your search. Try changing your filters.' : 'No internship opportunities available right now. Check back soon for new opportunities.'}</h3>
          {hasActiveFilters && <button className="internship-button internship-button--secondary" type="button" onClick={() => setFilters(emptyFilters)}>Clear Filters</button>}
        </div>
      )}

      <dialog
        ref={detailsDialogRef}
        className="internship-details-dialog"
        aria-labelledby="internship-details-title"
        onClose={handleDialogClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        {selectedInternship && (
          <div className="internship-details">
            <div className="internship-details__topline">
              <span className="internship-card__domain">{selectedInternship.domain}</span>
              <button className="internship-details__close" type="button" aria-label="Close internship details" onClick={() => detailsDialogRef.current?.close()}>×</button>
            </div>
            <StatusBadge status={getEffectiveInternshipStatus(selectedInternship)} />
            <h2 className="internship-details__title" id="internship-details-title">{selectedInternship.title}</h2>
            <p className="internship-details__description">{selectedInternship.description}</p>
            <div className="internship-details__grid">
              {[
                ['Duration', selectedInternship.duration],
                ['Work mode', selectedInternship.workMode],
                ['Stipend', selectedInternship.stipend],
                ['Openings', selectedInternship.openings],
                ['Applications open', formatDate(selectedInternship.applicationOpeningDate)],
                ['Application deadline', formatDate(selectedInternship.applicationDeadline)],
              ].filter(([, value]) => value != null && value !== '').map(([label, value]) => (
                <div className="internship-details__item" key={label}><strong>{label}</strong><span>{value}</span></div>
              ))}
            </div>
            <div className="internship-details__section">
              <h3>Required skills</h3>
              {selectedInternship.skills?.length
                ? <ul>{selectedInternship.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
                : <p>Not specified.</p>}
            </div>
            <div className="internship-details__section">
              <h3>Eligibility</h3>
              {Array.isArray(selectedInternship.eligibility)
                ? <ul>{selectedInternship.eligibility.map((criterion) => <li key={criterion}>{criterion}</li>)}</ul>
                : <p>{selectedInternship.eligibility || 'Not specified.'}</p>}
            </div>
            <div className="internship-details__actions">
              <ApplyLink internship={selectedInternship} className="internship-button internship-button--primary" />
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
