// Signs Android release builds with the upload key when it is available, instead of the debug key that Google Play rejects.
// The key is never in the repository: point these variables at it (see ../.secrets/android-upload.env, kept in the team's KeePassXC):
//   FITCHEQ_KEYSTORE (path), FITCHEQ_KEYSTORE_PASSWORD, FITCHEQ_KEY_ALIAS, FITCHEQ_KEY_PASSWORD
// Without them the release build is still made, signed with the debug key and a warning: fine on an emulator, never for the store.
// native/android/ is generated (git-ignored), so this is applied by `expo prebuild`.
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_CONFIG = `
        release {
            if (System.getenv('FITCHEQ_KEYSTORE')) {
                storeFile file(System.getenv('FITCHEQ_KEYSTORE'))
                storePassword System.getenv('FITCHEQ_KEYSTORE_PASSWORD')
                keyAlias System.getenv('FITCHEQ_KEY_ALIAS')
                keyPassword System.getenv('FITCHEQ_KEY_PASSWORD')
            } else {
                logger.warn('WARNING: FITCHEQ_KEYSTORE is not set, so the release build is signed with the DEBUG key and cannot go to Google Play.')
            }
        }`;

module.exports = (config) => withAppBuildGradle(config, (c) => {
  let g = c.modResults.contents;
  if (g.includes('FITCHEQ_KEYSTORE')) return c;                       // already applied
  const debugBlock = /(signingConfigs \{\s*debug \{[^}]*\})/;
  if (!debugBlock.test(g)) throw new Error('withReleaseSigning: could not find the signingConfigs block in app/build.gradle');
  g = g.replace(debugBlock, '$1' + RELEASE_CONFIG);
  const releaseType = /(release \{\s*(?:\/\/[^\n]*\n\s*)*)signingConfig signingConfigs\.debug/;
  if (!releaseType.test(g)) throw new Error('withReleaseSigning: could not find the release build type in app/build.gradle');
  g = g.replace(releaseType, "$1signingConfig System.getenv('FITCHEQ_KEYSTORE') ? signingConfigs.release : signingConfigs.debug");
  c.modResults.contents = g;
  return c;
});
