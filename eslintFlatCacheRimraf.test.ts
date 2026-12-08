const fs = require('fs');
const os = require('os');
const path = require('path');

describe.each(['eslint-8-0-0', 'eslint-8-39-0'])(
  'flat-cache bundled with %s',
  (eslintAlias: string) => {
    test('destroy removes the cache file through the installed rimraf', () => {
      const eslintEntryPath: string = require.resolve(eslintAlias);
      const flatCachePath: string = require.resolve('flat-cache', {
        paths: [path.dirname(eslintEntryPath)],
      });
      const flatCache = require(flatCachePath);
      const cacheDirectory: string = fs.mkdtempSync(
        path.join(os.tmpdir(), 'flat-cache-rimraf-'),
      );

      try {
        const cache = flatCache.load('cache-under-test', cacheDirectory);
        cache.setKey('key', 'value');
        cache.save();
        const cacheFilePath: string = path.join(
          cacheDirectory,
          'cache-under-test',
        );
        expect(fs.existsSync(cacheFilePath)).toBe(true);

        cache.destroy();

        expect(fs.existsSync(cacheFilePath)).toBe(false);
      } finally {
        fs.rmSync(cacheDirectory, { recursive: true, force: true });
      }
    });
  },
);
