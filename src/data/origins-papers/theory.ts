// A theory connects evidence across studies. Its editions are separate from the candidate registry.
const home = '/research/origins-000';
const mirror = '/t1d-origins/origins-000';
const version = 'v0.6';
const edition = home + '/' + version;
export const theory = {
  home, mirror, guide: mirror + '/guide', feedback: home + '#feedback',
  version, date: '2027-01-01',
  title: 'A Living Mechanistic Theory of Human Type 1 Diabetes',
  subtitle: 'What Triggers and Sustains Selective Beta-Cell Autoimmunity?',
  author: 'OpenIslet Contributors',
  doi: '10.5281/zenodo.25862079',
  summary: 'What turns immune recognition into an attack on insulin-producing cells? Follow two possible routes and see what could keep the attack going.',
  pdf: edition + '/ORIGINS-000-' + version + '.pdf',
  zip: edition + '/ORIGINS-000-' + version + '-supplement.zip',
  figure: edition + '/00-theory.svg',
};

