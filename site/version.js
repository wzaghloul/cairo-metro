// The version of the site, shown at the bottom of every page. Semantic versioning, see CHANGELOG.md:
//   major: links, files or settings that people use stop working · minor: something new · patch: a correction
// To release: change the number here, add it to CHANGELOG.md and push to main. GitHub then publishes the site and creates the release.
// tools/build-site.mjs fills in the commit and date. They stay empty in a copy opened from a folder.
const VERSION = { number: '1.0.0', commit: '', date: '' };

VERSION.html = ar => {
  const link = `<a href="https://github.com/wzaghloul/cairo-metro/releases/tag/v${VERSION.number}">${ar ? 'الإصدار' : 'Version'} <bdi>${VERSION.number}</bdi></a>`;
  if (!VERSION.commit) return `${link} · ${ar ? 'نسخة محلية' : 'local copy'}`;
  return `${link} · <bdi>${VERSION.commit}</bdi> · ${new Date(VERSION.date).toLocaleDateString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' })}`;
};
if (typeof module !== 'undefined') module.exports = VERSION;
