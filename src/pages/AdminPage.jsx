import { useEffect, useState } from 'react'

const emptyInternship = {
  title: '', domain: 'Web Development', description: '', duration: '',
  workMode: 'Remote', stipend: '', openings: '', skills: '',
  eligibility: '', applicationUrl: '', applicationOpeningDate: '',
  applicationDeadline: '', status: 'open', published: false,
}
const emptyCertificate = {
  recipientName: '', programName: '', issueDate: '', status: 'valid', referenceNumber: '',
}

function generateReference(programName) {
  const code = (programName.match(/[A-Za-z0-9]+/g) || ['INTERN'])
    .join('')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 12)
    .toUpperCase() || 'INTERN'
  const year = new Date().getFullYear()
  const id = String(Math.floor(Math.random() * 900000000) + 100000000)
  return `S2C/${code}/${year}/${id.slice(0, 9)}`
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(null)
  const [login, setLogin] = useState({ email: '', password: '' })
  const [tab, setTab] = useState('internships')
  const [internships, setInternships] = useState([])
  const [certificates, setCertificates] = useState([])
  const [internship, setInternship] = useState(emptyInternship)
  const [certificate, setCertificate] = useState(emptyCertificate)
  const [editingInternship, setEditingInternship] = useState(null)
  const [editingCertificate, setEditingCertificate] = useState(null)
  const [message, setMessage] = useState('')

  const api = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'Request failed.')
    return body
  }

  const load = async () => {
    const [internshipData, certificateData] = await Promise.all([
      api('/api/internships?admin=true'),
      api('/api/certificates?admin=true'),
    ])
    setInternships(internshipData.internships || [])
    setCertificates(certificateData.certificates || [])
  }

  useEffect(() => {
    fetch('/api/admin/auth', { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const contentType = response.headers.get('content-type') || ''
        if (!response.ok || !contentType.includes('application/json')) throw new Error('Not authenticated.')
        const body = await response.json()
        if (!body.admin) throw new Error('Not authenticated.')
        setAuthenticated(true)
        load().catch((error) => setMessage(error.message))
      })
      .catch(() => setAuthenticated(false))
  }, [])

  const loginSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    try {
      await api('/api/admin/auth', { method: 'POST', body: JSON.stringify(login) })
      setAuthenticated(true)
      await load()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const logout = async () => {
    await api('/api/admin/auth?action=logout', { method: 'POST', body: '{}' })
    setAuthenticated(false)
  }

  const saveInternship = async (event) => {
    event.preventDefault()
    setMessage('')
    const payload = {
      ...internship,
      openings: internship.openings === '' ? null : Number(internship.openings),
      skills: internship.skills.split(',').map((item) => item.trim()).filter(Boolean),
      eligibility: internship.eligibility.split(',').map((item) => item.trim()).filter(Boolean),
      stipend: internship.stipend || null,
      applicationUrl: internship.applicationUrl || null,
      applicationOpeningDate: internship.applicationOpeningDate || null,
      applicationDeadline: internship.applicationDeadline || null,
    }
    try {
      if (editingInternship) {
        await api(`/api/internships?id=${editingInternship}`, { method: 'PUT', body: JSON.stringify(payload) })
      } else {
        await api('/api/internships', { method: 'POST', body: JSON.stringify(payload) })
      }
      setInternship(emptyInternship)
      setEditingInternship(null)
      await load()
      setMessage('Internship saved.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  const editInternship = (record) => {
    setEditingInternship(record.id)
    setInternship({
      title: record.title || '', domain: record.domain || 'Web Development',
      description: record.description || '', duration: record.duration || '',
      workMode: record.workMode || 'Remote', stipend: record.stipend || '',
      openings: record.openings ?? '', skills: (record.skills || []).join(', '),
      eligibility: (record.eligibility || []).join(', '),
      applicationUrl: record.applicationUrl || '',
      applicationOpeningDate: record.applicationOpeningDate || '',
      applicationDeadline: record.applicationDeadline || '',
      status: record.status || 'open', published: Boolean(record.published),
    })
  }

  const deleteInternship = async (id) => {
    if (!window.confirm('Delete this internship listing?')) return
    try {
      await api(`/api/internships?id=${id}`, { method: 'DELETE' })
      await load()
      setMessage('Internship deleted.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  const saveCertificate = async (event) => {
    event.preventDefault()
    setMessage('')
    try {
      if (editingCertificate) {
        await api(`/api/certificates?id=${editingCertificate}&admin=true`, { method: 'PUT', body: JSON.stringify(certificate) })
      } else {
        await api('/api/certificates?admin=true', { method: 'POST', body: JSON.stringify(certificate) })
      }
      setCertificate(emptyCertificate)
      setEditingCertificate(null)
      await load()
      setMessage('Certificate record saved.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  if (authenticated === null) return <div className="admin-page">Checking administration access…</div>
  if (!authenticated) {
    return (
      <div className="admin-page admin-login">
        <form onSubmit={loginSubmit}>
          <h1>Admin Sign In</h1>
          <label>Email<input type="email" value={login.email} onChange={(event) => setLogin({ ...login, email: event.target.value })} required /></label>
          <label>Password<input type="password" value={login.password} onChange={(event) => setLogin({ ...login, password: event.target.value })} required /></label>
          {message && <p role="alert" className="admin-error">{message}</p>}
          <button type="submit">Sign In</button>
        </form>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <style>{`
        .admin-page { min-height: calc(100vh - 84px); padding: 38px 20px 80px; background: #f2f8f6; color:#123541; }
        .admin-shell { max-width:1180px; margin:0 auto; }.admin-header { display:flex; align-items:center; justify-content:space-between; }.admin-header h1 { margin:0; }.admin-header button,.admin-page button { min-height:42px; border:1px solid #0f7774; border-radius:10px; background:#0f7774; color:#fff; padding:0 14px; font:inherit; font-weight:800; }.admin-tabs { display:flex; gap:8px; margin:26px 0; }.admin-tabs button { background:#fff; color:#0f7774; }.admin-tabs button.active { background:#0f7774; color:#fff; }.admin-grid { display:grid; grid-template-columns:minmax(280px,.75fr) minmax(0,1.25fr); gap:18px; }.admin-panel { padding:22px; border:1px solid rgba(15,119,116,.16); border-radius:18px; background:#fff; }.admin-panel form { display:grid; gap:10px; }.admin-panel label { display:grid; gap:6px; color:#35545d; font-size:.78rem; font-weight:800; }.admin-panel input,.admin-panel textarea,.admin-panel select { width:100%; min-width:0; min-height:42px; border:1px solid rgba(15,119,116,.22); border-radius:9px; padding:8px 10px; color:#123541; font:inherit; }.admin-panel textarea { min-height:90px; resize:vertical; }.admin-row { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }.admin-check { display:flex!important; grid-template-columns:none; align-items:center; }.admin-table { overflow-x:auto; }.admin-table table { width:100%; border-collapse:collapse; }.admin-table th,.admin-table td { border-bottom:1px solid #e5efec; padding:10px; text-align:left; font-size:.78rem; }.admin-actions { display:flex; gap:6px; }.admin-actions button { min-height:34px; }.admin-actions .danger { border-color:#9c4d4d; background:#fff; color:#9c4d4d; }.admin-error { color:#8c4141; }.admin-login { display:grid; place-items:start center; }.admin-login form { display:grid; width:min(420px,100%); gap:14px; margin-top:90px; padding:30px; border-radius:18px; background:#fff; }.admin-login label { display:grid; gap:7px; font-weight:800; }.admin-login input { height:44px; border:1px solid rgba(15,119,116,.22); border-radius:9px; padding:0 10px; }
        @media(max-width:900px){.admin-grid{grid-template-columns:1fr}.admin-row{grid-template-columns:1fr}}
      `}</style>
      <div className="admin-shell">
        <div className="admin-header"><h1>Skill2Career Admin</h1><button type="button" onClick={logout}>Sign Out</button></div>
        {message && <p role="status">{message}</p>}
        <div className="admin-tabs">
          <button type="button" className={tab === 'internships' ? 'active' : ''} onClick={() => setTab('internships')}>Internships</button>
          <button type="button" className={tab === 'certificates' ? 'active' : ''} onClick={() => setTab('certificates')}>Certificates</button>
        </div>
        {tab === 'internships' ? (
          <div className="admin-grid">
            <div className="admin-panel">
              <h2>{editingInternship ? 'Edit internship' : 'Create internship'}</h2>
              <form onSubmit={saveInternship}>
                <label>Title<input value={internship.title} onChange={(event) => setInternship({ ...internship, title: event.target.value })} required /></label>
                <div className="admin-row">
                  <label>Domain<select value={internship.domain} onChange={(event) => setInternship({ ...internship, domain: event.target.value })}><option>Artificial Intelligence</option><option>Data Analytics</option><option>Design</option><option>Marketing</option><option>Web Development</option></select></label>
                  <label>Work mode<select value={internship.workMode} onChange={(event) => setInternship({ ...internship, workMode: event.target.value })}><option>Remote</option><option>Hybrid</option><option>On-site</option></select></label>
                </div>
                <label>Description<textarea value={internship.description} onChange={(event) => setInternship({ ...internship, description: event.target.value })} required /></label>
                <div className="admin-row"><label>Duration<input value={internship.duration} onChange={(event) => setInternship({ ...internship, duration: event.target.value })} required /></label><label>Stipend<input value={internship.stipend} onChange={(event) => setInternship({ ...internship, stipend: event.target.value })} /></label></div>
                <div className="admin-row"><label>Openings<input type="number" min="0" value={internship.openings} onChange={(event) => setInternship({ ...internship, openings: event.target.value })} /></label><label>Status<select value={internship.status} onChange={(event) => setInternship({ ...internship, status: event.target.value })}><option>open</option><option>upcoming</option><option>closed</option></select></label></div>
                <label>Skills (comma separated)<input value={internship.skills} onChange={(event) => setInternship({ ...internship, skills: event.target.value })} /></label>
                <label>Eligibility (comma separated)<input value={internship.eligibility} onChange={(event) => setInternship({ ...internship, eligibility: event.target.value })} /></label>
                <label>Application URL<input type="url" value={internship.applicationUrl} onChange={(event) => setInternship({ ...internship, applicationUrl: event.target.value })} /></label>
                <div className="admin-row"><label>Opening date<input type="date" value={internship.applicationOpeningDate} onChange={(event) => setInternship({ ...internship, applicationOpeningDate: event.target.value })} /></label><label>Deadline<input type="date" value={internship.applicationDeadline} onChange={(event) => setInternship({ ...internship, applicationDeadline: event.target.value })} /></label></div>
                <label className="admin-check"><input type="checkbox" checked={internship.published} onChange={(event) => setInternship({ ...internship, published: event.target.checked })} /> Published</label>
                <button type="submit">{editingInternship ? 'Update internship' : 'Create internship'}</button>
              </form>
            </div>
            <div className="admin-panel admin-table">
              <h2>Existing listings</h2>
              <table><thead><tr><th>Title</th><th>Status</th><th>Published</th><th>Deadline</th><th>Actions</th></tr></thead><tbody>
                {internships.map((record) => <tr key={record.id}><td>{record.title}</td><td>{record.status}</td><td>{record.published ? 'Yes' : 'No'}</td><td>{record.applicationDeadline || '—'}</td><td><div className="admin-actions"><button type="button" onClick={() => editInternship(record)}>Edit</button><button type="button" className="danger" onClick={() => deleteInternship(record.id)}>Delete</button></div></td></tr>)}
              </tbody></table>
            </div>
          </div>
        ) : (
          <div className="admin-grid">
            <div className="admin-panel">
              <h2>{editingCertificate ? 'Edit certificate' : 'Create certificate'}</h2>
              <form onSubmit={saveCertificate}>
                <label>Reference number<input value={certificate.referenceNumber} onChange={(event) => setCertificate({ ...certificate, referenceNumber: event.target.value.toUpperCase() })} placeholder="S2C/WEBDEV/2026/001" required /></label>
                <button type="button" onClick={() => setCertificate({ ...certificate, referenceNumber: generateReference(certificate.programName) })}>Generate unique reference</button>
                <label>Recipient name<input value={certificate.recipientName} onChange={(event) => setCertificate({ ...certificate, recipientName: event.target.value })} required /></label>
                <label>Program or internship name<input value={certificate.programName} onChange={(event) => setCertificate({ ...certificate, programName: event.target.value })} required /></label>
                <label>Issue date<input type="date" value={certificate.issueDate} onChange={(event) => setCertificate({ ...certificate, issueDate: event.target.value })} required /></label>
                <label>Status<select value={certificate.status} onChange={(event) => setCertificate({ ...certificate, status: event.target.value })}><option value="valid">Valid</option><option value="revoked">Revoked</option></select></label>
                <button type="submit">{editingCertificate ? 'Update certificate' : 'Create certificate'}</button>
              </form>
            </div>
            <div className="admin-panel admin-table">
              <h2>Certificate records</h2>
              <table><thead><tr><th>Reference</th><th>Recipient</th><th>Program</th><th>Status</th><th>Actions</th></tr></thead><tbody>
                {certificates.map((record) => <tr key={record.id}><td>{record.referenceNumber}</td><td>{record.recipientName}</td><td>{record.programName}</td><td>{record.status}</td><td><button type="button" onClick={() => { setEditingCertificate(record.id); setCertificate({ referenceNumber: record.referenceNumber, recipientName: record.recipientName, programName: record.programName, issueDate: record.issueDate, status: record.status }) }}>Edit</button></td></tr>)}
              </tbody></table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
