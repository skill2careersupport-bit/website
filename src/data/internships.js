export const internshipOpportunities = []

export const internshipDomains = [
  'Artificial Intelligence',
  'Data Analytics',
  'Design',
  'Marketing',
  'Web Development',
]

export const internshipWorkModes = ['Remote', 'Hybrid', 'On-site']
export const internshipStatuses = ['open', 'upcoming', 'closed']

export function getEffectiveInternshipStatus(internship, now = new Date()) {
  const status = internship.status?.toLowerCase()
  const deadline = internship.applicationDeadline
  const deadlineTime = deadline && /^\d{4}-\d{2}-\d{2}$/.test(deadline)
    ? Date.parse(`${deadline}T23:59:59.999Z`)
    : Date.parse(deadline)

  if (status === 'closed' || (Number.isFinite(deadlineTime) && deadlineTime < now.getTime())) {
    return 'closed'
  }

  return internshipStatuses.includes(status) ? status : 'closed'
}

export function filterInternships(internships, filters, now = new Date()) {
  const query = filters.search.trim().toLowerCase()

  return internships.filter((internship) => {
    const searchableText = [
      internship.title,
      internship.domain,
      ...(internship.skills ?? []),
    ].join(' ').toLowerCase()

    return (!query || searchableText.includes(query))
      && (!filters.domain || internship.domain === filters.domain)
      && (!filters.workMode || internship.workMode === filters.workMode)
      && (!filters.status || getEffectiveInternshipStatus(internship, now) === filters.status)
      && (!filters.duration || internship.duration === filters.duration)
  })
}

export function isValidApplicationUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}
