import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterInternships,
  getEffectiveInternshipStatus,
  isValidApplicationUrl,
} from './internships.js'

const now = new Date('2026-12-21T12:00:00.000Z')
const records = [
  {
    title: 'Frontend Intern',
    domain: 'Web Development',
    skills: ['React', 'CSS'],
    workMode: 'Remote',
    duration: '3 months',
    status: 'open',
    applicationDeadline: '2026-12-30',
  },
  {
    title: 'Data Intern',
    domain: 'Data Analytics',
    skills: ['Python', 'SQL'],
    workMode: 'Hybrid',
    duration: '6 months',
    status: 'upcoming',
    applicationDeadline: '2027-01-30',
  },
  {
    title: 'Closed Design Intern',
    domain: 'Design',
    skills: ['Figma'],
    workMode: 'On-site',
    duration: '2 months',
    status: 'closed',
    applicationDeadline: '2027-02-01',
  },
  {
    title: 'Expired Marketing Intern',
    domain: 'Marketing',
    skills: ['Writing'],
    workMode: 'Remote',
    duration: '1 month',
    status: 'open',
    applicationDeadline: '2026-12-20',
  },
]

test('search matches title, domain, and skills case-insensitively', () => {
  assert.deepEqual(filterInternships(records, { search: 'FRONT', domain: '', workMode: '', status: '', duration: '' }, now).map(({ title }) => title), ['Frontend Intern'])
  assert.deepEqual(filterInternships(records, { search: 'analytics', domain: '', workMode: '', status: '', duration: '' }, now).map(({ title }) => title), ['Data Intern'])
  assert.deepEqual(filterInternships(records, { search: 'react', domain: '', workMode: '', status: '', duration: '' }, now).map(({ title }) => title), ['Frontend Intern'])
})

test('domain, mode, status, and duration filters combine', () => {
  const result = filterInternships(records, {
    search: 'python',
    domain: 'Data Analytics',
    workMode: 'Hybrid',
    status: 'upcoming',
    duration: '6 months',
  }, now)
  assert.deepEqual(result.map(({ title }) => title), ['Data Intern'])
})

test('expired open listings become closed and manually closed listings stay closed', () => {
  assert.equal(getEffectiveInternshipStatus(records[0], now), 'open')
  assert.equal(getEffectiveInternshipStatus(records[1], now), 'upcoming')
  assert.equal(getEffectiveInternshipStatus(records[2], now), 'closed')
  assert.equal(getEffectiveInternshipStatus(records[3], now), 'closed')
  assert.equal(getEffectiveInternshipStatus({ status: 'open', applicationDeadline: 'invalid' }, now), 'open')
})

test('application links must use http or https', () => {
  assert.equal(isValidApplicationUrl('https://apply.example.org/internship'), true)
  assert.equal(isValidApplicationUrl('javascript:alert(1)'), false)
  assert.equal(isValidApplicationUrl('not a URL'), false)
})
