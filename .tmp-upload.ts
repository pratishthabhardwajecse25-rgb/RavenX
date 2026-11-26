import fs from 'node:fs';
import { createPdf } from './test/fixtures.js';
const lines = [
  'Meera Iyer',
  'meera.iyer@example.com | +91 98765 43210 | Pune, Maharashtra',
  'HR Executive',
  'Summary',
  'HR professional with 4 years of experience in recruitment, HR operations and payroll coordination.',
  'Skills',
  'Recruitment, HR Operations, Payroll, Communication, MS Excel',
  'Experience',
  'HR Executive at Brightline Services',
  '2022 - Present',
  'Manage end-to-end recruitment and onboarding for corporate roles.',
  'Education',
  'MBA in Human Resources',
  'Symbiosis Institute, 2021',
];
fs.writeFileSync('data/meera-iyer.pdf', createPdf(lines));
console.log('written');