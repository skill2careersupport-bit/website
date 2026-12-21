import { useEffect, useState } from 'react'
import InternshipListings from '../components/InternshipListings'
import CertificateVerification from '../components/CertificateVerification'
import internshipsCareerBackground from '../assets/internships-career-background.jpg'

export default function InternshipsPage() {
  const [internships, setInternships] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    fetch('/api/internships')
      .then(async (response) => {
        const body = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(body.error || 'Unable to load internship opportunities.')
        return body.internships || []
      })
      .then((records) => {
        if (active) setInternships(records)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <div className="internships-page">
      <style>{`
        .internships-page { --internships-ink: #123541; --internships-muted: #506971; --internships-teal: #0f7774; --internships-border: rgba(15,119,116,.16); min-height: 100%; overflow: hidden; background: #f2f8f6; color: var(--internships-ink); }
        .internships-container { position: relative; z-index: 1; width: min(1180px, calc(100% - 40px)); margin: 0 auto; }
        .internships-page section { position: relative; }
        .internships-hero { isolation: isolate; display: flex; min-height: 470px; align-items: center; overflow: hidden; background-color: #eaf4f1; background-image: linear-gradient(90deg, rgba(234,244,241,.76) 0%, rgba(247,251,249,.62) 55%, rgba(237,246,243,.72) 100%), url(${internshipsCareerBackground}); background-position: center; background-size: cover; background-repeat: no-repeat; }
        .internships-hero::before, .internships-hero::after { position: absolute; z-index: -1; content: ''; pointer-events: none; border: 1px solid rgba(15,119,116,.11); border-radius: 50%; }
        .internships-hero::before { width: 540px; height: 540px; top: -225px; right: -80px; box-shadow: 0 0 0 34px rgba(15,119,116,.025), 0 0 0 70px rgba(209,154,27,.025); }
        .internships-hero::after { width: 280px; height: 280px; right: 7%; bottom: -180px; border-color: rgba(209,154,27,.18); }
        .internships-hero__layout { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(250px, .75fr); align-items: center; gap: clamp(32px, 7vw, 90px); padding: 78px 0 82px; }
        .internships-label { display: inline-flex; align-items: center; gap: 10px; color: var(--internships-teal); font-size: .72rem; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
        .internships-label::before { width: 28px; height: 1px; background: currentColor; content: ''; }
        .internships-title { max-width: 760px; margin: 20px 0 0; color: var(--internships-ink); font-size: clamp(2.8rem, 6vw, 5rem); font-weight: 900; letter-spacing: -.055em; line-height: 1.02; }
        .internships-lede { max-width: 660px; margin: 23px 0 0; color: var(--internships-muted); font-size: clamp(1.02rem, 1.6vw, 1.18rem); line-height: 1.8; }
        .internships-visual { position: relative; display: grid; min-height: 260px; place-items: center; }
        .internships-orbit { position: absolute; width: 230px; height: 230px; border: 1px solid rgba(15,119,116,.18); border-radius: 50%; box-shadow: 0 0 0 22px rgba(15,119,116,.035), 0 0 0 46px rgba(209,154,27,.035); }
        .internships-visual-card { position: relative; width: min(100%, 310px); padding: 27px; border: 1px solid rgba(15,119,116,.2); border-radius: 22px; background: rgba(255,255,255,.9); box-shadow: 0 22px 55px rgba(18,53,65,.1); transform: rotate(2deg); }
        .internships-visual-icon { display: grid; width: 58px; height: 58px; place-items: center; border: 1px solid rgba(15,119,116,.2); border-radius: 17px; background: #edf6f3; color: var(--internships-teal); }
        .internships-visual-icon svg { width: 29px; height: 29px; }
        .internships-visual-card p { margin: 20px 0 0; color: var(--internships-ink); font-size: 1.2rem; font-weight: 850; letter-spacing: -.025em; }
        .internships-visual-card span { display: block; margin-top: 7px; color: var(--internships-muted); font-size: .85rem; line-height: 1.6; }
        .internships-visual-lines { display: grid; gap: 8px; margin-top: 19px; }
        .internships-visual-lines i { display: block; height: 6px; border-radius: 999px; background: #eaf4f1; }
        .internships-visual-lines i:first-child { width: 82%; background: #d7ebe5; }
        .internships-visual-lines i:last-child { width: 58%; }
        .internships-section { padding: 88px 0 96px; background: #f7fbf9; }
        .internships-section--alt { background: #eaf4f1; }
        .internships-section-heading { max-width: 760px; margin: 14px 0 0; color: var(--internships-ink); font-size: clamp(2rem, 4vw, 3.25rem); font-weight: 900; letter-spacing: -.04em; line-height: 1.08; }
        .internships-section-copy { max-width: 720px; margin: 16px 0 0; color: var(--internships-muted); font-size: 1.02rem; line-height: 1.8; }
        .internships-empty { display: flex; min-height: 205px; align-items: center; gap: 22px; margin-top: 38px; padding: 30px clamp(22px, 4vw, 42px); border: 1px solid var(--internships-border); border-radius: 20px; background: #fff; box-shadow: 0 16px 42px rgba(18,53,65,.07); }
        .internships-empty-icon { display: grid; flex: 0 0 58px; width: 58px; height: 58px; place-items: center; border: 1px solid rgba(15,119,116,.2); border-radius: 17px; background: #edf6f3; color: var(--internships-teal); }
        .internships-empty-icon svg { width: 26px; height: 26px; }
        .internships-empty h3 { margin: 0; color: var(--internships-ink); font-size: 1.12rem; font-weight: 800; line-height: 1.55; }
        .internships-empty p { margin: 6px 0 0; color: var(--internships-muted); font-size: .9rem; line-height: 1.65; }
        @media (max-width: 760px) {
          .internships-container { width: min(100% - 32px, 600px); }
          .internships-hero__layout { grid-template-columns: 1fr; gap: 12px; padding: 72px 0 48px; }
          .internships-title { font-size: clamp(2.7rem, 11vw, 4.2rem); }
          .internships-visual { min-height: 220px; margin-top: 8px; }
          .internships-orbit { width: 190px; height: 190px; }
          .internships-visual-card { width: min(100%, 290px); padding: 22px; }
          .internships-section { padding: 68px 0 76px; }
          .internships-empty { min-height: 180px; gap: 16px; margin-top: 28px; padding: 24px 20px; }
          .internships-empty-icon { flex-basis: 50px; width: 50px; height: 50px; }
        }
        @media (max-width: 460px) {
          .internships-empty { align-items: flex-start; }
        }
        @media (prefers-reduced-motion: reduce) {
          .internships-page *, .internships-page *::before, .internships-page *::after { animation: none !important; scroll-behavior: auto !important; transition-duration: .01ms !important; }
        }
      `}</style>

      <section className="internships-hero" aria-labelledby="internships-title">
        <div className="internships-container internships-hero__layout">
          <div>
            <div className="internships-label">Internships &amp; Careers</div>
            <h1 className="internships-title" id="internships-title">Your Next Opportunity Starts Here.</h1>
            <p className="internships-lede">Discover internships, explore career opportunities and take your next step towards building your future with Skill2Career.</p>
          </div>
          <div className="internships-visual" aria-hidden="true">
            <div className="internships-orbit" />
            <div className="internships-visual-card">
              <div className="internships-visual-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="7" width="18" height="13" rx="2" />
                  <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-12 0v2h6v-2" />
                </svg>
              </div>
              <p>Learn. Grow. Move forward.</p>
              <span>Build your skills and get ready for what comes next.</span>
              <div className="internships-visual-lines"><i /><i /><i /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="internships-section" aria-labelledby="internship-opportunities-heading">
        <div className="internships-container">
          <div className="internships-label">Take your next step</div>
          <h2 className="internships-section-heading" id="internship-opportunities-heading">Internship Opportunities</h2>
          <p className="internships-section-copy">Explore opportunities designed to help you gain practical experience, develop professional skills and prepare for your career.</p>
          <InternshipListings internships={internships} loading={loading} error={error} />
        </div>
      </section>
      <CertificateVerification />

    </div>
  )
}
