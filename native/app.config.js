// app.json holds the settings. This only adds the web base path when the site is served from a folder, as a GitHub Pages
// project site is (https://<account>.github.io/<repository>/): build with EXPO_BASE_PATH=/<repository>.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_BASE_PATH;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
