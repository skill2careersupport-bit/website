import { useState } from 'react'

const referencePattern = /^S2C\/[A-Z0-9][A-Z0-9_-]{1,29}\/20\d{2}\/\d{3,12}$/

export default function CertificateVerification() {
  const [reference, setReference] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const verify = async (event) => {
    event.preventDefault()
    const normalized = reference.trim().toUpperCase()
    if (!normalized) {
      setResult({ outcome: 'invalid_format', error: 'Enter a certificate reference number.' })
      return
    }
    if (!referencePattern.test(normalized)) {
      setResult({ outcome: 'invalid_format', error: 'Use the format S2C/PROGRAMCODE/YEAR/ID.' })
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const response = await fetch('/api/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceNumber: normalized }),
      })
      const body = await response.json().catch(() => ({}))
      setResult(body)
    } catch {
      setResult({ outcome: 'server_error', error: 'Unable to verify the certificate right now.' })
    } finally {
      setLoading(false)
    }
  }

  const clear = () => {
    setReference('')
    setResult(null)
  }

  return (
    <section className="certificate-verification" aria-labelledby="certificate-verification-heading">
      <style>{`
        .certificate-verification { padding: 88px 20px 96px; background: #eaf4f1; color: #123541; }
        .certificate-verification__inner { width: min(1180px, calc(100% - 40px)); margin: 0 auto; }
        .certificate-verification__label { color: #0f7774; font-size: .72rem; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
        .certificate-verification h2 { margin: 14px 0 0; font-size: clamp(2rem,4vw,3.25rem); letter-spacing: -.04em; line-height: 1.08; }
        .certificate-verification__copy { max-width: 720px; margin: 16px 0 0; color: #506971; line-height: 1.8; }
        .certificate-verification__panel { display: grid; grid-template-columns: minmax(0,1fr) auto auto; gap: 10px; align-items: end; margin-top: 38px; padding: clamp(22px,4vw,38px); border: 1px solid rgba(15,119,116,.16); border-radius: 20px; background: #fff; box-shadow: 0 18px 48px rgba(18,53,65,.08); }
        .certificate-verification__field { display: grid; gap: 9px; }
        .certificate-verification__field label { color: #35545d; font-size: .86rem; font-weight: 800; }
        .certificate-verification__field input { width: 100%; min-width: 0; height: 52px; padding: 0 15px; border: 1px solid rgba(15,119,116,.24); border-radius: 12px; outline: none; color: #123541; font: inherit; text-transform: uppercase; }
        .certificate-verification__field input:focus { border-color: #0f7774; box-shadow: 0 0 0 3px rgba(15,119,116,.12); }
        .certificate-verification__button { height: 52px; padding: 0 18px; border: 1px solid #0f7774; border-radius: 12px; background: #0f7774; color: #fff; font: inherit; font-size: .86rem; font-weight: 800; }
        .certificate-verification__clear { height: 52px; padding: 0 12px; border: 0; background: transparent; color: #0f7774; font: inherit; font-size: .82rem; font-weight: 800; }
        .certificate-verification__clear:disabled { color: #9aabad; cursor: not-allowed; }
        .certificate-verification__result { grid-column: 1 / -1; margin-top: 8px; padding: 18px; border-radius: 12px; border: 1px solid rgba(15,119,116,.15); background: #f7fbf9; line-height: 1.7; }
        .certificate-verification__result--error { border-color: rgba(153,68,68,.18); background: #fff7f6; color: #813d3d; }
        .certificate-verification__result h3 { margin: 0; font-size: 1rem; }
        .certificate-verification__result dl { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; margin: 12px 0 0; }
        .certificate-verification__result dt { color: #819397; font-size: .66rem; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
        .certificate-verification__result dd { margin: 4px 0 0; color: #35545d; font-weight: 750; }
        @media (max-width: 700px) { .certificate-verification { padding: 68px 16px 76px; }.certificate-verification__inner { width: 100%; }.certificate-verification__panel { grid-template-columns: 1fr; }.certificate-verification__clear { justify-self: start; }.certificate-verification__result dl { grid-template-columns: 1fr; } }
      `}</style>
      <div className="certificate-verification__inner">
        <div className="certificate-verification__label">Certificate Verification</div>
        <h2 id="certificate-verification-heading">Verify Your Certificate</h2>
        <p className="certificate-verification__copy">Verify the authenticity of a Skill2Career certificate using its unique reference number.</p>
        <form className="certificate-verification__panel" onSubmit={verify}>
          <div className="certificate-verification__field">
            <label htmlFor="certificate-reference">Reference number</label>
            <input
              id="certificate-reference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="S2C/WEBDEV/2026/001"
              autoComplete="off"
              maxLength={50}
            />
          </div>
          <button className="certificate-verification__button" type="submit" disabled={loading}>
            {loading ? 'Verifying…' : 'Verify Certificate'}
          </button>
          <button className="certificate-verification__clear" type="button" onClick={clear} disabled={!reference && !result}>Clear</button>
          {result && (
            <div
              className={`certificate-verification__result ${result.outcome !== 'valid' ? 'certificate-verification__result--error' : ''}`}
              role={result.outcome === 'valid' ? 'status' : 'alert'}
              aria-live="polite"
            >
              {result.outcome === 'valid' ? (
                <>
                  <h3>Valid certificate</h3>
                  <dl>
                    <div><dt>Recipient name</dt><dd>{result.certificate.recipientName}</dd></div>
                    <div><dt>Program or internship</dt><dd>{result.certificate.programName}</dd></div>
                    <div><dt>Issue date</dt><dd>{result.certificate.issueDate}</dd></div>
                    <div><dt>Certificate status</dt><dd>{result.certificate.status}</dd></div>
                  </dl>
                </>
              ) : (
                <h3>{result.error}</h3>
              )}
            </div>
          )}
        </form>
      </div>
    </section>
  )
}
