// findBy... and waitFor give up after 1 second by default. On a cold cache (every CI run) the first screen of a suite is still being
// compiled when it is asked for, so wait longer. Tests that pass do not get slower: they stop waiting as soon as the text is there.
const { configure } = require('@testing-library/react-native');
configure({ asyncUtilTimeout: 10000 });
